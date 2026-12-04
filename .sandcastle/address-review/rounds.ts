// Counts how many address rounds a pull request has used. The addresser ends
// each round's last commit message with an `Address-Round: N` trailer, so the
// commit history is the record and no label has to track it.

import { MAX_ADDRESS_ROUNDS } from "../shared/lifecycle.ts";

export const ROUND_TRAILER = "Address-Round";

/** Returns the number of distinct rounds that the commit messages record. */
export function countRounds(commitMessages: readonly string[]): number {
  const rounds = new Set<number>();
  for (const message of commitMessages) {
    for (const match of message.matchAll(new RegExp(`^${ROUND_TRAILER}:\\s*(\\d+)\\s*$`, "gm"))) {
      rounds.add(Number(match[1]));
    }
  }
  return rounds.size;
}

/** Returns the trailer line for the next round, or undefined when the rounds are spent. */
export function nextRoundTrailer(roundsUsed: number): string | undefined {
  return roundsUsed >= MAX_ADDRESS_ROUNDS ? undefined : `${ROUND_TRAILER}: ${roundsUsed + 1}`;
}
