// Decides whether a spec has drifted: a commit that landed after the spec was
// written touched a file that the spec lists.

import { sectionOf } from "../spec/spec-output.ts";

/** Returns the paths in a body's "## Files" section. Each bullet starts with a path, optionally in backticks. */
export function listedPaths(body: string): string[] {
  const section = sectionOf(body, "Files");
  if (section === undefined) {
    return [];
  }
  const paths: string[] = [];
  for (const line of section.split("\n")) {
    const match = /^\s*[-*]\s+`?([^\s`:]+)`?/.exec(line);
    if (match?.[1] !== undefined) {
      paths.push(match[1].replace(/\/+$/, ""));
    }
  }
  return paths;
}

/** Returns the listed paths that `changed` touched. A listed directory matches every file under it. */
export function driftedPaths(listed: readonly string[], changed: readonly string[]): string[] {
  return listed.filter((path) => changed.some((file) => file === path || file.startsWith(`${path}/`)));
}
