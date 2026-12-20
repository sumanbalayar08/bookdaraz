import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

import { buildKeywords, parseSearch } from '@/lib/keywords';
import { db } from '@/lib/firebase';
import type { Book, BookCondition, BookImage, BookLevel, BookStatus } from '@/types';

import { fromSnap, stripUndefined } from './firestore';

const booksCol = collection(db, 'books');
const imagesCol = collection(db, 'bookImages');
/** Seller phone numbers, readable only by the seller and admin. Doc id = book id. */
const contactsCol = collection(db, 'bookContacts');

export const PAGE_SIZE = 20;
export const MAX_PHOTOS = 3;

export interface Photo {
  /** Full-size JPEG data URI. */
  data: string;
  /** Thumbnail JPEG data URI. */
  thumb: string;
}

export interface BookInput {
  title: string;
  author: string;
  categoryId: string;
  categoryName: string;
  description: string;
  condition: BookCondition;
  level: BookLevel;
  university?: string;
  salePrice: number;
  isForSale: boolean;
  isForRent: boolean;
  rentFee?: number;
  rentPeriodDays?: number;
  contactPhone: string;
  district: string;
  area: string;
}

/** Everything stored on the public book doc; the phone number is deliberately left out. */
function bookFields({ contactPhone: _private, ...input }: BookInput, photos: Photo[]) {
  const title = input.title.trim();
  const author = input.author.trim();
  return stripUndefined({
    ...input,
    title,
    author,
    description: input.description.trim(),
    titleLower: title.toLowerCase(),
    authorLower: author.toLowerCase(),
    keywords: buildKeywords(title, author),
    rentFee: input.isForRent ? input.rentFee : undefined,
    rentPeriodDays: input.isForRent ? input.rentPeriodDays : undefined,
    deposit: input.isForRent ? input.salePrice : undefined, // deposit = 100% of sale price
    thumbnail: photos[0]?.thumb ?? '',
    imageCount: photos.length,
    updatedAt: serverTimestamp(),
  });
}

function imageRef(bookId: string, index: number) {
  return doc(imagesCol, `${bookId}_${index}`);
}

// ---------- Owner ----------

