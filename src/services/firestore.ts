import { tr } from '@/i18n';
import type { DocumentData, DocumentSnapshot, QueryDocumentSnapshot } from 'firebase/firestore';

/** Maps a Firestore snapshot to a typed object with its id. Data shape is enforced by security rules. */
export function fromSnap<T extends { id: string }>(snap: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): T {
  return { id: snap.id, ...snap.data() } as T;
}

/** Firestore rejects `undefined`; drop those keys before writing. */
export function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

/** User-facing message for a Firebase error. */
export function errorMessage(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return tr('err.credentials');
    case 'auth/email-already-in-use':
      return tr('err.emailInUse');
    case 'auth/weak-password':
      return tr('err.weakPassword');
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return tr('err.invalidEmail');
    case 'auth/too-many-requests':
      return tr('err.tooMany');
    case 'auth/requires-recent-login':
      return tr('err.recentLogin');
    case 'auth/network-request-failed':
    case 'unavailable':
      return tr('err.network');
    case 'permission-denied':
      return tr('err.permission');
    case 'resource-exhausted':
      return tr('err.quota');
    // Missing / still-building Firestore index. Raw message contains a console URL; don't show it to users.
    case 'failed-precondition':
      if (__DEV__) console.warn('[Firestore index]', error instanceof Error ? error.message : error);
      return tr('err.index');
  }
  if (error instanceof Error && error.message) return error.message;
  return tr('err.generic');
}
