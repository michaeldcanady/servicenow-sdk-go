import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatIssue, parseIssue, parseStoredIssue } from "./issue.ts";

const raw = {
  number: 12,
  title: "A title",
  body: "A body",
  labels: [{ name: "type: bug", color: "d73a4a" }, { name: "agent: spec" }],
  createdAt: "2026-12-01T10:00:00Z",
  comments: [{ body: "first" }, { body: "second" }, { author: "x" }],
};

describe("parseIssue", () => {
  it("reads the fields and flattens label names", () => {
    assert.deepEqual(parseIssue(raw), {
      number: 12,
      title: "A title",
      body: "A body",
      labels: ["type: bug", "agent: spec"],
      createdAt: "2026-12-01T10:00:00Z",
      comments: ["first", "second"],
    });
  });

  it("treats a missing comments list as empty", () => {
    assert.deepEqual(parseIssue({ ...raw, comments: undefined }).comments, []);
  });

  it("treats a missing body as empty", () => {
    assert.equal(parseIssue({ ...raw, body: null }).body, "");
  });

  it("rejects malformed issues", () => {
    assert.throws(() => parseIssue(null), /must be an object/);
    assert.throws(() => parseIssue({ ...raw, number: "12" }), /numeric number/);
    assert.throws(() => parseIssue({ ...raw, labels: "x" }), /labels list/);
    assert.throws(() => parseIssue({ ...raw, labels: [{ color: "x" }] }), /string name/);
  });
});

describe("formatIssue", () => {
  it("frames the issue as data and includes its fields", () => {
    const text = formatIssue(parseIssue(raw));
    assert.match(text, /data from a GitHub issue/);
    assert.match(text, /<issue>\nNumber: 12\nTitle: A title\nLabels: type: bug, agent: spec\n\nA body\n/);
    assert.ok(text.endsWith("</issue>"));
  });

  it("includes only the latest three comments, each cut to 2000 characters", () => {
    const base = parseIssue(raw);
    const many = { ...base, comments: ["c1", "c2", "c3", "c4" + "x".repeat(3000)] };
    const text = formatIssue(many);
    assert.doesNotMatch(text, /\nc1\n/);
    assert.match(text, /\nc2\n/);
    assert.ok(text.includes("c4" + "x".repeat(1998)));
    assert.ok(!text.includes("x".repeat(2000)));
  });
});

describe("parseStoredIssue", () => {
  it("reads back what JSON.stringify wrote for a parsed issue", () => {
    const issue = parseIssue(raw);
    assert.deepEqual(parseStoredIssue(JSON.parse(JSON.stringify(issue))), issue);
  });

  it("rejects the raw gh shape and malformed files", () => {
    assert.throws(() => parseStoredIssue(raw), /labels list of strings/);
    assert.throws(() => parseStoredIssue(null), /must be an object/);
    const stored = parseIssue(raw);
    assert.throws(() => parseStoredIssue({ ...stored, comments: [{ body: "x" }] }), /comments list of strings/);
    assert.throws(() => parseStoredIssue({ ...stored, number: "12" }), /numeric number/);
  });
});
