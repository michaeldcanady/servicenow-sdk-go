import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gateOutput } from "./gate.ts";
import { LABELS } from "./labels.ts";

describe("gateOutput", () => {
  it("opens the gate when the event starts the flow", () => {
    assert.equal(gateOutput({ FLOW: "spec", EVENT_NAME: "issues", EVENT_LABEL: LABELS.spec }), "true");
    assert.equal(gateOutput({ FLOW: "implement", EVENT_NAME: "workflow_dispatch", EVENT_LABEL: "" }), "true");
  });

  it("closes the gate for a label that belongs to another flow", () => {
    assert.equal(gateOutput({ FLOW: "implement", EVENT_NAME: "issues", EVENT_LABEL: "type: bug" }), "false");
  });

  it("rejects an unknown flow and a missing variable", () => {
    assert.throws(() => gateOutput({ FLOW: "deploy", EVENT_NAME: "issues" }), /FLOW must be one of/);
    assert.throws(() => gateOutput({ FLOW: "spec" }), /EVENT_NAME is required/);
  });
});
