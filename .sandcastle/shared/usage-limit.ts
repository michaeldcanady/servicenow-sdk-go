// Recognizes a run that stopped because the account hit a usage limit. Such a
// run spent no attempt: the factory parks the issue and tries again later.

const PATTERNS: readonly RegExp[] = [
  /usage limit/i,
  /rate limit/i,
  /limit reached/i,
  /limit will reset/i,
  /\b429\b/,
  /credit balance is too low/i,
  /out of (?:extra )?usage/i,
];

/** Reports whether `text` reads like a usage-limit stop. */
export function isUsageLimit(text: string): boolean {
  return PATTERNS.some((pattern) => pattern.test(text));
}
