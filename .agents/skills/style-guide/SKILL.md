---
name: style-guide
description: >-
  Applies this repo's style guide (website/docs/contributing/style-guide.md) to
  Go source, tests, Gherkin features, docs pages, snippets, commit messages,
  branch names, shell scripts, and workflow YAML. Covers naming (packages,
  files, receivers, constructors, interfaces), doc comments, error strings,
  import grouping, nolint scope, test names, require versus assert,
  t.Parallel with httpmock, Gherkin tags and steps, and Conventional Commit
  form. USE before you write or edit code, tests, feature files, docs, scripts,
  or commit and PR text in this repo, and USE when you review a change for
  style. Run it together with google-tech-writing for any prose. Not for
  architecture decisions, which design-decisions covers.
---

# Style guide

The style guide at `website/docs/contributing/style-guide.md` is the source of
truth. This skill makes you apply it. Read the page before you start, because
the page can change and this skill doesn't repeat it.

## Before you write

1. Read `website/docs/contributing/style-guide.md` for the sections that match
   your change: Go source, Tests, Gherkin feature files, Documentation and
   prose, Commits and branches, or Shell scripts and YAML.
2. Read `website/docs/contributing/conventions.md` for structure rules that the
   style guide links to instead of repeating.
3. Open one neighbor file of the same kind (`tableapi/` for Go, an existing
   `.feature` for Gherkin) and match it.

## Check your own work

Before you report a change as done, check it against these rules. Each rule is
tagged **Tool** or **Review** in the guide. Tools catch the first kind, so you
carry the second kind.

- Does every new exported identifier have a doc comment that starts with its
  name and ends in a period?
- Do file names use lowercase `snake_case.go`, and do receivers match the
  other methods on the type?
- Are error strings lowercase, free of trailing punctuation and em dashes, and
  wrapped as `failed to <verb> <object>: %w`?
- Does each `//nolint` name one linter and give a reason?
- Does each subtest name state a behavior in lowercase words?
- Do you use `require` for checks that guard the next line and `assert` for
  the rest, with the expected value first?
- Does a test that calls `httpmock.Activate()` avoid `t.Parallel()`?
- Do feature files carry the story block, the ring and module tags, and one
  `When` per scenario?
- Do docs pages single-source Go code from `website/snippets/` and appear in
  `website/sidebars.ts`?
- Is the commit subject and PR title a lowercase, imperative Conventional
  Commit, and is CI-only work typed `chore`?

## When the code and the guide disagree

- If your change would break a rule, follow the rule. Don't copy a nearby
  deviation.
- If you find existing code that breaks a rule, don't fix it as a side effect
  of an unrelated task. Report it to the `product-manager` agent as a cleanup
  candidate, as the subagent conventions in `CLAUDE.md` require.
- If you think a rule is wrong or missing, report that to the
  `product-manager` agent as well. Don't change the guide to fit your change.
- If a rule needs a **Tool** tag and has only **Review**, say so in the
  report. The fix is a lint rule, not more reviewer effort.

## Review output

When you review a change for style, report each finding with the file and line,
the rule, and its tag. Group the findings by tag. Don't report a **Tool**
finding that CI already catches, unless the change disables the tool.

## Prose

Prose in code comments, docs, commit messages, and PR text also follows the
`google-tech-writing` skill. Go's rule that a doc comment starts with the
identifier name wins for the first word only.
