import { DISTRICTS } from '@/constants/districts';

export interface Coords {
  lat: number;
  lng: number;
}

export const NEARBY_KM = 40;
/** Each district multiplies query work, so keep the `in` list short. */
const MAX_DISTRICTS = 8;
/** Farther than this from every district means the user is outside Nepal. */
const MAX_NEAREST_KM = 100;

/** Great-circle distance in km. */
export function distanceKm(a: Coords, b: Coords): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** District ids around a point, nearest first. Always includes the nearest; empty when outside Nepal. */
export function nearbyDistricts(from: Coords): string[] {
  const sorted = DISTRICTS.map((x) => ({ id: x.id, km: distanceKm(from, x) })).sort((a, b) => a.km - b.km);
  if (sorted[0].km > MAX_NEAREST_KM) return [];
  return sorted
    .filter((x, i) => i === 0 || x.km <= NEARBY_KM)
    .slice(0, MAX_DISTRICTS)
    .map((x) => x.id);
}
