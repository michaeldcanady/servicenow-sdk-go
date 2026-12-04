import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "../shared/labels.ts";
import { buildReport, formatReport, type ReportInput } from "./stats.ts";

const since = new Date("2026-11-30T07:00:00Z");
const input: ReportInput = {
  since,
  issues: [{ labels: [LABELS.implement] }, { labels: [LABELS.implement, LABELS.waiting] }, { labels: [LABELS.candidate, LABELS.drifted] }, { labels: [LABELS.blocked] }, { labels: ["type: bug"] }],
  agentPrs: [
    { state: "MERGED", createdAt: "2026-11-25T00:00:00Z", mergedAt: "2026-12-01T00:00:00Z", closedAt: "2026-12-01T00:00:00Z", labels: [] },
    { state: "OPEN", createdAt: "2026-12-02T00:00:00Z", mergedAt: null, closedAt: null, labels: [LABELS.needsHuman, LABELS.doorOneWay] },
    { state: "CLOSED", createdAt: "2026-12-02T00:00:00Z", mergedAt: null, closedAt: "2026-12-03T00:00:00Z", labels: [] },
    { state: "CLOSED", createdAt: "2026-10-01T00:00:00Z", mergedAt: null, closedAt: "2026-10-02T00:00:00Z", labels: [] },
  ],
};

describe("buildReport", () => {
  const report = buildReport(input);

  it("counts open issues by stage", () => {
    assert.equal(report.stages.Queued, 2);
    assert.equal(report.stages.Specced, 1);
    assert.equal(report.stages.Blocked, 1);
    assert.equal(report.stages.Untracked, 1);
  });

  it("counts only this week's pull requests", () => {
    assert.equal(report.opened, 2);
    assert.equal(report.merged, 1);
    assert.equal(report.closedUnmerged, 1);
  });

  it("counts open pull requests that need a person", () => {
    assert.equal(report.needsHuman, 1);
    assert.equal(report.oneWay, 1);
  });

  it("counts the marks", () => {
    assert.equal(report.waiting, 1);
    assert.equal(report.drifted, 1);
    assert.equal(report.openCandidates, 1);
  });
});

describe("formatReport", () => {
  it("renders the week and the tables", () => {
    const text = formatReport(buildReport(input), since, new Date("2026-12-07T07:00:00Z"));
    assert.match(text, /^## Week of 2026-11-30 to 2026-12-07/);
    assert.match(text, /\| Merged this week \| 1 \|/);
    assert.match(text, /\| Queued \| 2 \|/);
    assert.doesNotMatch(text, /Untracked/);
  });

  it("says so when no issue is in a stage", () => {
    const text = formatReport(buildReport({ since, issues: [], agentPrs: [] }), since, since);
    assert.match(text, /No open issue is in a factory stage\./);
  });
});
