import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { refusalFor, type Preflight } from "./refuse.ts";

const AGENT = "factory[bot]@users.noreply.github.com";

const ready: Preflight = {
  body: "## Problem\n\nx\n\n## Acceptance criteria\n\n- [ ] done\n",
  labels: ["type: feature"],
  hasOpenPr: false,
  branchAuthorEmails: [],
  agentEmail: AGENT,
};

describe("refusalFor", () => {
  it("allows an issue that is a spec, implementable, and clear of other work", () => {
    assert.equal(refusalFor(ready), undefined);
  });

  it("allows an issue whose branch holds only the agent's commits", () => {
    assert.equal(refusalFor({ ...ready, branchAuthorEmails: [AGENT, AGENT] }), undefined);
  });

  it("refuses an issue with no acceptance criteria", () => {
    assert.equal(refusalFor({ ...ready, body: "## Problem\n\nx" })?.reason, "no-spec");
  });

  it("accepts the acceptance-criteria heading in any case and with trailing space", () => {
    assert.equal(refusalFor({ ...ready, body: "## acceptance Criteria  \n- [ ] x" }), undefined);
  });

  it("does not accept the phrase outside a heading", () => {
    assert.equal(refusalFor({ ...ready, body: "See the acceptance criteria below." })?.reason, "no-spec");
  });

  it("refuses an issue with no implementable type label", () => {
    assert.equal(refusalFor({ ...ready, labels: ["type: epic"] })?.reason, "not-implementable");
    assert.equal(refusalFor({ ...ready, labels: [] })?.reason, "not-implementable");
  });

  it("refuses when a pull request is already open", () => {
    assert.equal(refusalFor({ ...ready, hasOpenPr: true })?.reason, "open-pr");
  });

  it("refuses when someone else committed to the branch", () => {
    const refusal = refusalFor({ ...ready, branchAuthorEmails: [AGENT, "person@example.com"] });
    assert.equal(refusal?.reason, "foreign-commits");
  });

  it("reports the first problem in a fixed order", () => {
    const refusal = refusalFor({ ...ready, body: "", labels: [], hasOpenPr: true });
    assert.equal(refusal?.reason, "no-spec");
  });
});