export async function createBook(input: BookInput, photos: Photo[], owner: { id: string; name: string }) {
  const ref = doc(booksCol);
  const batch = writeBatch(db);
  batch.set(ref, {
    ...bookFields(input, photos),
    ownerId: owner.id,
    ownerName: owner.name,
    isRented: false,
    isReserved: false,
    status: 'pending' satisfies BookStatus,
    isFeatured: false,
    views: 0,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(contactsCol, ref.id), { ownerId: owner.id, phone: input.contactPhone });
  photos.forEach((p, index) => {
    batch.set(imageRef(ref.id, index), { bookId: ref.id, ownerId: owner.id, index, data: p.data, thumb: p.thumb });
  });
  await batch.commit();
  return ref.id;
}

/** Saves edits. Only rewrites photos whose content changed; deletes slots no longer used. */
export async function updateBook(book: Book, input: BookInput, photos: Photo[], original: Photo[]) {
  const batch = writeBatch(db);
  const fields = bookFields(input, photos);
  // Turning rent off must clear rent fields that stripUndefined would otherwise leave behind.
  const clears = input.isForRent ? {} : { rentFee: null, rentPeriodDays: null, deposit: null };
  batch.update(doc(booksCol, book.id), { ...fields, ...clears, university: input.university ?? null, contactPhone: deleteField() });
  batch.set(doc(contactsCol, book.id), { ownerId: book.ownerId, phone: input.contactPhone });

  photos.forEach((p, index) => {
    if (original[index]?.data === p.data) return;
    batch.set(imageRef(book.id, index), { bookId: book.id, ownerId: book.ownerId, index, data: p.data, thumb: p.thumb });
  });
  for (let i = photos.length; i < original.length; i++) batch.delete(imageRef(book.id, i));
  await batch.commit();
}

export async function deleteBook(book: Pick<Book, 'id' | 'imageCount'>) {
  const batch = writeBatch(db);
  batch.delete(doc(booksCol, book.id));
  batch.delete(doc(contactsCol, book.id));
  for (let i = 0; i < Math.max(book.imageCount ?? 0, 0); i++) batch.delete(imageRef(book.id, i));
  await batch.commit();
}

export function markBookSold(bookId: string) {
  return updateDoc(doc(booksCol, bookId), { status: 'sold', updatedAt: serverTimestamp() });
}

export async function listMyBooks(uid: string): Promise<Book[]> {
  const snap = await getDocs(query(booksCol, where('ownerId', '==', uid), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => fromSnap<Book>(d));
}

// ---------- Read ----------

export async function getBook(id: string): Promise<Book | null> {
  const snap = await getDoc(doc(booksCol, id));
  return snap.exists() ? fromSnap<Book>(snap) : null;
}

/** Seller's number. Only the seller and admin may read it; falls back to the old public field. */
export async function getSellerPhone(bookId: string): Promise<string> {
  const contact = await getDoc(doc(contactsCol, bookId));
  if (contact.exists()) return String(contact.data().phone ?? '');
  return (await getBook(bookId))?.contactPhone ?? '';
}

export async function getBookPhotos(book: Pick<Book, 'id' | 'imageCount'>): Promise<Photo[]> {
  const snaps = await Promise.all(
    Array.from({ length: book.imageCount ?? 0 }, (_, i) => getDoc(imageRef(book.id, i))),
  );
  return snaps
    .filter((s) => s.exists())
    .map((s) => s.data() as BookImage)
    .sort((a, b) => a.index - b.index)
    .map(({ data, thumb }) => ({ data, thumb }));
}

const viewedThisSession = new Set<string>();

/** Counts a view once per app session per book. Failures are ignored (views are best-effort). */
export function recordView(bookId: string) {
  if (viewedThisSession.has(bookId)) return;
  viewedThisSession.add(bookId);
  updateDoc(doc(booksCol, bookId), { views: increment(1) }).catch(() => viewedThisSession.delete(bookId));
}

export interface BrowseOptions {
  mode: 'sale' | 'rent';
  categoryId?: string | null;
  search?: string;
  /** District ids to include; empty or omitted means all of Nepal. */
  districts?: string[];
}

export interface BooksPage {
  items: Book[];
  cursor: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

/** One page of approved books for Buy (for sale) or Rent (for rent, not rented). */
export async function fetchBooksPage(opts: BrowseOptions, cursor: QueryDocumentSnapshot | null): Promise<BooksPage> {
  const { primary, rest } = parseSearch(opts.search ?? '');
  const constraints: QueryConstraint[] = [where('status', '==', 'approved')];

  if (opts.mode === 'sale') constraints.push(where('isForSale', '==', true));
  else constraints.push(where('isForRent', '==', true), where('isRented', '==', false));

  if (opts.categoryId) constraints.push(where('categoryId', '==', opts.categoryId));
  // Firestore merges the (district, createdAt) index with the ones above, so one extra index covers every combination.
  const districts = opts.districts ?? [];
  if (districts.length === 1) constraints.push(where('district', '==', districts[0]));
  else if (districts.length > 1) constraints.push(where('district', 'in', districts));
  if (primary) constraints.push(where('keywords', 'array-contains', primary));
  constraints.push(orderBy('createdAt', 'desc'));
  if (cursor) constraints.push(startAfter(cursor));
  constraints.push(limit(PAGE_SIZE));

  const snap = await getDocs(query(booksCol, ...constraints));
  const items = snap.docs
    .map((d) => fromSnap<Book>(d))
    // Extra search words narrow results client-side (Firestore allows one array-contains).
    .filter((b) => rest.every((w) => b.keywords.includes(w)));

  return {
    items,
    cursor: snap.docs.at(-1) ?? null,
    hasMore: snap.docs.length === PAGE_SIZE,
  };
}

// ---------- Home ----------

const HOME_LIMIT = 10;

async function approvedBooks(...constraints: QueryConstraint[]) {
  const snap = await getDocs(query(booksCol, where('status', '==', 'approved'), ...constraints, limit(HOME_LIMIT)));
  return snap.docs.map((d) => fromSnap<Book>(d));
}

export const fetchFeaturedBooks = () => approvedBooks(where('isFeatured', '==', true), orderBy('createdAt', 'desc'));
export const fetchPopularBooks = () => approvedBooks(orderBy('views', 'desc'));
export const fetchNewBooks = () => approvedBooks(orderBy('createdAt', 'desc'));

// ---------- Admin ----------

export async function listBooksByStatus(status: BookStatus, sortField: 'createdAt' | 'updatedAt' = 'createdAt') {
  const snap = await getDocs(query(booksCol, where('status', '==', status), orderBy(sortField, 'desc'), limit(50)));
  return snap.docs.map((d) => fromSnap<Book>(d));
}

export async function listRecentBooks(count = 50) {
  const snap = await getDocs(query(booksCol, orderBy('createdAt', 'desc'), limit(count)));
  return snap.docs.map((d) => fromSnap<Book>(d));
}

export function setBookStatus(bookId: string, status: BookStatus) {
  return updateDoc(doc(booksCol, bookId), { status, updatedAt: serverTimestamp() });
}

/** Moves seller numbers on old listings into the private collection. Returns how many were moved. */
export async function hideOldSellerPhones(): Promise<number> {
  let moved = 0;
  for (;;) {
    const snap = await getDocs(query(booksCol, where('contactPhone', '>', ''), limit(100)));
    if (snap.empty) return moved;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => {
      batch.set(doc(contactsCol, d.id), { ownerId: d.data().ownerId, phone: d.data().contactPhone });
      batch.update(d.ref, { contactPhone: deleteField() });
    });
    await batch.commit();
    moved += snap.size;
  }
}

export function setBookFeatured(bookId: string, isFeatured: boolean) {
  return updateDoc(doc(booksCol, bookId), { isFeatured });
}
