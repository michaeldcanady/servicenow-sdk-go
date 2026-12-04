import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { composeBody, originalNoteOf, sectionOf, specProblems } from "./spec-output.ts";

const good = `## Problem statement

x

## Solution

x

## User stories

1. As a user, I want a, so that b.

## Implementation decisions

- x

## Testing decisions

- x

## Files

- tableapi/table_request_builder.go

## Acceptance criteria

- [ ] The thing works.
- [ ] \`mise run check\` passes.

## Out of scope

- x

## Further notes

x
`;

describe("specProblems", () => {
  it("accepts a complete spec", () => {
    assert.deepEqual(specProblems(good), []);
  });

  it("names each missing section", () => {
    const problems = specProblems(good.replace("## Out of scope\n\n- x\n\n", ""));
    assert.deepEqual(problems, ['missing the "## Out of scope" section']);
  });

  it("matches headings without regard to case", () => {
    assert.deepEqual(specProblems(good.replace("## Files", "## files")), []);
  });

  it("requires at least one path under Files", () => {
    assert.deepEqual(specProblems(good.replace("- tableapi/table_request_builder.go", "none yet")), [
      'the "## Files" section lists no paths',
    ]);
  });

  it("requires checklist items under Acceptance criteria", () => {
    const spec = good.replace(/- \[ \] The thing works\.\n- \[ \] `mise run check` passes\./, "It works.");
    assert.deepEqual(specProblems(spec), ['the "## Acceptance criteria" section has no checklist items']);
  });

  it("requires the check to be the last criterion", () => {
    const spec = good.replace("- [ ] The thing works.\n- [ ] `mise run check` passes.", "- [ ] `mise run check` passes.\n- [ ] The thing works.");
    assert.equal(specProblems(spec).length, 1);
    assert.match(specProblems(spec)[0] ?? "", /last acceptance criterion/);
  });

  it("rejects a spec that still has the output tag", () => {
    assert.deepEqual(specProblems(`${good}\n</spec>`), ["the spec still contains a <spec> tag"]);
  });

  it("reports every problem, not only the first", () => {
    assert.ok(specProblems("just some text").length >= REQUIRED_COUNT);
  });
});

const REQUIRED_COUNT = 8;

describe("sectionOf", () => {
  it("returns a section's text without its heading", () => {
    assert.equal(sectionOf(good, "Solution"), "x");
  });

  it("returns undefined for a missing section", () => {
    assert.equal(sectionOf(good, "Nope"), undefined);
  });

  it("reads the last section to the end of the text", () => {
    assert.equal(sectionOf(good, "Further notes"), "x");
  });
});

describe("composeBody and originalNoteOf", () => {
  it("keeps the original note under its own heading", () => {
    const body = composeBody(good, "make it faster");
    assert.match(body, /## Original note\n\nmake it faster$/);
  });

  it("round-trips the original note", () => {
    assert.equal(originalNoteOf(composeBody(good, "make it faster")), "make it faster");
  });

  it("omits the heading when there was no note", () => {
    assert.doesNotMatch(composeBody(good, "  "), /Original note/);
  });

  it("treats a body without the heading as all note", () => {
    assert.equal(originalNoteOf("  just a note  "), "just a note");
  });
});
