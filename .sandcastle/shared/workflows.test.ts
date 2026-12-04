import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { LABELS } from "./labels.ts";
import { agentJobsIn, checkAgentJobs, labelLiteralsIn } from "./workflow-rules.ts";

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sandcastle = join(repositoryRoot, ".sandcastle");

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    if (entry === "node_modules") return [];
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("the real workflows", () => {
  const directory = join(repositoryRoot, ".github", "workflows");
  const files = readdirSync(directory).filter((name) => /\.ya?ml$/.test(name));

  it("keep every agent job to one secret and no write permission", () => {
    const violations = files.flatMap((name) => checkAgentJobs(name, readFileSync(join(directory, name), "utf8")));
    assert.deepEqual(violations, []);
  });

  it("run each role's agent in exactly one job, so the guard has something to check", () => {
    const found = Object.fromEntries(
      ["spec.yml", "implement.yml"].map((name) => [name, agentJobsIn(readFileSync(join(directory, name), "utf8"))]),
    );
    assert.deepEqual(found, { "spec.yml": ["agent"], "implement.yml": ["agent"] });
  });

  it("keep the App token out of every job that runs an agent", () => {
    const source = readFileSync(join(directory, "implement.yml"), "utf8");
    assert.ok(source.includes("create-github-app-token"), "implement.yml should mint the App token in the publish job");
    assert.deepEqual(agentJobsIn(source), ["agent"]);
  });
});

describe("label spelling", () => {
  it("appears only in labels.ts and in tests and docs", () => {
    const files = [...walk(sandcastle), ...walk(join(repositoryRoot, ".github", "workflows"))].filter(
      (path) => !/(^|\/)labels\.ts$/.test(path) && !/\.test\.ts$/.test(path) && !/\.md$/.test(path),
    );
    const offenders = files.flatMap((path) => labelLiteralsIn(readFileSync(path, "utf8")).map((label) => `${relative(repositoryRoot, path)}: ${label}`));
    assert.deepEqual(offenders, []);
  });

  it("finds a label that a file spells out", () => {
    assert.deepEqual(labelLiteralsIn(`gh issue edit 1 --add-label "${LABELS.implement}"`), [LABELS.implement]);
    assert.deepEqual(labelLiteralsIn("gh issue edit 1 --add-label status: reviewed"), []);
  });
});

describe("checkAgentJobs", () => {
  const clean = `
jobs:
  scan:
    permissions:
      contents: read
    steps:
      - run: claude
        env:
          CLAUDE_CODE_OAUTH_TOKEN: \${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
  apply:
    permissions:
      issues: write
    steps:
      - run: gh issue edit
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
`;

  it("accepts an agent job with one secret and read permissions", () => {
    assert.deepEqual(checkAgentJobs("clean.yml", clean), []);
  });

  it("rejects an agent job that holds a second secret", () => {
    const source = `
jobs:
  scan:
    permissions:
      contents: read
    steps:
      - run: claude
        env:
          CLAUDE_CODE_OAUTH_TOKEN: \${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          EXTRA: \${{ secrets.APP_PRIVATE_KEY }}
`;
    assert.deepEqual(
      checkAgentJobs("bad.yml", source).map((violation) => violation.message),
      ["agent job references secret APP_PRIVATE_KEY"],
    );
  });

  it("rejects an agent job with a write permission", () => {
    const source = clean.replace("contents: read", "contents: write");
    const violations = checkAgentJobs("bad.yml", source);
    assert.deepEqual(
      violations.map((violation) => violation.message),
      ["agent job grants contents: write"],
    );
  });

  it("rejects an agent job that declares no permissions", () => {
    const source = clean.replace("    permissions:\n      contents: read\n", "");
    const violations = checkAgentJobs("bad.yml", source);
    assert.deepEqual(
      violations.map((violation) => violation.message),
      ["agent job must declare its permissions as a map"],
    );
  });

  it("rejects an agent job that mints an App token", () => {
    const source = clean.replace("- run: claude", "- uses: actions/create-github-app-token@abc\n      - run: claude");
    const violations = checkAgentJobs("bad.yml", source);
    assert.deepEqual(
      violations.map((violation) => violation.message),
      ["agent job mints or reads a GitHub token"],
    );
  });

  it("ignores jobs that do not hold the agent credential", () => {
    const source = "jobs:\n  push:\n    steps:\n      - run: git push\n        env:\n          TOKEN: ${{ secrets.APP_PRIVATE_KEY }}\n";
    assert.deepEqual(checkAgentJobs("push.yml", source), []);
  });
});
