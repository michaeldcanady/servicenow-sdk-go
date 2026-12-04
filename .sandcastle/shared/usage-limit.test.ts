import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isUsageLimit } from "./usage-limit.ts";

describe("isUsageLimit", () => {
  it("recognizes the usual messages", () => {
    for (const text of ["Claude AI usage limit reached|1760000000", "5-hour limit reached \u2219 resets 3pm", "You've hit your limit \u00b7 resets 5pm", "You\u2019ve hit your weekly limit", "Credit balance is too low", "<reason>Claude AI usage limit reached</reason>", "log line\nError: 5-hour limit reached"]) {
      assert.equal(isUsageLimit(text), true, text);
    }
  });

  it("ignores ordinary failures", () => {
    for (const text of ["tests failed", "the run ended without a completion signal", "exit code 1", "", "the SDK retries on HTTP 429 and respects the rate limit header", "the limit will reset the counter", '<reason>Tests failed: expected "usage limit reached" but received "request rejected".</reason>', "Tests failed: expected usage limit reached"]) {
      assert.equal(isUsageLimit(text), false, text);
    }
  });
});
