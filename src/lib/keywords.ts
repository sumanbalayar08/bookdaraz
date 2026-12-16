const MAX_KEYWORDS = 100;
const MIN_PREFIX = 2;

/** Lowercase, strip punctuation, split into words. Keeps Devanagari letters and vowel signs (\p{M}). */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Search keywords for a book: every prefix (length ≥ 2) of every word in title + author.
 * "Harry" → ha, har, harr, harry. Deduped, capped at 100.
 */
export function buildKeywords(title: string, author: string): string[] {
  const keywords = new Set<string>();
  for (const word of tokenize(`${title} ${author}`)) {
    const chars = Array.from(word); // code points, safe for Devanagari
    for (let len = MIN_PREFIX; len <= chars.length; len++) {
      keywords.add(chars.slice(0, len).join(''));
      if (keywords.size >= MAX_KEYWORDS) return [...keywords];
    }
  }
  return [...keywords];
}

/** Picks the term to send to Firestore (array-contains) plus the rest to filter client-side. */
export function parseSearch(query: string): { primary: string | null; rest: string[] } {
  const words = tokenize(query).filter((w) => Array.from(w).length >= MIN_PREFIX);
  if (words.length === 0) return { primary: null, rest: [] };
  // Longest word narrows results most.
  const sorted = [...words].sort((a, b) => b.length - a.length);
  return { primary: sorted[0], rest: sorted.slice(1) };
}
