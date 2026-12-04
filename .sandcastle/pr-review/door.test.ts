import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyDoor, type DoorInput } from "./door.ts";

const quiet: DoorInput = { paths: ["tableapi/x.go"], apiChanges: [], apiCheckFailed: false, reviewerDoor: "two-way", reviewerReason: "" };

describe("classifyDoor", () => {
  it("calls an ordinary change a two-way door", () => {
    assert.deepEqual(classifyDoor(quiet), { door: "two-way", reasons: [] });
  });

  it("makes each listed path a one-way door with its own reason", () => {
    const cases: [string, RegExp][] = [
      ["go.mod", /dependencies or the module path/],
      ["go.sum", /dependencies or the module path/],
      ["credentials/oauth.go", /authentication/],
      ["internal/oauth2/token.go", /authentication/],
      ["website/docs/contributing/adrs/011.md", /ADR/],
      ["VERSION", /release file/],
      ["CHANGELOG.md", /release file/],
      [".github/CODEOWNERS", /workflow permissions/],
    ];
    for (const [path, reason] of cases) {
      const result = classifyDoor({ ...quiet, paths: [path] });
      assert.equal(result.door, "one-way", path);
      assert.match(result.reasons.join(" "), reason, path);
    }
  });

  it("does not match a file that only shares a prefix", () => {
    assert.equal(classifyDoor({ ...quiet, paths: ["VERSION.txt", "docs/CHANGELOG.md", "credentials_test.go"] }).door, "two-way");
  });

  it("makes any exported API change a one-way door, additions included", () => {
    const result = classifyDoor({ ...quiet, apiChanges: ["core.New: added"] });
    assert.equal(result.door, "one-way");
    assert.match(result.reasons[0] ?? "", /core\.New: added/);
  });

  it("shortens a long list of API changes", () => {
    const result = classifyDoor({ ...quiet, apiChanges: ["a", "b", "c", "d", "e"] });
    assert.match(result.reasons[0] ?? "", /a; b; c \(and 2 more\)/);
  });

  it("fails safe to one-way when the API check failed", () => {
    const result = classifyDoor({ ...quiet, apiCheckFailed: true });
    assert.equal(result.door, "one-way");
    assert.match(result.reasons[0] ?? "", /check failed/);
  });

  it("lets the reviewer raise a change to one-way and never lower one", () => {
    assert.equal(classifyDoor({ ...quiet, reviewerDoor: "one-way", reviewerReason: "changes observable output" }).door, "one-way");
    assert.equal(classifyDoor({ ...quiet, paths: ["go.mod"], reviewerDoor: "two-way" }).door, "one-way");
  });

  it("reports every reason", () => {
    const result = classifyDoor({ ...quiet, paths: ["go.mod", "VERSION"], apiChanges: ["x"] });
    assert.equal(result.reasons.length, 3);
  });
});
