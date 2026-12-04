import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { composeBody, specBaseOf } from "../spec/spec-output.ts";
import { driftedPaths, listedPaths } from "./drift.ts";

const body = "## Problem statement\n\nx\n\n## Files\n\n- `tableapi/get.go`: change Get\n- policyapi/\n* core/page.go\n\n## Acceptance criteria\n\n- [ ] `mise run check` passes.\n";

describe("listedPaths", () => {
  it("reads each bullet's path", () => {
    assert.deepEqual(listedPaths(body), ["tableapi/get.go", "policyapi", "core/page.go"]);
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
