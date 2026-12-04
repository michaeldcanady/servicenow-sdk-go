import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { definitionsFor } from "./ensure-labels.ts";
import { LABELS } from "./labels.ts";

describe("definitionsFor", () => {
  it("returns a definition for each factory label and skips every other label", () => {
    assert.deepEqual(
      definitionsFor([LABELS.doorOneWay, "type: bug", LABELS.humanReview]).map((definition) => definition.name),
      [LABELS.humanReview, LABELS.doorOneWay],
    );
  });

  it("covers every factory label", () => {
    assert.equal(definitionsFor(Object.values(LABELS)).length, Object.values(LABELS).length);
  });
});
