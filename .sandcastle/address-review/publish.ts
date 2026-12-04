// The last job of an address round. It checks the addresser's commits, pushes
// them to the pull request's branch with the GitHub App token, and comments.
// It runs no model. A push by the App starts the next review.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { ensureLabels } from "../shared/ensure-labels.ts";
import { gh, git } from "../shared/gh.ts";
import { LABELS } from "../shared/labels.ts";
import { editArgs, needsHumanEdit } from "../shared/lifecycle.ts";
import type { AddressInput } from "./prepare.ts";
import { judgeAddress } from "./verdict.ts";

function authEnv(token: string): Record<string, string> {
  const credentials = Buffer.from(`x-access-token:${token}`).toString("base64");
  return { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "http.https://github.com/.extraheader", GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${credentials}` };
}

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const appToken = requireEnv("APP_TOKEN");
  const runUrl = requireEnv("RUN_URL");
  const input = JSON.parse(readFileSync(join(outDir, "address.json"), "utf8")) as AddressInput;
  const { stdout } = JSON.parse(readFileSync(join(outDir, "address-result.json"), "utf8")) as { stdout: string };
  const bundle = join(outDir, "address.bundle");

  let messages: string[] = [];
  let paths: string[] = [];
  if (existsSync(bundle)) {
    await git(["fetch", bundle, "+HEAD:refs/heads/address-result"]);
    messages = (await git(["log", "--format=%B%x00", `${input.headSha}..address-result`])).stdout.split("\0").map((message) => message.trim()).filter((message) => message !== "");
    paths = (await git(["diff", "--name-only", `${input.headSha}..address-result`])).stdout.split("\n").filter((line) => line !== "");
  }

  const verdict = judgeAddress({ stdout, messages, paths, trailer: input.trailer });
  if (!verdict.push) {
    const labels = (await gh(["pr", "view", String(input.number), "--json", "labels", "--jq", "[.labels[].name]"])).stdout;
    const handoff = needsHumanEdit(JSON.parse(labels) as string[]);
    const edit = editArgs(handoff);
    if (edit.length > 0) {
      await ensureLabels(handoff.add);
      await gh(["pr", "edit", String(input.number), ...edit]);
    }
    await gh(["pr", "comment", String(input.number), "--body-file", "-"], {
      input: `The addresser didn't push a fix, so a person needs to look. ${verdict.reason}\n\nRun: ${runUrl}`,
    });
    return;
  }
  await git(["push", "origin", `address-result:refs/heads/${input.branch}`], { env: authEnv(appToken) });
  if (verdict.humanReview) {
    await ensureLabels([LABELS.humanReview]);
    await gh(["pr", "edit", String(input.number), "--add-label", LABELS.humanReview]);
  }
  await gh(["pr", "comment", String(input.number), "--body-file", "-"], { input: `The addresser pushed a fix for round ${input.trailer.split(": ")[1] ?? ""}. The next review starts on its own.\n\nRun: ${runUrl}` });
}

if (isMain(import.meta.url)) {
  await main();
}
