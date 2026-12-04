# Software factory

The factory turns triaged GitHub issues into reviewed pull requests. A human
decides what to build and merges every pull request. The Go SDK imports
nothing from this directory.

This directory holds the shared core. The workflows that use it arrive in
later pull requests.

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

## Files

| File | Purpose |
| --- | --- |
| `shared/labels.ts` | Every label name, color, and description. |
| `shared/lifecycle.ts` | Issue and pull request stages, and the table of label edits. |
| `shared/role.ts` | Each role's trigger, skill, model, effort, and credential. |
| `shared/protected.ts` | Which paths an agent can't change and which need human review. |
| `shared/workflow-rules.ts` | The rules that `workflows.test.ts` enforces on workflow files. |

## Develop

Run these tasks from the repository root:

```bash
mise run agent:typecheck   # tsc --noEmit
mise run agent:test        # node:test through tsx
```

`mise run check` runs both.

Change a model or an effort level in `shared/role.ts` only. When a role costs
too much, lower its effort before you switch its model.
