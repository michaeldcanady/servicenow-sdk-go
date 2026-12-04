import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_RESUMES, isDue, labeledAt, resumeCount, type TimelineEvent } from "./due.ts";

const events: TimelineEvent[] = [
  { event: "labeled", label: { name: "w" }, created_at: "2026-12-04T01:00:00Z" },
  { event: "unlabeled", label: { name: "w" }, created_at: "2026-12-04T02:00:00Z" },
  { event: "labeled", label: { name: "w" }, created_at: "2026-12-04T10:00:00Z" },
  { event: "labeled", label: { name: "other" }, created_at: "2026-12-04T12:00:00Z" },
  { event: "commented", created_at: "2026-12-04T13:00:00Z" },
];

describe("labeledAt", () => {
  it("returns the latest time the label was added", () => {
    assert.equal(labeledAt(events, "w")?.toISOString(), "2026-12-04T10:00:00.000Z");
  });

  it("returns undefined when the label never appears", () => {
    assert.equal(labeledAt(events, "missing"), undefined);
  });
});

describe("isDue", () => {
  const since = new Date("2026-12-04T10:00:00Z");

  it("waits five hours", () => {
    assert.equal(isDue(since, new Date("2026-12-04T14:59:00Z")), false);
    assert.equal(isDue(since, new Date("2026-12-04T15:00:00Z")), true);
  });

  it("treats an unknown time as due, so an issue can't stay parked forever", () => {
    assert.equal(isDue(undefined, new Date()), true);
  });
});

describe("resumeCount", () => {
  it("counts the removals of the label", () => {
    assert.equal(resumeCount(events, "w"), 1);
    assert.equal(resumeCount(events, "missing"), 0);
  });

  it("allows three resumes", () => {
    assert.equal(MAX_RESUMES, 3);
  });
});
