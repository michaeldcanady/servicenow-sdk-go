import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PROMPT_ARGS, placeholdersIn, promptPath, render, type PromptName } from "./prompt.ts";

describe("render", () => {
  it("fills each placeholder", () => {
    assert.equal(render("Issue #{{N}} on {{B}}.", { N: "7", B: "agent/issue-7" }), "Issue #7 on agent/issue-7.");
  });

  it("fills a placeholder that appears twice", () => {
    assert.equal(render("{{A}} and {{A}}", { A: "x" }), "x and x");
  });

  it("leaves a placeholder-shaped string inside a value as written", () => {
    assert.equal(render("body: {{BODY}}", { BODY: "see {{BRANCH}}" }), "body: see {{BRANCH}}");
  });

  it("throws when a value is missing", () => {
    assert.throws(() => render("{{A}} {{B}}", { A: "x" }), /needs a value for: B/);
  });

  it("throws when a value has no placeholder", () => {
    assert.throws(() => render("{{A}}", { A: "x", B: "y" }), /no placeholder for: B/);
  });

  it("ignores text that only looks like a placeholder", () => {
    assert.equal(render("{{lower}} {x} {{ SPACED }}", {}), "{{lower}} {x} {{ SPACED }}");
  });
});

describe("placeholdersIn", () => {
  it("lists each name once, in order", () => {
    assert.deepEqual(placeholdersIn("{{B}} {{A}} {{B}}"), ["B", "A"]);
  });
});

/** The prompts that absorb the body of a skill. */
const ADAPTED: readonly PromptName[] = ["specifier", "implementer", "reviewer", "improver", "retrospector"];

describe("the prompt files", () => {
  for (const name of Object.keys(PROMPT_ARGS) as PromptName[]) {
    const text = readFileSync(promptPath(name), "utf8");

    it(`${name} uses exactly its declared placeholders`, () => {
      assert.deepEqual([...placeholdersIn(text)].sort(), [...PROMPT_ARGS[name]].sort());
    });

    it(`${name} runs unattended: it never asks the user or calls a skill`, () => {
      assert.doesNotMatch(text, /Skill tool|disable-model-invocation|ask the user|check with the user/i);
    });

    it(`${name} credits the skill it adapts, when it adapts one`, { skip: !ADAPTED.includes(name) }, () => {
      assert.match(text, /mattpocock\/skills \(MIT License/);
    });
  }
});
