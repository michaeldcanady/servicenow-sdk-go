import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { hasOwnRule, ownerRules } from "./codeowners.ts";
import { HUMAN_REVIEW_PATHS } from "./protected.ts";

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

describe("ownerRules", () => {
  it("skips comments, blank lines, and the fallback rule", () => {
    const rules = ownerRules("# note\n* @a\n\n/.github/ @a @b # trailing\n/go.mod @a\n/orphan\n");
    assert.deepEqual(rules, [
      { path: ".github/", owners: ["@a", "@b"] },
      { path: "go.mod", owners: ["@a"] },
    ]);
  });
});

describe("hasOwnRule", () => {
  const rules = ownerRules("/.github/ @a\n/VERSION @a\n/website/ @a\n");

  it("matches a directory entry, a file entry, and an entry under a broader rule", () => {
    assert.equal(hasOwnRule(rules, ".github/"), true);
    assert.equal(hasOwnRule(rules, "VERSION"), true);
    assert.equal(hasOwnRule(rules, "website/docs/contributing/adrs/"), true);
  });

  it("doesn't match a sibling that shares a prefix, or a file by prefix", () => {
    assert.equal(hasOwnRule(rules, ".github2/"), false);
    assert.equal(hasOwnRule(rules, "VERSION.txt"), false);
    assert.equal(hasOwnRule(rules, "CHANGELOG.md"), false);
  });
});

describe("the repository's CODEOWNERS file", () => {
  const rules = ownerRules(readFileSync(join(repositoryRoot, ".github", "CODEOWNERS"), "utf8"));

  it("gives every human-review path its own rule, so branch protection can require an owner for it", () => {
    const missing = HUMAN_REVIEW_PATHS.filter((entry) => !hasOwnRule(rules, entry));
    assert.deepEqual(missing, []);
  });
});
