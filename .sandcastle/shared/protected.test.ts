import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pathsIn, tierOf, touchesHumanReview, touchesWorkflows } from "./protected.ts";

describe("tierOf", () => {
  it("keeps agents out of workflow files", () => {
    assert.equal(tierOf(".github/workflows/ci.yml"), "workflows");
  });

  it("sends the other .github files and agent configuration to human review", () => {
    for (const path of [
      ".github/CODEOWNERS",
      ".claude/settings.json",
      ".githooks/pre-push",
      ".agents/skills/google-tech-writing/SKILL.md",
      ".opencode/agents/product-manager.md",
      ".sandcastle/shared/lifecycle.ts",
      "CLAUDE.md",
      "website/docs/contributing/adrs/011-release-branches.md",
      "VERSION",
      "CHANGELOG.md",
    ]) {
      assert.equal(tierOf(path), "human-review", path);
    }
  });

  it("leaves SDK code, tests, and docs open", () => {
    for (const path of ["tableapi/table_request_builder.go", "README.md", "website/docs/intro.md", "go.mod"]) {
      assert.equal(tierOf(path), "open", path);
    }
  });

  it("matches a file name exactly, not as a prefix", () => {
    assert.equal(tierOf("VERSION.txt"), "open");
    assert.equal(tierOf("CLAUDE.md.bak"), "open");
    assert.equal(tierOf("docs/CHANGELOG.md"), "open");
  });
});

describe("pathsIn and the touches helpers", () => {
  const paths = [".github/workflows/ci.yml", "CLAUDE.md", "core/base_model.go"];

  it("filters by tier", () => {
    assert.deepEqual(pathsIn("workflows", paths), [".github/workflows/ci.yml"]);
    assert.deepEqual(pathsIn("human-review", paths), ["CLAUDE.md"]);
    assert.deepEqual(pathsIn("open", paths), ["core/base_model.go"]);
  });

  it("reports whether a change touches a tier", () => {
    assert.equal(touchesWorkflows(paths), true);
    assert.equal(touchesHumanReview(paths), true);
    assert.equal(touchesWorkflows(["core/base_model.go"]), false);
    assert.equal(touchesHumanReview(["core/base_model.go"]), false);
  });
});
