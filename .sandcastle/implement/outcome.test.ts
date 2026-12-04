import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ALL_SIGNALS, STOP_SIGNALS, eventFor, judge } from "./outcome.ts";

describe("judge", () => {
  it("accepts a completion signal with commits", () => {
    assert.deepEqual(judge("done <promise>COMPLETE</promise>", 2), { kind: "complete" });
  });

  it("fails a completion signal with no commits", () => {
    const outcome = judge("<promise>COMPLETE</promise>", 0);
    assert.equal(outcome.kind, "failed");
  });

  it("fails a run with no signal and uses the agent's reason", () => {
    assert.deepEqual(judge("tests would not pass <reason>checks failed twice</reason>", 3), {
      kind: "failed",
      reason: "checks failed twice",
    });
  });

  it("falls back to a default reason when the agent gave none", () => {
    assert.deepEqual(judge("", 0), { kind: "failed", reason: "the run ended without a completion signal" });
  });

  it("reads each stop signal with the agent's reason", () => {
    for (const signal of Object.keys(STOP_SIGNALS) as (keyof typeof STOP_SIGNALS)[]) {
      const outcome = judge(`<promise>${signal}</promise><reason>because</reason>`, 1);
      assert.deepEqual(outcome, { kind: "stopped", signal, reason: "because" });
    }
  });

  it("uses the signal's default reason when the agent gave none", () => {
    const outcome = judge("<promise>SPEC_BREAKING</promise>", 0);
    assert.deepEqual(outcome, { kind: "stopped", signal: "SPEC_BREAKING", reason: STOP_SIGNALS.SPEC_BREAKING });
  });

  it("prefers a stop signal over a completion signal", () => {
    const outcome = judge("<promise>COMPLETE</promise><promise>SPEC_STALE</promise>", 4);
    assert.equal(outcome.kind, "stopped");
  });

  it("uses the last reason when the agent gave several", () => {
    const outcome = judge("<reason>first</reason> <reason> second </reason>", 0);
    assert.deepEqual(outcome, { kind: "failed", reason: "second" });
  });

  it("treats an empty reason as missing", () => {
    assert.deepEqual(judge("<reason>  </reason>", 0), { kind: "failed", reason: "the run ended without a completion signal" });
  });
});

describe("eventFor", () => {
  it("maps each outcome to a lifecycle event", () => {
    assert.equal(eventFor({ kind: "complete" }), "pr-opened");
    assert.equal(eventFor({ kind: "stopped", signal: "SPEC_STALE", reason: "x" }), "stopped");
    assert.equal(eventFor({ kind: "failed", reason: "x" }), "run-failed");
  });
});

describe("ALL_SIGNALS", () => {
  it("lists the completion signal and every stop signal", () => {
    assert.deepEqual(ALL_SIGNALS, [
      "<promise>COMPLETE</promise>",
      "<promise>SPEC_STALE</promise>",
      "<promise>SPEC_PROTECTED</promise>",
      "<promise>SPEC_BREAKING</promise>",
    ]);
  });
});

describe("usage limits", () => {
  it("judges a limit message as a limit, not a failure", () => {
    assert.deepEqual(judge("<reason>Claude AI usage limit reached</reason>", 0), { kind: "limit", reason: "Claude AI usage limit reached" });
    assert.equal(judge("Claude AI usage limit reached|1760000000", 0).kind, "limit");
    assert.equal(eventFor({ kind: "limit", reason: "x" }), "limit-hit");
  });

  it("keeps an ordinary failure a failure", () => {
    assert.equal(judge("<reason>tests failed</reason>", 0).kind, "failed");
    assert.equal(judge("<reason>the SDK handles HTTP 429 and rate limit headers</reason>", 0).kind, "failed");
  });
});
