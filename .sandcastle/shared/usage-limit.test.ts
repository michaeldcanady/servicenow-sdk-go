import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isUsageLimit } from "./usage-limit.ts";

describe("isUsageLimit", () => {
  it("recognizes the usual messages", () => {
    for (const text of ["Claude AI usage limit reached", "You hit a rate limit", "limit will reset at 5pm", "HTTP 429", "Credit balance is too low"]) {
      assert.equal(isUsageLimit(text), true, text);
    }
  });

  it("ignores ordinary failures", () => {
    for (const text of ["tests failed", "the run ended without a completion signal", "exit code 1", ""]) {
      assert.equal(isUsageLimit(text), false, text);
    }
  });
});
