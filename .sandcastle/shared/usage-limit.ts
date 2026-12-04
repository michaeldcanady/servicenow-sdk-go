// Recognizes a run that stopped because the account hit a usage limit. Such a
// run spent no attempt: the factory parks the issue and tries again later.
//
// The patterns match the exact messages that the Claude Code CLI prints. A
// loose pattern such as "rate limit" or "429" would also match an agent that
// reports on this SDK's own HTTP handling, and a false match would park an
// issue for hours without spending an attempt.

const PATTERNS: readonly RegExp[] = [
  /usage limit reached/i,
  /\b\d+-hour limit reached/i,
  /you(?:'|\u2019)ve hit your (?:usage |session |weekly )?limit/i,
  /limit reached\W{0,6}(?:resets|will reset)/i,
  /credit balance is too low/i,
];

/** Reports whether `text` reads like a usage-limit stop. */
export function isUsageLimit(text: string): boolean {
  return PATTERNS.some((pattern) => pattern.test(text));
}
