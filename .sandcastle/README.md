# Software factory

The factory turns triaged GitHub issues into reviewed pull requests. A human
decides what to build and merges every pull request. The Go SDK imports
nothing from this directory.

This directory holds the shared core, every flow, and the setup scripts. The
full guide is on the docs site, at `website/docs/contributing/software-factory.md`.

## Design

- **One writer for labels.** `shared/lifecycle.ts` holds the stages and one
  table of label edits. Workflows run a role, report an event, and apply the
  edit that the table returns. Workflow files never name a label, and
  `shared/labels.ts` is the only file that spells one.
- **Humans gate the work.** A human adds `agent: implement` after triage. A
  finished spec leaves the issue in the `Specced` stage until then.
- **Agent jobs hold one secret.** An agent job holds
  `CLAUDE_CODE_OAUTH_TOKEN` and read-only permissions. A separate job pushes
  code and edits labels with a GitHub App token.
- **Doors.** The reviewer labels each pull request `door: one-way` or
  `door: two-way`. A one-way door is hard to reverse after release, and it
  never gets automatic fixes.

## Flows

- **Spec** (`.github/workflows/spec.yml`): a human adds the spec label to a
  short issue. The specifier reads the repository, writes a spec, and a script
  puts it in the issue body above the original note. A failed run retries once.
- **Implement** (`.github/workflows/implement.yml`): a human adds the implement
  label to a spec. The implementer builds it on `agent/issue-<n>`, and a
  separate job pushes the branch and opens the pull request. A failed run
  retries once. One run goes at a time.

- **Review** (`.github/workflows/pr-review.yml`): a pull request from this
  repository opens or receives a push. The reviewer checks the change on two
  axes, standards and spec, and judges the door. `apidiff` and path rules can
  raise the door to one-way, and the reviewer can too, but nothing lowers it.
  The first review runs at high effort and later reviews at medium.
- **Address** (`.github/workflows/address-review.yml`): after a review of an
  agent pull request finds fixable problems in a two-way door, the review
  dispatches this flow. The addresser fixes the `must` and `should` findings
  and spec findings in one commit, and a separate job pushes it with the App
  token. The push starts the next review. Each pull request gets two rounds,
  and a one-way door never gets one.

- **Improve** (`.github/workflows/improve.yml`): every night at 06:00 UTC, the
  improver scans the code for places to deepen a module and files up to three
  candidate issues. A candidate is a note, and a person adds the spec label to
  get a spec. The scan pauses at ten open candidates and skips a night when main
  has had no commit in 25 hours. A manual dispatch is a dry run unless you
  clear the option.
- **Retro** (`.github/workflows/retro.yml`): when an agent pull request ends,
  a script moves its issue's labels. After a merge, the retrospector reads the
  reviews and files at most two candidate issues about the agents' environment.
- **Spec drift** (`.github/workflows/spec-drift.yml`): every day, a script
  compares each spec's `## Files` list with the commits that landed since the
  spec was written. It marks the issue drifted, and the queue skips it.
- **Resume** (`.github/workflows/resume.yml`): every hour, a script clears the
  waiting mark from issues that hit a usage limit five hours ago, and starts
  their flow again. The reset time isn't known, so five hours is a guess.
- **Report** (`.github/workflows/report.yml`): every Monday at 07:00 UTC, a
  script comments a summary on the issue titled "Factory weekly report".

Each flow splits into jobs by credential. The agent job holds
`CLAUDE_CODE_OAUTH_TOKEN` and read-only workflow permissions, and nothing else.
The publish job holds a GitHub App token and runs no model. The default
workflow token edits labels, and a label edit with that token starts no other
workflow, so the factory dispatches a retry itself.

## Files

| Path | Purpose |
| --- | --- |
| `shared/labels.ts` | Every label name, color, and description. |
| `shared/lifecycle.ts` | Issue and pull request stages, and the table of label edits. |
| `shared/role.ts` | Each role's prompt, model, effort, and credential. |
| `shared/protected.ts` | Which paths an agent can't change and which need human review. |
| `shared/permissions.ts` | The tool rules for a read-only run and an edit run. |
| `shared/workflow-rules.ts` | The rules that `workflows.test.ts` enforces on workflow files. |
| `shared/agent.ts` | Runs one role's agent through Sandcastle. |
| `shared/issue.ts`, `shared/gh.ts` | Issue reads and edits through the GitHub CLI. |
| `prompts/` | One prompt per role, with `{{PLACEHOLDER}}` values filled by `shared/prompt.ts`. |
| `spec/` | The spec flow: fetch, run, validate, apply. |
| `implement/` | The implement flow: queue, preflight, run, path guard, publish. |
| `pr-review/` | The review flow: apidiff, door rules, diff mapping, review schema and rendering. |
| `address-review/` | The address flow: finding selection, round counting, push checks. |
| `improve/`, `retro/` | The nightly scan and the retrospective: night rules, duplicate check, output schemas. |
| `spec-drift/`, `resume/`, `report/` | The scripts that run without a model. |

Five prompts adapt skills from [mattpocock/skills](https://github.com/mattpocock/skills)
(MIT License). Each prompt file credits its source.

## Set up

Create two repository environments, and don't add protection rules or branch
restrictions to them:

- `factory-agent` holds the secret `CLAUDE_CODE_OAUTH_TOKEN`. Only agent jobs
  use this environment.
- `factory-publish` holds the secret `FACTORY_APP_PRIVATE_KEY`. Only the jobs
  that push code use this environment.

Create a GitHub App that has Contents and Pull requests write access and no
Workflows permission, and store its ID in the repository variable
`FACTORY_APP_ID`. Run `mise run agent:setup` to do these steps with a wizard.

## Develop

Run these tasks from the repository root:

```bash
mise run agent:typecheck   # tsc --noEmit
mise run agent:test        # node:test through tsx
```

`mise run check` runs both.

Change a model or an effort level in `shared/role.ts` only. When a role costs
too much, lower its effort before you switch its model.
