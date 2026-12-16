import { buildKeywords, parseSearch, tokenize } from '../keywords';

describe('tokenize', () => {
  it('lowercases and strips punctuation', () => {
    expect(tokenize("Harry Potter: The Philosopher's Stone")).toEqual([
      'harry',
      'potter',
      'the',
      'philosopher',
      's',
      'stone',
    ]);
  });
});

describe('buildKeywords', () => {
  it('adds all prefixes of length >= 2', () => {
    const k = buildKeywords('Harry', 'J. K. Rowling');
    expect(k).toEqual(expect.arrayContaining(['ha', 'har', 'harr', 'harry', 'ro', 'rowling']));
    expect(k).not.toContain('h');
    expect(k).not.toContain('j');
  });

  it('dedupes', () => {
    const k = buildKeywords('Data Data', 'Dave');
    expect(k.filter((x) => x === 'da')).toHaveLength(1);
  });

  it('caps at 100 entries', () => {
    const long = 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz';
    expect(buildKeywords(`${long} ${long.toUpperCase()}x`, long + 'q').length).toBeLessThanOrEqual(100);
  });

  it('handles Nepali text', () => {
    expect(buildKeywords('मुनामदन', 'देवकोटा')).toContain('मुनामदन');
  });
});

describe('parseSearch', () => {
  it('uses the longest word as primary', () => {
    expect(parseSearch('Harry potter')).toEqual({ primary: 'potter', rest: ['harry'] });
  });

  it('returns null for too-short input', () => {
    expect(parseSearch(' a ')).toEqual({ primary: null, rest: [] });
  });
});
