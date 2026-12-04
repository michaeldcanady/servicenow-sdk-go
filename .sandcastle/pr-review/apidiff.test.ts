import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allChanges, modulePathOf, parseApidiff } from "./apidiff.ts";

describe("parseApidiff", () => {
  it("reads both sections", () => {
    const output = [
      "Incompatible changes:",
      "- tableapi.Get: changed from func() to func(int)",
      "- package gone: removed",
      "",
      "Compatible changes:",
      "- core.NewThing: added",
      "",
    ].join("\n");
    assert.deepEqual(parseApidiff(output), {
      incompatible: ["tableapi.Get: changed from func() to func(int)", "package gone: removed"],
      compatible: ["core.NewThing: added"],
    });
  });

  it("treats a bare list as incompatible, as the -incompatible flag prints it", () => {
    assert.deepEqual(parseApidiff("- a.B: removed\n"), { incompatible: ["a.B: removed"], compatible: [] });
  });

  it("returns nothing for empty output", () => {
    assert.deepEqual(parseApidiff(""), { incompatible: [], compatible: [] });
    assert.deepEqual(parseApidiff("Ignoring internal package x/internal/y\n"), { incompatible: [], compatible: [] });
  });
});

describe("allChanges", () => {
  it("counts additions as well as breaks", () => {
    assert.deepEqual(allChanges({ incompatible: ["a"], compatible: ["b"] }), ["a", "b"]);
  });
});

describe("modulePathOf", () => {
  it("reads the module line", () => {
    assert.equal(modulePathOf("module github.com/michaeldcanady/servicenow-sdk-go/v2\n\ngo 1.27\n"), "github.com/michaeldcanady/servicenow-sdk-go/v2");
  });

  it("throws when there is no module line", () => {
    assert.throws(() => modulePathOf("go 1.27\n"), /no module line/);
  });
});
