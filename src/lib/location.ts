import { nearbyDistricts } from './nearby';

export type LocateFailure = 'denied' | 'unavailable' | 'outside';
export type LocateResult = { ok: true; districts: string[] } | { ok: false; reason: LocateFailure };

const TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Location timed out')), TIMEOUT_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/**
 * Finds the districts around the user. Coordinates stay on the device; only district ids are used.
 * expo-location is loaded lazily: builds made before it was added lack the native module, and
 * those should fall back to picking a district rather than crash.
 */
export async function locateNearbyDistricts(): Promise<LocateResult> {
  try {
    const Location = await import('expo-location');
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { ok: false, reason: 'denied' };
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 })) ??
      (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low })));
    const districts = nearbyDistricts({ lat: position.coords.latitude, lng: position.coords.longitude });
    return districts.length ? { ok: true, districts } : { ok: false, reason: 'outside' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
