import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { AGENT_CREDENTIAL, MODELS, ROLES, settingFor, type RoleName } from "./role.ts";

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

describe("ROLES", () => {
  it("gives every role exactly one credential, the agent token", () => {
    for (const role of Object.values(ROLES)) {
      assert.deepEqual(role.credentials, [AGENT_CREDENTIAL], role.name);
    }
  });

  it("names each role after its key", () => {
    for (const [key, role] of Object.entries(ROLES)) {
      assert.equal(role.name, key);
    }
  });

  it("points every prompt at a file that exists", () => {
    for (const role of Object.values(ROLES)) {
      if (role.prompt === undefined) continue;
      assert.ok(existsSync(join(repositoryRoot, ".sandcastle", "prompts", `${role.prompt}.md`)), `${role.name} uses ${role.prompt}`);
    }
  });

  it("gives the roles of the spec and implement workflows a prompt", () => {
    assert.equal(ROLES.specifier.prompt, "specifier");
    assert.equal(ROLES.implementer.prompt, "implementer");
  });

  it("gives the roles of the nightly workflows a prompt", () => {
    assert.equal(ROLES.improver.prompt, "improver");
    assert.equal(ROLES.retrospector.prompt, "retrospector");
  });

  it("gives the roles of the review workflows a prompt", () => {
    assert.equal(ROLES.reviewer.prompt, "reviewer");
    assert.equal(ROLES.addresser.prompt, "addresser");
  });

  it("runs every review on Sonnet", () => {
    for (const situation of ["first", "followup"]) {
      assert.equal(settingFor("reviewer", situation).model, MODELS.sonnet);
    }
  });

  it("gives the first review more effort than a follow-up", () => {
    assert.equal(settingFor("reviewer", "first").effort, "high");
    assert.equal(settingFor("reviewer", "followup").effort, "medium");
  });

  it("matches the agreed model table", () => {
    const expected: Record<RoleName, [string, string]> = {
      improver: [MODELS.sonnet, "high"],
      specifier: [MODELS.sonnet, "high"],
      implementer: [MODELS.sonnet, "medium"],
      reviewer: [MODELS.sonnet, "high"],
      addresser: [MODELS.haiku, "low"],
      retrospector: [MODELS.sonnet, "medium"],
    };
    for (const name of Object.keys(expected) as RoleName[]) {
      const situation = name === "reviewer" ? "first" : "default";
      const setting = settingFor(name, situation);
      assert.deepEqual([setting.model, setting.effort], expected[name], name);
    }
  });

  it("caps every role's turns and spend with a positive limit", () => {
    for (const role of Object.values(ROLES)) {
      for (const [situation, setting] of Object.entries(role.settings)) {
        assert.ok(setting.limits.maxTurns > 0, `${role.name}/${situation} maxTurns`);
        assert.ok(setting.limits.maxBudgetUsd > 0, `${role.name}/${situation} maxBudgetUsd`);
      }
    }
  });

  it("gives the implementer the largest budget, because it writes and tests code", () => {
    const budgets = Object.values(ROLES).flatMap((role) => Object.values(role.settings).map((setting) => setting.limits.maxBudgetUsd));
    assert.equal(settingFor("implementer").limits.maxBudgetUsd, Math.max(...budgets));
  });

  it("never uses Opus", () => {
    for (const role of Object.values(ROLES)) {
      for (const setting of Object.values(role.settings)) {
        assert.doesNotMatch(setting.model, /opus/);
      }
    }
  });
});

describe("settingFor", () => {
  it("throws for an unknown situation", () => {
    assert.throws(() => settingFor("reviewer", "second"), /no situation "second"/);
  });

  it("uses the default situation when none is given", () => {
    assert.equal(settingFor("implementer").effort, "medium");
  });
});
