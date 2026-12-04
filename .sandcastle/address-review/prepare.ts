// The first job of an address round. It downloads the review that started the
// round, checks that the pull request is still the one that was reviewed, and
// writes the findings for the addresser. It holds the default read-only token
// and runs no model.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PrInfo } from "../pr-review/prepare.ts";
import { ReviewSchema } from "../pr-review/review-output.ts";
import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { actionableFindings, formatFindings } from "./actionable.ts";
import { nextRoundTrailer } from "./rounds.ts";

export interface AddressInput {
  readonly number: number;
  readonly branch: string;
  readonly headSha: string;
  readonly findings: string;
  readonly trailer: string;
}

async function main(): Promise<void> {
  const number = Number(requireEnv("PR_NUMBER"));
  const reviewRun = requireEnv("REVIEW_RUN");
  const outDir = requireEnv("OUT_DIR");
  if (!/^\d+$/.test(reviewRun) || !Number.isInteger(number) || number <= 0) {
    throw new Error("the pr and review_run inputs must be numbers");
  }
  mkdirSync(outDir, { recursive: true });
  await gh(["run", "download", reviewRun, "--name", "review-result", "--dir", outDir]);
  const info = JSON.parse(readFileSync(join(outDir, "pr.json"), "utf8")) as PrInfo;
  const review = ReviewSchema.parse(JSON.parse(readFileSync(join(outDir, "review.json"), "utf8")));

  const live = JSON.parse((await gh(["pr", "view", String(number), "--json", "state,headRefOid"])).stdout) as { state: string; headRefOid: string };
  const trailer = nextRoundTrailer(info.addressRounds);
  const findings = actionableFindings(review);
  const reasons: string[] = [];
  if (info.number !== number) reasons.push("the review belongs to a different pull request");
  if (!info.agent) reasons.push("the pull request isn't an agent pull request");
  if (live.state !== "OPEN") reasons.push("the pull request isn't open");
  if (live.headRefOid !== info.headSha) reasons.push("the branch changed after the review");
  if (trailer === undefined) reasons.push("the address rounds are spent");
  if (findings.length === 0) reasons.push("the review has nothing to address");
  if (reasons.length > 0 || trailer === undefined) {
    console.log(`Not addressing pull request #${number}: ${reasons.join("; ")}.`);
    setOutput("go", "false");
    return;
  }
  const input: AddressInput = { number, branch: info.branch, headSha: info.headSha, findings: formatFindings(findings), trailer };
  writeFileSync(join(outDir, "address.json"), JSON.stringify(input, null, 2));
  setOutput("go", "true");
}

if (isMain(import.meta.url)) {
  await main();
}
