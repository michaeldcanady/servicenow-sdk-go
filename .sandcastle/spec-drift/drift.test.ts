import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { composeBody, originalNoteOf, specBaseOf, specCheckedOf, stampChecked } from "../spec/spec-output.ts";
import { driftedPaths, listedPaths } from "./drift.ts";

const body = "## Problem statement\n\nx\n\n## Files\n\n- `tableapi/get.go`: change Get\n- policyapi/\n* core/page.go\n\n## Acceptance criteria\n\n- [ ] `mise run check` passes.\n";

describe("listedPaths", () => {
  it("reads each bullet's path", () => {
    assert.deepEqual(listedPaths(body), ["tableapi/get.go", "policyapi", "core/page.go"]);
  });

  it("reads the backticked path when a bullet starts with a word", () => {
    assert.deepEqual(listedPaths("## Files\n\n- Create `core/page.go`\n- Edit `tableapi/get.go`: change Get\n"), ["core/page.go", "tableapi/get.go"]);
  });

  it("returns nothing without a Files section", () => {
    assert.deepEqual(listedPaths("## Problem statement\n\nx"), []);
  });
});

describe("driftedPaths", () => {
  it("matches a file exactly and a directory by prefix", () => {
    assert.deepEqual(driftedPaths(["tableapi/get.go", "policyapi", "core/page.go"], ["tableapi/get.go", "policyapi/x.go", "other.go"]), ["tableapi/get.go", "policyapi"]);
  });

  it("doesn't match a sibling that shares a prefix", () => {
    assert.deepEqual(driftedPaths(["policyapi"], ["policyapi2/x.go"]), []);
  });

  it("returns nothing when no listed path changed", () => {
    assert.deepEqual(driftedPaths(["a.go"], ["b.go"]), []);
  });
});

describe("the spec base marker", () => {
  it("round-trips through composeBody", () => {
    const composed = composeBody("## Files\n\n- a.go", "note", "abc1234");
    assert.equal(specBaseOf(composed), "abc1234");
    assert.deepEqual(listedPaths(composed), ["a.go"]);
  });

  it("returns undefined when a body has no marker", () => {
    assert.equal(specBaseOf(composeBody("spec", "note")), undefined);
  });
});

describe("the spec checked marker", () => {
  const composed = composeBody("## Files\n\n- a.go", "note", "abc1234");

  it("records a checkpoint without touching the base or the spec", () => {
    const stamped = stampChecked(composed, "def5678");
    assert.equal(specCheckedOf(stamped), "def5678");
    assert.equal(specBaseOf(stamped), "abc1234");
    assert.deepEqual(listedPaths(stamped), ["a.go"]);
  });

  it("replaces an earlier checkpoint", () => {
    const again = stampChecked(stampChecked(composed, "def5678"), "0123456");
    assert.equal(specCheckedOf(again), "0123456");
    assert.equal(again.match(/spec-checked/g)?.length, 1);
  });

  it("returns undefined without a checkpoint", () => {
    assert.equal(specCheckedOf(composed), undefined);
  });

  it("is dropped from the original note when a new spec replaces the body", () => {
    assert.equal(originalNoteOf(stampChecked(composed, "def5678")), "note");
  });
});
