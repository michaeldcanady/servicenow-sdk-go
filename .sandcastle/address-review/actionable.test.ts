import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Review } from "../pr-review/review-output.ts";
import { actionableFindings, formatFindings } from "./actionable.ts";

const review: Review = {
  summary: "s",
  door: { kind: "two-way", reason: "" },
  standards: [
    { file: "a.go", line: 3, severity: "must", body: "Fix A.", rule: "R1" },
    { file: "b.go", line: 4, severity: "nit", body: "Tidy B.", rule: "R2" },
    { file: "c.go", line: 5, severity: "should", body: "Fix C.", rule: "R3" },
  ],
  spec: [{ kind: "missing", body: "No retry." }],
  specSource: "issue #1",
};

describe("actionableFindings", () => {
  it("skips nits and keeps must, should, and every spec finding", () => {
    assert.deepEqual(
      actionableFindings(review).map((finding) => finding.location),
      ["a.go:3", "c.go:5", "the whole change"],
    );
  });

  it("returns nothing for a review with only nits", () => {
    const onlyNits: Review = { ...review, standards: [{ file: "b.go", line: 4, severity: "nit", body: "x", rule: "r" }], spec: [] };
    assert.deepEqual(actionableFindings(onlyNits), []);
  });
});

describe("formatFindings", () => {
  it("numbers the findings", () => {
    assert.equal(formatFindings(actionableFindings(review)), "1. a.go:3 - must: Fix A. (R1)\n2. c.go:5 - should: Fix C. (R3)\n3. the whole change - missing: No retry.");
  });
});
