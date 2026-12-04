import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "../shared/labels.ts";
import { RetroSchema, findingBody, labelsFor, type Finding } from "./output.ts";

const finding: Finding = { title: "Add a lint for sentinel reuse", category: "automated check", evidence: "Review of #12 found two new errors.New calls.", change: "Add a custom lint." };

describe("RetroSchema", () => {
  it("accepts up to two findings", () => {
    assert.ok(RetroSchema.safeParse({ findings: [finding, finding] }).success);
    assert.equal(RetroSchema.safeParse({ findings: [finding, finding, finding] }).success, false);
  });

  it("accepts none, which means the run needs no change", () => {
    assert.ok(RetroSchema.safeParse({ findings: [] }).success);
  });

  it("rejects an unknown category", () => {
    assert.equal(RetroSchema.safeParse({ findings: [{ ...finding, category: "vibes" }] }).success, false);
  });
});

describe("labelsFor", () => {
  it("marks the issue as a retrospective candidate", () => {
    assert.deepEqual(labelsFor(), [LABELS.retro, LABELS.candidate, "type: devops"]);
  });
});

describe("findingBody", () => {
  it("names the pull request, the evidence, and the change", () => {
    const body = findingBody(finding, 12);
    assert.match(body, /on #12/);
    assert.match(body, /## Evidence\n\nReview of #12/);
    assert.match(body, /## Suggested change\n\nAdd a custom lint\./);
    assert.match(body, /not a spec/);
  });
});
