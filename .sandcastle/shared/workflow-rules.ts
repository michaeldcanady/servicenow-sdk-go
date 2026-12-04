// Rules that every factory workflow must keep. The tests in
// workflows.test.ts run these rules against the real files, so a change that
// breaks a rule fails `mise run check` before it merges.
//
//   1. An agent job holds one secret: CLAUDE_CODE_OAUTH_TOKEN.
//   2. An agent job declares its permissions, and none of them is write.
//   3. A job that reads a secret other than GITHUB_TOKEN declares an
//      environment, so the secret lives in that environment and not the repository.
//   4. Only labels.ts spells a factory label. Workflows and scripts use
//      lifecycle.ts to decide edits, so a label can't change in two places.

import { parse } from "yaml";
import { LABELS } from "./labels.ts";
import { AGENT_CREDENTIAL } from "./role.ts";

export interface Violation {
  readonly file: string;
  readonly job: string | undefined;
  readonly message: string;
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Returns the distinct names of the secrets that `text` references. */
function secretsIn(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(/secrets\.([A-Za-z0-9_]+)/g)) {
    if (match[1] !== undefined) {
      names.add(match[1]);
    }
  }
  return [...names].sort();
}

/** Returns the names of the jobs that hold the agent credential. */
export function agentJobsIn(source: string): string[] {
  const document: unknown = parse(source);
  if (!isRecord(document) || !isRecord(document["jobs"])) {
    return [];
  }
  return Object.entries(document["jobs"])
    .filter(([, job]) => JSON.stringify(job).includes(AGENT_CREDENTIAL))
    .map(([name]) => name);
}

/** Checks rules 1 and 2 against one workflow file's source text. */
export function checkAgentJobs(file: string, source: string): Violation[] {
  const document: unknown = parse(source);
  if (!isRecord(document) || !isRecord(document["jobs"])) {
    return [];
  }
  const violations: Violation[] = [];
  for (const [name, job] of Object.entries(document["jobs"])) {
    const text = JSON.stringify(job);
    if (!text.includes(AGENT_CREDENTIAL)) {
      continue;
    }
    for (const secret of secretsIn(text)) {
      if (secret !== AGENT_CREDENTIAL) {
        violations.push({ file, job: name, message: `agent job references secret ${secret}` });
      }
    }
    if (/github\.token|create-github-app-token/.test(text)) {
      violations.push({ file, job: name, message: "agent job mints or reads a GitHub token" });
    }
    const permissions = isRecord(job) ? job["permissions"] : undefined;
    if (!isRecord(permissions)) {
      violations.push({ file, job: name, message: "agent job must declare its permissions as a map" });
    } else {
      for (const [scope, level] of Object.entries(permissions)) {
        if (level === "write") {
          violations.push({ file, job: name, message: `agent job grants ${scope}: write` });
        }
      }
    }
  }
  return violations;
}

/** Checks rule 3 against one workflow file's source text. */
export function checkSecretEnvironments(file: string, source: string): Violation[] {
  const document: unknown = parse(source);
  if (!isRecord(document) || !isRecord(document["jobs"])) {
    return [];
  }
  const violations: Violation[] = [];
  for (const [name, job] of Object.entries(document["jobs"])) {
    const secrets = secretsIn(JSON.stringify(job)).filter((secret) => secret !== "GITHUB_TOKEN");
    if (secrets.length > 0 && !(isRecord(job) && typeof job["environment"] === "string")) {
      violations.push({ file, job: name, message: `job reads ${secrets.join(", ")} without an environment` });
    }
  }
  return violations;
}

/** Checks rule 4: returns every factory label that `text` spells out. */
export function labelLiteralsIn(text: string): string[] {
  return Object.values(LABELS).filter((label) => text.includes(label));
}
