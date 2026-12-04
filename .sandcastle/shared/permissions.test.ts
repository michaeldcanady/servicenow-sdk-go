import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { permissionsFor } from "./permissions.ts";

describe("permissionsFor", () => {
  for (const access of ["read-only", "edit"] as const) {
    it(`${access}: never lets an agent push, call gh, or edit a workflow`, () => {
      const { deny } = permissionsFor(access);
      for (const rule of ["Bash(git push:*)", "Bash(gh:*)", "Edit(.github/workflows/**)", "Write(.github/workflows/**)"]) {
        assert.ok(deny.includes(rule), rule);
      }
    });
  }

  it("read-only: denies every unlisted tool and every write", () => {
    const permissions = permissionsFor("read-only");
    assert.equal(permissions.mode, "dontAsk");
    for (const rule of ["Edit", "Write", "NotebookEdit", "Bash(git commit:*)"]) {
      assert.ok(permissions.deny.includes(rule), rule);
    }
  });

  it("read-only: allows no shell command that changes anything", () => {
    for (const rule of permissionsFor("read-only").allow) {
      assert.doesNotMatch(rule, /commit|push|rm|mv|checkout|reset|apply|npm|go /);
    }
  });

  it("edit: runs without prompts, because nobody answers them", () => {
    assert.equal(permissionsFor("edit").mode, "bypassPermissions");
  });

  it("edit: does not deny edits outside the workflows path", () => {
    assert.ok(!permissionsFor("edit").deny.includes("Edit"));
  });
});
