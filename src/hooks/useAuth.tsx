import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { auth } from '@/lib/firebase';
import { getGoogleCredential, googleSignOut } from '@/lib/google';
import { deleteMyData, ensureUserDoc, subscribeUser } from '@/services/users';
import type { AppUser, UserStatus } from '@/types';

interface AuthState {
  /** True until we know whether someone is signed in and have loaded their profile. */
  initializing: boolean;
  firebaseUser: User | null;
  profile: AppUser | null;
  isAdmin: boolean;
  /** Set when a blocked/suspended user was signed out, so we can show why. */
  restriction: Exclude<UserStatus, 'active'> | null;
  clearRestriction: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  isEmailUser: boolean;
  /** Email/password users must verify before selling or renting. Google users are always verified. */
  emailVerified: boolean;
  resendVerification: () => Promise<void>;
  /** Re-reads verification status from Firebase (after the user clicks the email link). */
  checkVerification: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [restriction, setRestriction] = useState<AuthState['restriction']>(null);
  const [emailVerified, setEmailVerified] = useState(false);

  const signOut = useCallback(async () => {
    await googleSignOut();
    await firebaseSignOut(auth);
  }, []);

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setEmailVerified(user?.emailVerified ?? false);
        setAuthReady(true);
        if (!user) {
          setProfile(null);
          setProfileReady(true);
        } else {
          setProfileReady(false);
        }
      }),
    [],
  );

  // Create the profile on first login, then keep it live so blocking takes effect immediately.
  useEffect(() => {
    if (!firebaseUser) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    ensureUserDoc(firebaseUser)
      .catch(() => undefined) // Profile may already exist; the snapshot below is the source of truth.
      .finally(() => {
        if (cancelled) return;
        unsubscribe = subscribeUser(
          firebaseUser.uid,
          (user) => {
            if (user && user.status !== 'active') {
              setRestriction(user.status);
              void signOut();
              return;
            }
            setProfile(user);
            setProfileReady(true);
          },
          () => setProfileReady(true),
        );
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [firebaseUser, signOut]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(user, { displayName: name.trim() });
    await ensureUserDoc(user, name);
    // Verification link; best-effort (user can resend from the banner).
    await sendEmailVerification(user).catch(() => undefined);
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const checkVerification = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return false;
    await user.reload();
    // Fresh ID token so security rules see email_verified = true right away.
    if (user.emailVerified) await user.getIdToken(true);
    setEmailVerified(user.emailVerified);
    return user.emailVerified;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  // When an unverified user comes back to the app (after tapping the email link), re-check automatically.
  useEffect(() => {
    if (!firebaseUser || emailVerified) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkVerification().catch(() => undefined);
    });
    return () => sub.remove();
  }, [firebaseUser, emailVerified, checkVerification]);

  const signInWithGoogle = useCallback(async () => {
    // Web (browser testing): Firebase popup. Android/iOS: native Google account picker.
    if (Platform.OS === 'web') {
      await signInWithPopup(auth, new GoogleAuthProvider());
      return;
    }
    const credential = await getGoogleCredential();
    if (credential) await signInWithCredential(auth, credential);
  }, []);

  const reauthenticate = useCallback(async (password?: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Not signed in.');
    const isEmail = user.providerData.some((p) => p.providerId === 'password');
    if (isEmail) {
      if (!password) throw new Error('Please enter your password.');
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
    } else if (Platform.OS === 'web') {
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    } else {
      const credential = await getGoogleCredential();
      if (!credential) throw new Error('Google sign-in was cancelled.');
      await reauthenticateWithCredential(user, credential);
    }
    return user;
  }, []);

  const changePassword = useCallback(
    async (current: string, next: string) => {
      const user = await reauthenticate(current);
      await updatePassword(user, next);
    },
    [reauthenticate],
  );

  const deleteAccount = useCallback(
    async (password?: string) => {
      const user = await reauthenticate(password);
      await deleteMyData(user.uid);
      await deleteUser(user);
      await googleSignOut();
    },
    [reauthenticate],
  );

  const value = useMemo<AuthState>(
    () => ({
      initializing: !authReady || (!!firebaseUser && !profileReady),
      firebaseUser,
      profile,
      isAdmin: profile?.role === 'admin',
      restriction,
      clearRestriction: () => setRestriction(null),
      signInWithEmail,
      registerWithEmail,
      signInWithGoogle,
      signOut,
      changePassword,
      deleteAccount,
      isEmailUser: !!firebaseUser?.providerData.some((p) => p.providerId === 'password'),
      emailVerified,
      resendVerification,
      checkVerification,
      sendPasswordReset,
    }),
    [
      authReady,
      firebaseUser,
      profileReady,
      profile,
      restriction,
      signInWithEmail,
      registerWithEmail,
      signInWithGoogle,
      signOut,
      changePassword,
      deleteAccount,
      emailVerified,
      resendVerification,
      checkVerification,
      sendPasswordReset,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** For screens behind the auth gate: the profile is guaranteed to exist there. */
export function useProfile(): AppUser {
  const { profile } = useAuth();
  if (!profile) throw new Error('useProfile used outside the signed-in area');
  return profile;
}
