import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { PenaltyResult } from '@/lib/penalty';
import type { AppUser, Book, Rental, RentalPayments, RentalStatus } from '@/types';

import { fromSnap } from './firestore';

const rentalsCol = collection(db, 'rentals');
const DAY_MS = 24 * 60 * 60 * 1000;

const OPEN_STATUSES: RentalStatus[] = ['requested', 'active'];

/** Does this user already have a requested/active rental for this book? */
export async function hasOpenRequest(uid: string, bookId: string): Promise<boolean> {
  const snap = await getDocs(
    query(rentalsCol, where('renterId', '==', uid), where('bookId', '==', bookId), where('status', 'in', OPEN_STATUSES), limit(1)),
  );
  return !snap.empty;
}

export async function requestRental(book: Book, renter: AppUser): Promise<void> {
  if (book.ownerId === renter.id) throw new Error('You cannot rent your own book.');
  if (!book.isForRent || book.isRented || book.isReserved || book.status !== 'approved') throw new Error('This book is not available for rent.');
  if (await hasOpenRequest(renter.id, book.id)) throw new Error('You already have an open request for this book.');

  await addDoc(rentalsCol, {
    bookId: book.id,
    bookTitle: book.title,
    bookImage: book.thumbnail,
    salePrice: book.salePrice,
    renterId: renter.id,
    renterName: renter.name,
    ownerId: book.ownerId,
    ownerName: book.ownerName,
    rentFee: book.rentFee ?? 0,
    rentPeriodDays: book.rentPeriodDays ?? 0,
    depositAmount: book.deposit ?? book.salePrice,
    status: 'requested' satisfies RentalStatus,
    createdAt: serverTimestamp(),
  });
}

/** Active rentals where the user is the renter, soonest due first. */
export async function listMyActiveRentals(uid: string): Promise<Rental[]> {
  const snap = await getDocs(
    query(rentalsCol, where('renterId', '==', uid), where('status', '==', 'active'), orderBy('dueDate', 'asc')),
  );
  return snap.docs.map((d) => fromSnap<Rental>(d));
}

/** All rentals where the user is renter or owner, newest first. */
export async function listRentalHistory(uid: string): Promise<Rental[]> {
  const [asRenter, asOwner] = await Promise.all([
    getDocs(query(rentalsCol, where('renterId', '==', uid), orderBy('createdAt', 'desc'), limit(100))),
    getDocs(query(rentalsCol, where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(100))),
  ]);
  const byId = new Map<string, Rental>();
  [...asRenter.docs, ...asOwner.docs].forEach((d) => byId.set(d.id, fromSnap<Rental>(d)));
  return [...byId.values()].sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

// ---------- Admin ----------

export async function listRentalsByStatus(status: RentalStatus, count = 100): Promise<Rental[]> {
  const snap = await getDocs(query(rentalsCol, where('status', '==', status), orderBy('createdAt', 'desc'), limit(count)));
  return snap.docs.map((d) => fromSnap<Rental>(d));
}

export async function listRecentRentals(count = 20): Promise<Rental[]> {
  const snap = await getDocs(query(rentalsCol, orderBy('createdAt', 'desc'), limit(count)));
  return snap.docs.map((d) => fromSnap<Rental>(d));
}

/** Approve: rental → active with start/due dates; book → rented. Fails if the book is already out. */
export async function approveRental(rental: Rental): Promise<void> {
  const rentalRef = doc(rentalsCol, rental.id);
  const bookRef = doc(db, 'books', rental.bookId);
  await runTransaction(db, async (tx) => {
    const [rentalSnap, bookSnap] = await Promise.all([tx.get(rentalRef), tx.get(bookRef)]);
    if (rentalSnap.data()?.status !== 'requested') throw new Error('This request was already handled.');
    if (!bookSnap.exists()) throw new Error('This book has been deleted.');
    if (bookSnap.data().isRented) throw new Error('This book is already rented to someone else.');
    if (bookSnap.data().isReserved) throw new Error('This book is reserved for a buyer.');

    const start = new Date();
    tx.update(rentalRef, {
      status: 'active',
      startDate: Timestamp.fromDate(start),
      dueDate: Timestamp.fromDate(new Date(start.getTime() + rental.rentPeriodDays * DAY_MS)),
    });
    tx.update(bookRef, { isRented: true });
  });
}

export function rejectRental(rentalId: string) {
  return updateDoc(doc(rentalsCol, rentalId), { status: 'rejected' });
}

/** Mark returned: save penalty breakdown; free the book (if it still exists). */
export async function markRentalReturned(rental: Rental, returnedAt: Date, penalty: PenaltyResult): Promise<void> {
  const rentalRef = doc(rentalsCol, rental.id);
  const bookRef = doc(db, 'books', rental.bookId);
  await runTransaction(db, async (tx) => {
    const [rentalSnap, bookSnap] = await Promise.all([tx.get(rentalRef), tx.get(bookRef)]);
    if (rentalSnap.data()?.status !== 'active') throw new Error('This rental is not active.');
    tx.update(rentalRef, { status: 'returned', returnedAt: Timestamp.fromDate(returnedAt), ...penalty });
    if (bookSnap.exists()) tx.update(bookRef, { isRented: false });
  });
}

/** Admin records offline payments (rent fee, deposit in/out, extra penalty). */
export function updateRentalPayments(rentalId: string, patch: RentalPayments) {
  return updateDoc(doc(rentalsCol, rentalId), patch as Record<string, unknown>);
}
