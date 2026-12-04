// Finds candidates that repeat an existing issue, so the scan doesn't file the
// same idea twice. The check compares the words of two titles.

const STOP = new Set(["the", "a", "an", "of", "to", "in", "for", "and", "or", "on", "with", "from", "by", "is", "are"]);

function words(title: string): Set<string> {
  const found = title
    .toLowerCase()
    .replace(/^(\s*\[[^\]]*\])+/, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "" && !STOP.has(word));
  return new Set(found);
}

/** Returns the overlap of two titles' words, from 0 to 1. */
export function similarity(a: string, b: string): number {
  const left = words(a);
  const right = words(b);
  if (left.size === 0 || right.size === 0) {
    return 0;
  }
  let shared = 0;
  for (const word of left) {
    if (right.has(word)) shared += 1;
  }
  return shared / (left.size + right.size - shared);
}

export const DUPLICATE_THRESHOLD = 0.6;

/** Reports whether `title` is close enough to any existing title to count as a duplicate. */
export function isDuplicate(title: string, existing: readonly string[]): boolean {
  return existing.some((other) => similarity(title, other) >= DUPLICATE_THRESHOLD);
}
