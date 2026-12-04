# Audit evidence: housekeeping and devops issues

Research ticket: #1034. Map: #1027. Evidence gathered against `main` at commit `3d1b3fdb8` on 2026-12-04.

This file reports facts only. The grilling ticket #1035 decides the verdicts.

The four checks come from the map's Notes: still relevant, well-formed, consistent with the ADRs, and correctly placed.

Limits of this research:

- The research environment has no Go toolchain, so it did not run `go test -cover`. #636 coverage figures are not measured here.
- No ADR in `website/docs/contributing/adrs/` covers issue templates, bug-report automation, contributor onboarding, coverage policy, or build tags. The ADR check for those issues therefore finds no covering ADR.

## Cross-issue facts

- None of the five issues has a `module:*` label.
- None of the five issues has a blocking or blocked-by edge (REST `dependencies/blocked_by` and `dependencies/blocking` return empty lists).
- Labels at the time of research:

| Issue | `status:*` | `type:*` | `priority:*` | Assignee |
| --- | --- | --- | --- | --- |
| #464 | reviewed | devops | low | michaeldcanady |
| #466 | reviewed | documentation | low | michaeldcanady |
| #501 | reviewed | spike | low | none |
| #560 | reviewed | devops | low | none |
| #636 | reviewed | task | low | none |

- The label set `status: needs-info` exists in the repository. The documented triage vocabulary lists it as "Waiting on reporter for more information" (`docs/agents/triage-labels.md`, `.agents/skills/triage/SKILL.md`).
- The label table in `website/docs/contributing/triage.md` (status labels) does not list `status: needs-info`. It lists new, reviewed, in progress, blocked, duplicate, invalid, and wontfix.

## #464 Auto-detect missing information on bug reports

State: open. Created 2026-07-05, last updated 2026-08-20. No comments.

Ask: a GitHub Action on `issues: opened` for `type: bug` issues checks required fields for empty or placeholder content. If fields are missing, it applies `status: needs-info` and comments with the missing fields. The issue is ineligible for triage until the fields are present.

### Still relevant

- No workflow in `.github/workflows/` handles bug-report completeness. A search of the workflows for `needs-info`, `bug report`, and `type: bug` finds no matching automation. `issue-similarity-check.yml` posts related-issue comments and does not check fields.
- The bug form `.github/ISSUE_TEMPLATE/bug-template.yaml` marks SDK version, Go version, module, "What happened?", "What did you expect?", and Reproduction as `required: true`. GitHub's form validation rejects empty required fields at submission. The form has no check for placeholder text.
- The form applies `type: bug` and `status: new` automatically.
- The form's markdown intro says "Please fill in what you can", while the fields are required.
- The issue describes the form as having fields "SDK version, Go version, module, description, expected behavior, reproduction". These match the current form.
- Closed issue #462 "Feat: Improve bug reporting process" is closed. Evidence of its content was not needed beyond its link to the epic.

### Well-formed

- Has `status: reviewed`, `type: devops`, `priority: low`. No `module:*` label.
- Has a job-to-be-done, context, and four acceptance criteria. The title prefix is `[Feature]:` while the type label is `type: devops`.
- The issue states "Part of #461". #461 is closed ("[Epic]: Issue Process Restructuring"). The REST sub-issues list of #461 contains #464 only (open).

### ADR consistency

- No ADR covers issue automation. The nearest records are ADR 012 and ADR 013 (release automation), which are about release flow and not issue triage.
- The issue says "apply `status: needs-info`". The triage skill describes `needs-info` as moving back to `needs-triage` once the reporter replies. No workflow implements that transition.

### Correctly placed

