import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "../shared/labels.ts";
import { inQueueOrder, pickNext, pickable } from "./queue.ts";

const queued = (number: number, createdAt: string, extra: string[] = []) => ({
  number,
  createdAt,
  labels: [LABELS.implement, ...extra],
});

describe("pickNext", () => {
  it("returns undefined for an empty queue", () => {
    assert.equal(pickNext([]), undefined);
  });

  it("takes a higher priority before an older issue", () => {
    const next = pickNext([queued(1, "2026-01-01T00:00:00Z"), queued(2, "2026-06-01T00:00:00Z", ["priority: high"])]);
    assert.equal(next?.number, 2);
  });

  it("orders urgent, high, medium, low, then unlabeled", () => {
    const order = inQueueOrder([
      queued(5, "2026-01-01T00:00:00Z"),
      queued(4, "2026-01-01T00:00:00Z", ["priority: low"]),
      queued(3, "2026-01-01T00:00:00Z", ["priority: medium"]),
      queued(2, "2026-01-01T00:00:00Z", ["priority: high"]),
      queued(1, "2026-01-01T00:00:00Z", ["priority: urgent"]),
    ]).map((issue) => issue.number);
    assert.deepEqual(order, [1, 2, 3, 4, 5]);
  });

  it("takes the oldest issue within a priority, then the lowest number", () => {
    const order = inQueueOrder([
      queued(9, "2026-02-01T00:00:00Z"),
      queued(8, "2026-01-01T00:00:00Z"),
      queued(7, "2026-01-01T00:00:00Z"),
    ]).map((issue) => issue.number);
    assert.deepEqual(order, [7, 8, 9]);
  });

  it("skips waiting issues and issues in other stages", () => {
    const issues = [
      queued(1, "2026-01-01T00:00:00Z", [LABELS.waiting]),
      { number: 2, createdAt: "2026-01-02T00:00:00Z", labels: [LABELS.candidate] },
      { number: 3, createdAt: "2026-01-03T00:00:00Z", labels: [LABELS.blocked, LABELS.implement] },
      queued(4, "2026-01-04T00:00:00Z"),
    ];
    assert.deepEqual(pickable(issues).map((issue) => issue.number), [4]);
  });

  it("picks a recovering issue", () => {
    const issue = { number: 6, createdAt: "2026-01-01T00:00:00Z", labels: [LABELS.implement, LABELS.recovered] };
    assert.equal(pickNext([issue])?.number, 6);
  });

  it("does not change its input", () => {
    const issues = [queued(2, "2026-02-01T00:00:00Z"), queued(1, "2026-01-01T00:00:00Z")];
    inQueueOrder(issues);
    assert.deepEqual(issues.map((issue) => issue.number), [2, 1]);
  });
});
