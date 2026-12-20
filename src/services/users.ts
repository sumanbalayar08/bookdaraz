import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { AppUser, Book, UserStatus } from '@/types';

import { fromSnap, stripUndefined } from './firestore';

const usersCol = collection(db, 'users');

function defaultName(user: User): string {
  return user.displayName?.trim() || user.email?.split('@')[0] || 'Reader';
}

/** Creates `users/{uid}` on first login. Safe to call concurrently (transaction). */
export async function ensureUserDoc(user: User, name?: string): Promise<void> {
  const ref = doc(usersCol, user.uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      tx.set(
        ref,
        stripUndefined({
          name: name?.trim() || defaultName(user),
          email: user.email ?? '',
          photoURL: user.photoURL ?? undefined,
          role: 'user',
          status: 'active',
          createdAt: serverTimestamp(),
        }),
      );
    } else if (name && snap.data().name !== name && snap.data().status === 'active') {
      tx.update(ref, { name: name.trim() });
    }
  });
}

export function subscribeUser(uid: string, onChange: (user: AppUser | null) => void, onError: (e: Error) => void) {
  return onSnapshot(
    doc(usersCol, uid),
    (snap) => onChange(snap.exists() ? fromSnap<AppUser>(snap) : null),
    onError,
  );
}

/** Updates the user's own name/photo/phone; keeps the denormalized ownerName on their books in sync. */
export async function updateMyProfile(uid: string, changes: { name?: string; photoURL?: string; phone?: string }) {
  const batch = writeBatch(db);
  batch.update(doc(usersCol, uid), stripUndefined(changes));
  if (changes.name) {
    const books = await getDocs(query(collection(db, 'books'), where('ownerId', '==', uid)));
    books.forEach((b) => batch.update(b.ref, { ownerName: changes.name }));
  }
  await batch.commit();
}

// ---------- Admin ----------

/** Loads up to 500 users, newest first. Search is client-side (small user base). */
export async function listUsers(): Promise<AppUser[]> {
  const snap = await getDocs(query(usersCol, orderBy('createdAt', 'desc'), limit(500)));
  return snap.docs.map((d) => fromSnap<AppUser>(d));
}

export async function getUser(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(usersCol, uid));
  return snap.exists() ? fromSnap<AppUser>(snap) : null;
}

export function setUserStatus(uid: string, status: UserStatus) {
  return updateDoc(doc(usersCol, uid), { status });
}

// ---------- Account deletion (Play Store requirement) ----------

/**
 * Deletes the user's books, their photos and the user doc. Caller then deletes the auth user.
 * Refuses while the user has an active rental or open order, so deposits and payments aren't lost.
 */
export async function deleteMyData(uid: string): Promise<void> {
  const rentals = collection(db, 'rentals');
  const orders = collection(db, 'orders');
  const [asRenter, asOwner, asBuyer, asSeller, books] = await Promise.all([
    getDocs(query(rentals, where('renterId', '==', uid), where('status', '==', 'active'), limit(1))),
    getDocs(query(rentals, where('ownerId', '==', uid), where('status', '==', 'active'), limit(1))),
    getDocs(query(orders, where('buyerId', '==', uid), where('status', 'in', ['new', 'confirmed']), limit(1))),
    getDocs(query(orders, where('sellerId', '==', uid), where('status', '==', 'confirmed'), limit(1))),
    getDocs(query(collection(db, 'books'), where('ownerId', '==', uid))),
  ]);
  if (!asRenter.empty || !asOwner.empty) {
    throw new Error('You have an active rental. Return the book (or get yours back) before deleting your account.');
  }
  if (!asBuyer.empty || !asSeller.empty) {
    throw new Error('You have an open order. Complete or cancel it before deleting your account.');
  }

  const batch = writeBatch(db);
  books.forEach((snap) => {
    const book = fromSnap<Book>(snap);
    batch.delete(snap.ref);
    batch.delete(doc(db, 'bookContacts', book.id));
    for (let i = 0; i < (book.imageCount ?? 0); i++) batch.delete(doc(db, 'bookImages', `${book.id}_${i}`));
  });
  batch.delete(doc(usersCol, uid));
  await batch.commit();
}
