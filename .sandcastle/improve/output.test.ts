import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "../shared/labels.ts";
import { CandidatesSchema, candidateBody, labelsFor, type Candidate } from "./output.ts";

const candidate: Candidate = {
  title: "Merge duplicated error sentinels",
  type: "refactor",
  strength: "strong",
  files: ["tableapi/errors.go", "errors/errors.go"],
  problem: "Two packages define the same error.",
  direction: "Reuse the shared sentinel.",
};

describe("CandidatesSchema", () => {
  it("accepts up to three candidates", () => {
    assert.ok(CandidatesSchema.safeParse({ candidates: [candidate, candidate, candidate] }).success);
    assert.equal(CandidatesSchema.safeParse({ candidates: [candidate, candidate, candidate, candidate] }).success, false);
  });

  it("accepts an empty list, which means nothing was worth filing", () => {
    assert.ok(CandidatesSchema.safeParse({ candidates: [] }).success);
  });

  it("rejects a candidate with no files or an unknown type", () => {
    assert.equal(CandidatesSchema.safeParse({ candidates: [{ ...candidate, files: [] }] }).success, false);
    assert.equal(CandidatesSchema.safeParse({ candidates: [{ ...candidate, type: "feature" }] }).success, false);
  });
});

describe("labelsFor", () => {
  it("marks the candidate, its strength, and its type", () => {
    assert.deepEqual(labelsFor(candidate), [LABELS.candidate, LABELS.strengthStrong, "type: refactor"]);
    assert.deepEqual(labelsFor({ ...candidate, strength: "explore", type: "test" }), [LABELS.candidate, LABELS.strengthExplore, "type: test"]);
  });
});

describe("candidateBody", () => {
  it("lists the files and says it isn't a spec", () => {
    const body = candidateBody(candidate);
    assert.match(body, /## Files\n\n- `tableapi\/errors\.go`\n- `errors\/errors\.go`/);
    assert.match(body, /not a spec/);
    assert.doesNotMatch(body, /ADR conflict/);
  });

  it("includes an ADR conflict when there is one", () => {
    assert.match(candidateBody({ ...candidate, adrConflict: "Contradicts ADR 002 because..." }), /## ADR conflict\n\nContradicts ADR 002/);
  });
});
