import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

import { tr } from '@/i18n';
import { db } from '@/lib/firebase';
import type { AppUser, Book, Order, OrderStatus } from '@/types';

import { fromSnap } from './firestore';

const ordersCol = collection(db, 'orders');
const booksCol = collection(db, 'books');

const newestFirst = (a: Order, b: Order) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);

/** Short reference people can read out over the phone. */
export const orderRef = (orderId: string) => orderId.slice(0, 6).toUpperCase();

export const canBuy = (book: Book) => book.status === 'approved' && book.isForSale && !book.isRented && !book.isReserved;

// ---------- Buyer ----------

/** Id of this buyer's new/confirmed order for the book, if any. */
export async function findOpenOrder(uid: string, bookId: string): Promise<string | null> {
  const snap = await getDocs(
    query(ordersCol, where('buyerId', '==', uid), where('bookId', '==', bookId), where('status', 'in', ['new', 'confirmed']), limit(1)),
  );
  return snap.docs[0]?.id ?? null;
}

/** Saves the order; it shows in Admin → Orders immediately. Returns the order id. */
export async function placeOrder(book: Book, buyer: AppUser): Promise<string> {
  if (book.ownerId === buyer.id) throw new Error(tr('order.ownBook'));
  if (!canBuy(book)) throw new Error(tr('order.unavailable'));
  if (await findOpenOrder(buyer.id, book.id)) throw new Error(tr('order.alreadyOrdered'));

  const ref = await addDoc(ordersCol, {
    bookId: book.id,
    bookTitle: book.title,
    bookImage: book.thumbnail,
    price: book.salePrice,
    buyerId: buyer.id,
    buyerName: buyer.name,
    sellerId: book.ownerId,
    sellerName: book.ownerName,
    status: 'new' satisfies OrderStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export function savePickup(orderId: string, pickupDistrict: string, pickupArea: string) {
  return updateDoc(doc(ordersCol, orderId), { pickupDistrict, pickupArea: pickupArea.trim(), updatedAt: serverTimestamp() });
}

export function cancelMyOrder(orderId: string) {
  return updateDoc(doc(ordersCol, orderId), { status: 'cancelled' satisfies OrderStatus, updatedAt: serverTimestamp() });
}

export function subscribeOrder(orderId: string, onChange: (order: Order | null) => void, onError: (e: Error) => void) {
  return onSnapshot(doc(ordersCol, orderId), (snap) => onChange(snap.exists() ? fromSnap<Order>(snap) : null), onError);
}

export async function listMyPurchases(uid: string): Promise<Order[]> {
  const snap = await getDocs(query(ordersCol, where('buyerId', '==', uid)));
  return snap.docs.map((d) => fromSnap<Order>(d)).sort(newestFirst);
}

/** Orders for the user's own books, once admin has confirmed them. The status filter is required by the rules. */
export async function listMySales(uid: string): Promise<Order[]> {
  const snap = await getDocs(query(ordersCol, where('sellerId', '==', uid), where('status', 'in', ['confirmed', 'completed', 'cancelled'])));
  return snap.docs
    .map((d) => fromSnap<Order>(d))
    .filter((o) => !!o.confirmedAt)
    .sort(newestFirst);
}

// ---------- Admin ----------

export async function listOrdersByStatus(status: OrderStatus, count = 100): Promise<Order[]> {
  const snap = await getDocs(query(ordersCol, where('status', '==', status), orderBy('createdAt', 'desc'), limit(count)));
  return snap.docs.map((d) => fromSnap<Order>(d));
}

/** Live number of orders waiting for admin (capped at 100). */
export function subscribeNewOrderCount(onChange: (count: number) => void) {
  return onSnapshot(
    query(ordersCol, where('status', '==', 'new'), limit(100)),
    (snap) => onChange(snap.size),
    () => onChange(0),
  );
}

export function updateOrderPayment(orderId: string, patch: Pick<Order, 'paymentReceived'> | Pick<Order, 'refunded'>) {
  return updateDoc(doc(ordersCol, orderId), { ...patch, updatedAt: serverTimestamp() });
}

/** Confirm: save the meeting details and reserve the book. Fails if unpaid or the book is already taken. */
export async function confirmOrder(order: Order, meetingPlace: string, meetingTime: string): Promise<void> {
  const orderDoc = doc(ordersCol, order.id);
  const bookDoc = doc(booksCol, order.bookId);
  await runTransaction(db, async (tx) => {
    const [orderSnap, bookSnap] = await Promise.all([tx.get(orderDoc), tx.get(bookDoc)]);
    const current = orderSnap.data();
    if (current?.status !== 'new') throw new Error('This order was already handled.');
    if (!current.paymentReceived) throw new Error('Mark the payment as received first.');
    if (!bookSnap.exists()) throw new Error('This book has been deleted.');
    const book = bookSnap.data();
    if (book.isReserved) throw new Error('This book is already reserved for another order.');
    if (book.isRented) throw new Error('This book is out on rent.');
    if (book.status !== 'approved') throw new Error('This book is no longer for sale.');

    tx.update(orderDoc, {
      status: 'confirmed',
      meetingPlace: meetingPlace.trim(),
      meetingTime: meetingTime.trim(),
      confirmedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.update(bookDoc, { isReserved: true });
  });
}

/** Handover done and seller paid: the book becomes sold. */
export async function completeOrder(order: Order): Promise<void> {
  const orderDoc = doc(ordersCol, order.id);
  const bookDoc = doc(booksCol, order.bookId);
  await runTransaction(db, async (tx) => {
    const [orderSnap, bookSnap] = await Promise.all([tx.get(orderDoc), tx.get(bookDoc)]);
    if (orderSnap.data()?.status !== 'confirmed') throw new Error('This order is not confirmed.');
    tx.update(orderDoc, { status: 'completed', updatedAt: serverTimestamp() });
    if (bookSnap.exists()) tx.update(bookDoc, { status: 'sold', isReserved: false, updatedAt: serverTimestamp() });
  });
}

/** Cancel a new or confirmed order; a reserved book becomes available again. */
export async function cancelOrder(order: Order): Promise<void> {
  const orderDoc = doc(ordersCol, order.id);
  const bookDoc = doc(booksCol, order.bookId);
  await runTransaction(db, async (tx) => {
    const [orderSnap, bookSnap] = await Promise.all([tx.get(orderDoc), tx.get(bookDoc)]);
    const status = orderSnap.data()?.status;
    if (status !== 'new' && status !== 'confirmed') throw new Error('This order was already handled.');
    tx.update(orderDoc, { status: 'cancelled', updatedAt: serverTimestamp() });
    // Only a confirmed order holds the reservation; a new one may be competing with someone else's.
    if (status === 'confirmed' && bookSnap.exists()) tx.update(bookDoc, { isReserved: false });
  });
}
