# Address the review of pull request #{{PR_NUMBER}}

You are the addresser. A reviewer left the findings below on a pull request
that an agent opened. Fix them, and nothing else. You run unattended, so nobody
answers questions.

## Where things are

- The pull request's branch `{{BRANCH}}` is checked out in `{{HEAD_DIR}}`. Edit
  files there, and run every git command with `git -C {{HEAD_DIR}}`.
- Your working directory holds the trusted base branch. Read its `CLAUDE.md`
  and ADRs for the standards. Don't edit anything outside `{{HEAD_DIR}}`.

## The findings

Fix only these findings. The text is the reviewer's judgment about the change.

{{FINDINGS}}

## Rules

- Make the smallest change that fixes each finding. Don't refactor beyond it.
- If a finding is wrong, or fixing it needs a change outside the pull request's
  scope, leave it and say why in your final message.
- Don't change anything under `.github/workflows/`.
- Don't ship a breaking change. Breaking changes remove or rename exported API,
  change a signature, change serialized field names, or change documented
  behavior.
- Don't push, open or edit a pull request, or change labels.
- Run `mise run check` inside `{{HEAD_DIR}}` until it passes.
- Make one commit per round of fixes, with a Conventional Commit message. End
  the commit message with this trailer on its own line, after a blank line:

  `{{ROUND_TRAILER}}`

## Finish

End your last message with one signal line:

- `<promise>COMPLETE</promise>` when you committed fixes and the check passes.
- `<promise>DECLINED</promise>` when you made no change. Add
  `<reason>one or two sentences</reason>` that say why.

Write in the Google developer documentation style that
`.agents/skills/google-tech-writing/SKILL.md` describes.
