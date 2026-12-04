---
title: Software factory
description: How the agent workflows turn triaged issues into reviewed pull requests, what each one does, and how to set them up.
---

# Software factory

The software factory is a set of GitHub Actions workflows that run Claude
agents on this repository. The factory writes specs, implements issues,
reviews pull requests, and files ideas for improvement. You decide what to
build, and you merge every pull request.

The code lives in `.sandcastle/`. The Go SDK imports nothing from that
directory.

## How the work flows

```text
candidate issue ──▶ spec ──▶ queued ──▶ pull request ──▶ review ──▶ merge
 (nightly scan)     (you add a label at the spec and queue steps)
```

1. The nightly scan files up to three **candidate** issues. A candidate is a
   short note, not a spec.
2. You triage a candidate. To get a spec, add the spec label. The specifier
   writes a spec into the issue body and leaves the issue in the `Specced`
   stage.
3. You read the spec. To start the implementer, add the implement label.
4. The implementer builds the spec on a branch named `agent/issue-<n>` and
   opens a pull request.
5. The reviewer reviews the pull request. If the change is a two-way door and
   the review has fixable findings, the addresser fixes them. Each pull
   request gets at most two rounds.
6. You merge the pull request. A retrospective then files at most two ideas to
   improve the agents' environment.

You can also file an issue yourself and add the spec label to it. The factory
treats it like a candidate.

## Workflows

| Workflow | Starts when | What it does |
| --- | --- | --- |
| `improve` | Every day at 06:00 UTC, or a manual dispatch | Scans the code and files up to three candidate issues. |
| `spec` | An issue gains the spec label | Writes a spec into the issue. |
| `implement` | An issue gains the implement label | Builds one issue and opens a pull request. One run goes at a time. |
| `pr-review` | A pull request opens or receives a push | Reviews the change on two axes and labels its door. |
| `address-review` | A review finds fixable problems in an agent pull request | Fixes the findings and pushes one commit. |
| `retro` | A pull request from an agent branch closes | Moves the issue's labels. After a merge, files up to two ideas. |
| `spec-drift` | Every day at 05:00 UTC | Marks a spec when a later commit changed a file it lists. |
| `resume` | Every hour | Restarts issues that hit a usage limit. |
| `report` | Every Monday at 07:00 UTC | Comments a summary on the issue titled "Factory weekly report". |

A manual dispatch of `improve` is a dry run unless you clear the option. A dry
run prints the candidates and files nothing.

## Doors

The reviewer labels each pull request `door: one-way` or `door: two-way`. A
one-way door is hard to reverse after release. A person decides every one-way
door, and the addresser never edits it.

A change is a one-way door when any of these is true:

- It changes the exported API of a package outside `internal/`. This includes
  an addition, because a user can depend on an addition.
- It changes `go.mod` or `go.sum`.
- It changes authentication code in `credentials/` or `internal/oauth2/`.
- It changes an ADR, `VERSION`, or `CHANGELOG.md`.
- It changes anything under `.github/`.
- The API check fails, or the reviewer judges that the change alters behavior
  that users can observe.

Nothing lowers a door. The reviewer and the rules can only raise it.

## What an agent can't do

- An agent never edits a file under `.github/workflows/`.
- An agent never ships a breaking change. The implementer stops instead.
- An agent job holds one secret, the Claude token, and read-only permissions. A
  separate job pushes code with a GitHub App token, and that App has no
  Workflows permission.
- Changes to `.github/`, `.claude/`, `.githooks/`, `.agents/`, `.opencode/`,
  `.sandcastle/`, `CLAUDE.md`, the ADR directory, `VERSION`, and
  `CHANGELOG.md` get the `agent: human review` label. `CODEOWNERS` lists an
  owner for each of these paths.

## Limits

| Limit | Value |
| --- | --- |
| New candidates per night | 3 |
| Open candidates before the scan pauses | 10 |
| Quiet period before the scan skips a night | 25 hours without a commit on main |
| Address rounds per pull request | 2 |
| Ideas per retrospective | 2 |
| Resumes per issue after a usage limit | 3 |
| Turns and spend per agent run | Set per role in `.sandcastle/shared/role.ts` |

When you want to change a model, an effort level, or a spend limit, edit
`.sandcastle/shared/role.ts` and nowhere else. If a role costs too much, lower
its effort before you switch its model.

## Set up

You need admin access to the repository, the GitHub CLI signed in, and a Claude
subscription. Run the wizard from the repository root:

```bash
mise run agent:setup
```

The wizard has six stages. The first stage is a safety check. It confirms that
`main` is protected, that `main` requires code owner review, and that
`CODEOWNERS` has a rule for each human-review path. The remaining stages:

1. Create the factory labels.
2. Create the `factory-agent` and `factory-publish` environments.
3. Store the Claude token in `factory-agent`.
4. Create a GitHub App with Contents and Pull requests write access, and no
   Workflows permission. Store its ID in the variable `FACTORY_APP_ID` (a secret of the
   same name also works) and its
   private key in the `factory-publish` environment.
5. Start a dry run of the nightly scan.

If the first check finds a gap, the wizard offers to disable the scheduled
workflows until you close it.

## Troubleshoot

- **The review job fails with a missing label.** Run `mise run agent:setup`, or
  create the labels it lists. The scripts also create a missing label when they
  add it.
- **A pull request has the `agent: needs human` label.** The addresser spent
  its rounds, or the door is one-way. Finish the pull request by hand.
- **An issue has the `agent: blocked` label.** Read the issue's last comment.
  To retry, add the implement or spec label again.
- **An issue has the `agent: drifted` label.** A later commit changed a file
  that the spec lists. To use the spec as written, remove the label. To write a
  new spec, add the spec label.
- **A workflow doesn't start after a label change.** A label edit that a
  workflow makes with its own token starts no other workflow. The factory
  dispatches the next run itself, and `resume` catches a missed restart within
  an hour.

## Related pages

- [Issue triage](triage.md)
- [Architecture decision records](adrs/index.md)
- [Design decisions](design-decisions.md)
