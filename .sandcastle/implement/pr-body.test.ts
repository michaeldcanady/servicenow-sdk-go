import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { IMPLEMENTABLE_LABELS, commitTypeFor, prBody, prTitle, subjectFrom } from "./pr-body.ts";

describe("commitTypeFor", () => {
  it("maps each type label to a Conventional Commit type", () => {
    const cases: [string, string][] = [
      ["type: bug", "fix"],
      ["type: feature", "feat"],
      ["type: refactor", "refactor"],
      ["type: documentation", "docs"],
      ["type: test", "test"],
      ["type: devops", "chore"],
    ];
    for (const [label, type] of cases) {
      assert.equal(commitTypeFor([label]), type, label);
    }
  });

  it("returns undefined for labels that name no type", () => {
    assert.equal(commitTypeFor(["type: epic", "type: spike", "status: reviewed"]), undefined);
  });

  it("prefers a bug over a feature when both labels exist", () => {
    assert.equal(commitTypeFor(["type: feature", "type: bug"]), "fix");
  });

  it("lists every implementable label", () => {
    assert.equal(IMPLEMENTABLE_LABELS.length, 6);
  });
});

describe("subjectFrom", () => {
  it("removes leading tags and lowercases an ordinary first word", () => {
    assert.equal(subjectFrom("[Story] Record-scoped attachment helper ForRecord"), "record-scoped attachment helper ForRecord");
    assert.equal(subjectFrom("[Epic] [Core] Add the thing"), "add the thing");
  });

  it("keeps an acronym or identifier as written", () => {
    assert.equal(subjectFrom("HTTP retries"), "HTTP retries");
    assert.equal(subjectFrom("tableapi paging"), "tableapi paging");
  });
});

describe("prTitle", () => {
  it("builds a title that satisfies the Conventional Commits lint", () => {
    const title = prTitle(["type: bug"], "[Bug] Nil response panics");
    assert.equal(title, "fix: nil response panics");
    assert.match(title ?? "", /^(fix|feat|chore|docs|style|refactor|perf|test)(\([^)]+\))?!?: [^ ].*$/);
  });

  it("returns undefined when no label names a commit type", () => {
    assert.equal(prTitle([], "Anything"), undefined);
  });

  it("truncates a long title to 100 characters", () => {
    const title = prTitle(["type: feature"], "x".repeat(300));
    assert.equal(title?.length, 100);
    assert.ok(title?.endsWith("…"));
  });
});

describe("prBody", () => {
  it("links the issue so that branch-policy.yml passes", () => {
    assert.match(prBody(42, ""), /#42/);
    assert.ok(prBody(42, "").startsWith("Closes #42."));
  });

  it("includes the agent's notes under a heading and omits the heading when there are none", () => {
    assert.match(prBody(7, "  Chose A over B.  "), /## Notes\n\nChose A over B\./);
    assert.doesNotMatch(prBody(7, "   "), /## Notes/);
  });

  it("ends with the attribution line", () => {
    assert.ok(prBody(7, "x").endsWith("🤖 Generated with [Claude Code](https://claude.com/claude-code)"));
  });
});
