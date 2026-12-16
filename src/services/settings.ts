import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { AppSettings } from '@/types';

import { stripUndefined } from './firestore';

const ref = doc(db, 'settings', 'app');

let cache: AppSettings | null = null;

export async function getAppSettings(force = false): Promise<AppSettings> {
  if (cache && !force) return cache;
  const snap = await getDoc(ref);
  cache = (snap.exists() ? snap.data() : {}) as AppSettings;
  return cache;
}

export async function saveAppSettings(settings: AppSettings) {
  const clean = stripUndefined({
    supportPhone: settings.supportPhone?.trim() || undefined,
    supportWhatsapp: settings.supportWhatsapp?.trim() || undefined,
    supportEmail: settings.supportEmail?.trim() || undefined,
  });
  await setDoc(ref, clean);
  cache = clean;
}
