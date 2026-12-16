import { collection, getAggregateFromServer, getCountFromServer, getDocs, orderBy, query, sum, where } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Category } from '@/types';

import { fromSnap } from './firestore';

export interface AdminStats {
  totalUsers: number;
  totalListings: number;
  activeRentals: number;
  totalPenalty: number;
  appShareTotal: number;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const [users, books, active, money] = await Promise.all([
    getCountFromServer(collection(db, 'users')),
    getCountFromServer(collection(db, 'books')),
    getCountFromServer(query(collection(db, 'rentals'), where('status', '==', 'active'))),
    getAggregateFromServer(query(collection(db, 'rentals'), where('status', '==', 'returned')), {
      penalty: sum('penaltyTotal'),
      appShare: sum('appShare'),
    }),
  ]);
  return {
    totalUsers: users.data().count,
    totalListings: books.data().count,
    activeRentals: active.data().count,
    totalPenalty: money.data().penalty ?? 0,
    appShareTotal: money.data().appShare ?? 0,
  };
}

let categoriesCache: Category[] | null = null;

/** Categories rarely change; cached for the app session. */
export async function fetchCategories(force = false): Promise<Category[]> {
  if (categoriesCache && !force) return categoriesCache;
  const snap = await getDocs(query(collection(db, 'categories'), orderBy('order', 'asc')));
  categoriesCache = snap.docs.map((d) => fromSnap<Category>(d));
  return categoriesCache;
}