- Parent #461 is closed and has this issue as its only open sub-issue.
- Related open items: none with the same scope. A search of open and closed issues for "needs-info OR missing information bug report" returns #462 (closed) and the two audit tickets.
- The factory workflows merged recently (#1009, #1013, #1016, #1017, #1020) added `agent: *` labels. None of them implements field validation for bug reports.

## #466 Improve new contributor ergonomics

State: open. Created 2026-07-05, last updated 2026-08-20. No comments.

Ask: a labeling guide in `CONTRIBUTING.md` defining good-first-issue criteria (single module, no cross-cutting design decisions, tests in scope), and a rolling minimum of open issues carrying the label, tracked through a saved search or project view.

### Still relevant

- The label `good first issue` exists. No open issue carries it. One closed issue (#83) carries it.
- `CONTRIBUTING.md` does not contain the text "good first issue" or "good-first-issue". It links to a first-PR page (`website/docs/contributing/first-pr.mdx`).
- No file under `website/docs/contributing/`, `docs/`, or `.agents/` defines good-first-issue criteria. Searches for "good first" and "good-first" in those paths return no matches.
- The stale-issue workflow already exempts the label: `reusable-stale-issues.yaml` sets `exempt-labels` to `good first issue,good-first-issue,pinned` by default. Closed issues #472 and #643 added the stale bot.
- Open specs #831 and #832 mention "good first issue" in a search match. These were not read in detail.

### Well-formed

- Has `status: reviewed`, `type: documentation`, `priority: low`. No `module:*` label.
- Has a job-to-be-done and two acceptance criteria. The second criterion ("a rolling minimum") states no number and no tracking location.
- The title prefix is `[Feature]:` while the type label is `type: documentation`.
- The issue names `CONTRIBUTING.md` as the place for the guide. Per `CLAUDE.md`, contributor guides live under `website/docs/contributing/`, and `CONTRIBUTING.md` links to the docs site. `website/docs/contributing/triage.md` holds the label taxonomy.

### ADR consistency

- No ADR covers contributor onboarding or labels.
- The location named in the issue (`CONTRIBUTING.md`) differs from the location that `CLAUDE.md` names for engineering docs (the docs site).

### Correctly placed

- No parent, no sub-issues, no blocking edges. `Part of` text is absent.
- The issue's body does not link to #461, but the REST sub-issues list of #461 does not include it either.
- Overlap candidates among open issues: none found.

## #501 Raw URL vs path-parameter construction

State: open. Created 2026-07-18, last updated 2026-11-05. No comments. Label `type: spike`. No assignee.

Ask: a one-day timeboxed write-up of how raw URL and path-parameter construction behave (including `WithUrl`-style semantics in upstream Kiota SDKs), a decision on whether both are officially supported surface, and documentation of the outcome in a docs page or ADR. Follow-up code issues only if gaps exist.

### Still relevant

- The constructor triad is documented as the repository convention in `website/docs/contributing/conventions.md` (line 28) and `website/docs/contributing/add-api-module.md` (lines 68 to 75). The triad includes `NewDefault<X>RequestBuilder(rawURL, adapter)` and `New<X>RequestBuilder(rawURL, adapter, factory)`.
- ADR 003 refers to the constructor triad as part of the module pattern (line 52). ADR 006 refers to it in a nil-guard context. Neither ADR states whether raw-URL construction is supported public surface.
- `tableapi/table_request_builder.go` and `tableapi/table_item_request_builder.go` implement `NewDefault...RequestBuilder` constructors that take a raw URL.
- No Go code in the repository defines or calls a `WithUrl` function (search of `*.go` outside `.claude/` returns no matches).
- ADR 015 (credentials provider surface) mentions `WithURL` at line 64, in the credentials context only.
- Open issues that mention "raw URL", "rawURL", or "WithUrl": #501 itself, #838, #831 (credentials work), and the two audit tickets. These are not about request-builder construction as far as the titles show.
- No merged PR or closed issue found that records the outcome of this spike.

### Well-formed

- Has `status: reviewed`, `type: spike`, `priority: low`. No `module:*` label (module would be `module: core` if one applied).
- Has a description, timebox, background, and three acceptance criteria. The title prefix is `[Spike]:`.
- The decision criterion ("officially supported surface or internal detail") is stated. The comparison source ("upstream Kiota SDKs") is named without links.

### ADR consistency

- ADR 003 (hand-written on Kiota) and ADR 009 (Kiota naming parity) set parity with Kiota as a design principle. The spike's question depends on Kiota parity.
- The acceptance criteria allow an ADR as the output. The ADR index says the next number is the highest existing number plus one. The highest listed ADR is 023. The index skips 022 (ADRs 021 and 023 exist; no file 022).

### Correctly placed

- No parent, sub-issues, or blocking edges.
- Related areas: ADR 003, ADR 009, ADR 015.

## #560 Remove the unused preview.query build tag from the lint config

State: open. Created 2026-07-25, last updated 2026-11-05. Label `type: devops`. No assignee.

Ask: remove `preview.query` from `run.build-tags` in `.golangci.yml`. If no other tags remain, remove `run.build-tags`. Acceptance: no `preview.query` in `.golangci.yml`, `grep -rn "preview.query" --include='*.go' .` returns nothing, `mise run go:lint` passes.

### Still relevant

- `.golangci.yml` lines 6 to 7 still contain `run.build-tags` with the single entry `preview.query`.
- `grep -rn "preview.query" --include='*.go'` returns no matches (outside `.claude/worktrees`). The `//go:build` constraints in the repository are `integration` (560 files), `snippets` (1360 files), and `e2e` (40 files).
- Other files reference the tag: `.vscode/settings.json` (lines 17 and 143, `-tags=preview.query,integration`) and `.vscode/launch.json` (line 14, `-tags=preview.query,integration`). The issue's scope names only `.golangci.yml`.
- The issue's context table claims four other gaps are closed. Evidence in the repository:
  - Integration tests in CI: `ci.yml` line 256 sets `go-build-flags: "-tags integration"`.
  - `govulncheck`: `reusable-govulncheck.yaml` exists.
  - Pins: not re-verified in this research.
  - `dupl` exclusion: not re-verified in this research.
- Commit `3c3ac7f83` ("fix: make not tests tag gated") touched `ci.yml` and `internal/error_registry_test.go` in the history of the tag. Commits that touched the string `preview.query` include `89016cf4a` (v2 rework, #600), `458745140`, and `fcf0b37fc`.
- `website/docs/user-guide/preview-features.md` describes preview features. It does not mention the `preview.query` tag by name (no match for the string in `website/docs`).
- A comment by the maintainer on 2026-11-05 records the re-scope as roadmap unit P0-23.

### Well-formed

- Has `status: reviewed`, `type: devops`, `priority: low`. No `module:*` label.
- The body states a done condition, scope, out of scope, acceptance criteria, dependencies (none), and the commit type (`chore:`). The body states "Passes all checks" under quality notes.
- The title has no `[Task]:` prefix, unlike #464, #466, #501, and #636.
- The body's "Kind" and "Labels" lines duplicate the labels.
- Acceptance criterion 1 covers `.golangci.yml` only. The editor files named above also carry the tag.

### ADR consistency

- No ADR covers build tags or lint configuration.
- `CLAUDE.md` states that CI and workflow changes use the `chore:` commit type. The issue states `chore:`. A `.golangci.yml` change is lint config and not a workflow file.

### Correctly placed

- No parent, sub-issues, or blocking edges. The issue says it is out of scope relative to #498 (closed epic for the coverage ratchet).
- #560 began as an epic ("five CI coverage gaps"). The re-scope comment and body now describe one unit.

## #636 Identify and file burn-down issues for lowest-coverage packages

State: open. Created 2026-08-20, last updated 2026-11-05. Label `type: task`. No assignee.

Ask: run a coverage report, identify the lowest-coverage packages, and file child issues with package name, current coverage, target coverage, and what is uncovered.

### Still relevant

- The parent #498 "Testing rigor — BDD policy + coverage ratchet" is closed. It carries the `stale` label. The issue states "Part of #498". The sub-issues list of #498 is empty.
- #498's acceptance criteria included "Add coverage ratchet to `ci.yml`" and "Identify and file burn-down issues for lowest-coverage packages". The second criterion is #636.
- A coverage ratchet exists in `.codecov.yml`: the project status check uses `target: auto` with `threshold: 1%`, and the patch check uses a 5% threshold (lines 4 to 21). `ci.yml` references `.codecov.yml` and uploads coverage through Codecov OIDC (merged PR #892). The `.codecov.yml` comment notes that blocking merges requires making `codecov/project` and `codecov/patch` required checks. Whether they are required was not verified.
- Merged PR #927 added mise tasks for the tagged and coverage test runs (`mise run go:test:coverage`).
- `website/docs/contributing/testing.md` documents the coverage tooling (line 93 onward).
- No child issues about package coverage exist in the open or closed set. A search for "coverage burn-down" returns #498 (closed), #636, and the audit tickets.
- Current per-package coverage: not measured (no Go toolchain in the research environment).

### Well-formed

- Has `status: reviewed`, `type: task`, `priority: low`. No `module:*` label. (A `type: test` label also exists in the repository and is documented for coverage improvements in `triage.md`.)
- Has a description and three exit criteria. The exit criteria give no coverage threshold ("Packages below threshold identified" names no threshold).
- The issue's repository-wide scope means no single `module:*` label fits (`module: all` exists).

### ADR consistency

- No ADR covers testing policy or coverage thresholds. `website/docs/contributing/testing.md` covers testing guidance.

### Correctly placed

- Parent #498 is closed and stale, so the parent link points to a closed epic.
- #498 listed this task as part of its acceptance criteria. The two other criteria (policy documentation, ratchet) have corresponding artifacts (`.codecov.yml`, `testing.md`).

## Sources

- Issues read with `gh issue view` and the REST API for sub-issues and dependencies: #464, #466, #501, #560, #636, #461, #498, #1027, #1034.
- Files: `.golangci.yml`, `.vscode/settings.json`, `.vscode/launch.json`, `.codecov.yml`, `.github/ISSUE_TEMPLATE/bug-template.yaml`, `.github/workflows/ci.yml`, `.github/workflows/reusable-stale-issues.yaml`, `CONTRIBUTING.md`, `docs/agents/triage-labels.md`, `.agents/skills/triage/SKILL.md`, `website/docs/contributing/triage.md`, `website/docs/contributing/conventions.md`, `website/docs/contributing/add-api-module.md`, `website/docs/contributing/testing.md`, `website/docs/contributing/adrs/index.md`, ADRs 003, 006, 009, 015.
- Merged PRs: #892, #927.
