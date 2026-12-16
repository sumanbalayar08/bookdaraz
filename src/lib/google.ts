import { isRunningInExpoGo } from 'expo';
import { GoogleAuthProvider, type OAuthCredential } from 'firebase/auth';
import { Platform } from 'react-native';

/**
 * Where the Google button can work:
 * - web: Firebase popup
 * - Android app build: native picker (configured for Android)
 * Not in Expo Go (no native module) and not on iOS (no iOS OAuth client configured; Play Store only).
 */
export function isGoogleSignInAvailable(): boolean {
  if (Platform.OS === 'web') return true;
  if (isRunningInExpoGo()) return false;
  return Platform.OS === 'android';
}

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

let modulePromise: Promise<GoogleSignInModule> | null = null;
let configured = false;

/**
 * Loads the native Google Sign-In module on first use instead of at app start.
 * Expo Go doesn't include this native module; importing it eagerly would crash the
 * whole app there. Lazy-loading keeps everything else usable in Expo Go.
 */
async function loadModule(): Promise<GoogleSignInModule> {
  // Never even load the native module where it can't exist (avoids the dev red screen in Expo Go).
  if (!isGoogleSignInAvailable()) {
    throw new Error('Google sign-in is available in the Android app. Please use email sign-in here.');
  }
  modulePromise ??= import('@react-native-google-signin/google-signin');
  try {
    const mod = await modulePromise;
    if (!configured) {
      const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      if (!webClientId) throw new Error('Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env');
      mod.GoogleSignin.configure({ webClientId });
      configured = true;
    }
    return mod;
  } catch (e) {
    modulePromise = null;
    if (e instanceof Error && e.message.includes('EXPO_PUBLIC')) throw e;
    throw new Error('Google sign-in needs the BookDaraz app build (it does not work in Expo Go). Use email sign-in here.');
  }
}

/**
 * Runs the native Google account picker and returns a Firebase credential.
 * Returns null if the user cancels.
 */
export async function getGoogleCredential(): Promise<OAuthCredential | null> {
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = await loadModule();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    const { idToken } = response.data;
    if (!idToken) throw new Error('Google did not return an ID token.');
    return GoogleAuthProvider.credential(idToken);
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS) return null;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play Services is not available on this device.');
      }
    }
    throw error;
  }
}

export async function googleSignOut() {
  if (!configured || !modulePromise) return;
  const { GoogleSignin } = await modulePromise;
  await GoogleSignin.signOut().catch(() => undefined);
}
