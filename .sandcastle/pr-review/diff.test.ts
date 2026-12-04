import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { changedFiles, visibleLines } from "./diff.ts";

const patch = `diff --git a/core/a.go b/core/a.go
index 111..222 100644
--- a/core/a.go
+++ b/core/a.go
@@ -10,3 +10,4 @@ func f() {
 context
-old
+new one
+new two
 tail
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -1 +1 @@
-x
+y
`;

describe("visibleLines", () => {
  it("numbers context and added lines in the new file and skips removed lines", () => {
    const lines = visibleLines(patch).get("core/a.go");
    assert.deepEqual([...(lines ?? [])], [10, 11, 12, 13]);
  });

  it("tracks each file on its own", () => {
    assert.deepEqual([...(visibleLines(patch).get("README.md") ?? [])], [1]);
  });

  it("handles several hunks in one file", () => {
    const text = "+++ b/x.go\n@@ -1,1 +1,1 @@\n+a\n@@ -20,1 +30,2 @@\n b\n+c\n";
    assert.deepEqual([...(visibleLines(text).get("x.go") ?? [])], [1, 30, 31]);
  });

  it("ignores a deleted file, which has no new lines", () => {
    const text = "--- a/gone.go\n+++ /dev/null\n@@ -1,2 +0,0 @@\n-a\n-b\n";
    assert.equal(visibleLines(text).size, 0);
  });

  it("ignores the no-newline marker", () => {
    const text = "+++ b/x.go\n@@ -1 +1 @@\n+a\n\\ No newline at end of file\n+b\n";
    assert.deepEqual([...(visibleLines(text).get("x.go") ?? [])], [1, 2]);
  });
});

describe("changedFiles", () => {
  it("lists each changed file once", () => {
    assert.deepEqual(changedFiles(patch), ["core/a.go", "README.md"]);
  });
});
