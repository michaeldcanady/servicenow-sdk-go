import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countRounds, nextRoundTrailer } from "./rounds.ts";

describe("countRounds", () => {
  it("counts each distinct round once", () => {
    const messages = ["fix a\n\nAddress-Round: 1", "fix b\n\nAddress-Round: 1", "fix c\n\nAddress-Round: 2", "plain commit"];
    assert.equal(countRounds(messages), 2);
  });

  it("returns zero when no commit records a round", () => {
    assert.equal(countRounds(["feat: x", "fix: y"]), 0);
    assert.equal(countRounds([]), 0);
  });

  it("ignores a trailer-like phrase inside a line", () => {
    assert.equal(countRounds(["see the Address-Round: 1 note"]), 0);
  });

  it("accepts spaces around the number", () => {
    assert.equal(countRounds(["x\n\nAddress-Round:   3  "]), 1);
  });
});

describe("nextRoundTrailer", () => {
  it("numbers the next round", () => {
    assert.equal(nextRoundTrailer(0), "Address-Round: 1");
    assert.equal(nextRoundTrailer(1), "Address-Round: 2");
  });

  it("returns undefined once the rounds are spent", () => {
    assert.equal(nextRoundTrailer(2), undefined);
    assert.equal(nextRoundTrailer(5), undefined);
  });
});
