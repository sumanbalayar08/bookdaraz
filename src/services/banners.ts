import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, updateDoc, where, writeBatch } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Banner } from '@/types';

import { fromSnap, stripUndefined } from './firestore';

const bannersCol = collection(db, 'banners');

export async function listActiveBanners(): Promise<Banner[]> {
  const snap = await getDocs(query(bannersCol, where('isActive', '==', true), orderBy('order', 'asc')));
  return snap.docs.map((d) => fromSnap<Banner>(d));
}

export async function listAllBanners(): Promise<Banner[]> {
  const snap = await getDocs(query(bannersCol, orderBy('order', 'asc')));
  return snap.docs.map((d) => fromSnap<Banner>(d));
}

export async function addBanner(image: string, link: string | undefined, existing: Banner[]) {
  const order = existing.reduce((max, b) => Math.max(max, b.order), 0) + 1;
  await addDoc(bannersCol, stripUndefined({ image, link: link?.trim() || undefined, isActive: true, order }));
}

export const setBannerActive = (id: string, isActive: boolean) => updateDoc(doc(bannersCol, id), { isActive });
export const deleteBanner = (id: string) => deleteDoc(doc(bannersCol, id));

/** Swap a banner with its neighbour. `banners` must be sorted by order. */
export async function moveBanner(banners: Banner[], index: number, direction: -1 | 1) {
  const other = banners[index + direction];
  const current = banners[index];
  if (!other || !current) return;
  const batch = writeBatch(db);
  batch.update(doc(bannersCol, current.id), { order: other.order });
  batch.update(doc(bannersCol, other.id), { order: current.order });
  await batch.commit();
}
