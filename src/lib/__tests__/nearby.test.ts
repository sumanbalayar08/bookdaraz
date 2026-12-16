import { DISTRICTS } from '@/constants/districts';

import { distanceKm, nearbyDistricts } from '../nearby';

describe('districts', () => {
  it('has 77 unique districts inside Nepal', () => {
    expect(new Set(DISTRICTS.map((d) => d.id)).size).toBe(77);
    for (const d of DISTRICTS) {
      expect(d.lat).toBeGreaterThan(26.3);
      expect(d.lat).toBeLessThan(30.5);
      expect(d.lng).toBeGreaterThan(80);
      expect(d.lng).toBeLessThan(88.3);
    }
  });
});

describe('nearbyDistricts', () => {
  it('measures Kathmandu to Pokhara as roughly 140 km', () => {
    const km = distanceKm({ lat: 27.7172, lng: 85.324 }, { lat: 28.2096, lng: 83.9856 });
    expect(km).toBeGreaterThan(130);
    expect(km).toBeLessThan(155);
  });

  it('covers the whole valley from Kathmandu, nearest first', () => {
    const ids = nearbyDistricts({ lat: 27.7172, lng: 85.324 });
    expect(ids[0]).toBe('kathmandu');
    expect(ids).toEqual(expect.arrayContaining(['lalitpur', 'bhaktapur']));
    expect(ids).not.toContain('kaski');
    expect(ids.length).toBeLessThanOrEqual(8);
  });

  it('always returns the nearest district in remote areas', () => {
    expect(nearbyDistricts({ lat: 30.0, lng: 81.8 })[0]).toBe('humla');
  });

  it('returns nothing outside Nepal', () => {
    expect(nearbyDistricts({ lat: 51.5, lng: -0.12 })).toEqual([]);
  });
});
