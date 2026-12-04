import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS, LABEL_DEFINITIONS, PRIORITY_LABELS, priorityRank } from "./labels.ts";

describe("LABELS", () => {
  it("uses the repository's `namespace: value` spelling", () => {
    for (const name of Object.values(LABELS)) {
      assert.match(name, /^(agent|door|strength): [a-z]+( [a-z]+)*(-[a-z]+)?$/, name);
    }
  });

  it("defines each label once", () => {
    const names = Object.values(LABELS);
    assert.equal(new Set(names).size, names.length);
  });
});

describe("LABEL_DEFINITIONS", () => {
  it("defines every label exactly once", () => {
    const defined = LABEL_DEFINITIONS.map((definition) => definition.name).sort();
    assert.deepEqual(defined, Object.values(LABELS).sort());
  });

  it("fits GitHub's limits: a six-digit color and a description of at most 100 characters", () => {
    for (const definition of LABEL_DEFINITIONS) {
      assert.match(definition.color, /^[0-9a-f]{6}$/, definition.name);
      assert.ok(definition.description.length <= 100, `${definition.name}: ${definition.description.length} characters`);
      assert.ok(definition.name.length <= 50, definition.name);
    }
  });
});

describe("priorityRank", () => {
  it("orders urgent before high, medium, low, and unlabeled", () => {
    const ranks = [...PRIORITY_LABELS, "none"].map((name) => priorityRank(name === "none" ? [] : [name]));
    assert.deepEqual(ranks, [0, 1, 2, 3, 4]);
  });

  it("uses the highest priority label when an issue has several", () => {
    assert.equal(priorityRank(["priority: low", "priority: high"]), 1);
  });

  it("ignores unrelated labels", () => {
    assert.equal(priorityRank(["type: bug"]), PRIORITY_LABELS.length);
  });
});
