import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { REVIEW_MARKER, renderReview } from "./render.ts";
import type { Review } from "./review-output.ts";

const visible = new Map([["core/a.go", new Set([10, 11])]]);
const twoWay = { door: "two-way", reasons: [] } as const;

const review: Review = {
  summary: "One finding.",
  door: { kind: "two-way", reason: "" },
  standards: [
    { file: "core/a.go", line: 10, severity: "must", body: "Return the shared sentinel.", rule: "CLAUDE.md error sentinels" },
    { file: "core/a.go", line: 99, severity: "nit", body: "Rename it.", rule: "Mysterious Name" },
  ],
  spec: [],
  specSource: "issue #12",
};

describe("renderReview", () => {
  it("puts a finding on a visible line inline and the rest in the body", () => {
    const rendered = renderReview(review, twoWay, visible);
    assert.deepEqual(rendered.comments, [
      { path: "core/a.go", line: 10, side: "RIGHT", body: "**must** (CLAUDE.md error sentinels): Return the shared sentinel." },
    ]);
    assert.match(rendered.body, /`core\/a\.go:99` \*\*nit\*\* \(Mysterious Name\): Rename it\./);
  });

  it("marks the review so scripts can find it", () => {
    assert.ok(renderReview(review, twoWay, visible).body.startsWith(REVIEW_MARKER));
  });

  it("states a two-way door briefly", () => {
    assert.match(renderReview(review, twoWay, visible).body, /Door: two-way/);
  });

  it("states a one-way door with every reason", () => {
    const rendered = renderReview(review, { door: "one-way", reasons: ["it changes go.mod", "it adds API"] }, visible);
    assert.match(rendered.body, /Door: one-way/);
    assert.match(rendered.body, /- it changes go\.mod\n- it adds API/);
  });

  it("says when no spec was available", () => {
    const rendered = renderReview({ ...review, specSource: "none" }, twoWay, visible);
    assert.match(rendered.body, /No spec was available/);
  });

  it("reports a clean spec axis", () => {
    assert.match(renderReview(review, twoWay, visible).body, /Source: issue #12\. No findings\./);
  });

  it("puts a spec finding without a visible line in the body", () => {
    const withSpec: Review = { ...review, spec: [{ kind: "missing", body: 'The spec says "retry once"; nothing retries.' }] };
    assert.match(renderReview(withSpec, twoWay, visible).body, /- \*\*missing\*\*: The spec says "retry once"/);
  });

  it("puts a spec finding on a visible line inline", () => {
    const withSpec: Review = { ...review, spec: [{ kind: "wrong", body: "Wrong.", file: "core/a.go", line: 11 }] };
    const rendered = renderReview(withSpec, twoWay, visible);
    assert.equal(rendered.comments.length, 2);
    assert.match(rendered.body, /1 finding, shown inline/);
  });

  it("reports no standards findings plainly", () => {
    assert.match(renderReview({ ...review, standards: [] }, twoWay, visible).body, /## Standards\n\nNo findings\./);
  });
});
