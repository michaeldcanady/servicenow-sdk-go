---
title: Style guide
description: >-
  How code, tests, feature files, docs, and commit messages look and read in
  this repository, and which rules a tool enforces and which a reviewer
  enforces.
---

# Style guide

This guide describes how everything you write in this repository looks and
reads: Go source, tests, Gherkin feature files, documentation, commit
messages, and scripts. Consistent style lets a reviewer spend their time on
your change instead of its formatting.

The [conventions reference](conventions.md) covers structure: module anatomy,
the error taxonomy, and model rules. This guide covers form. Where a rule
already has a home elsewhere, this guide links to it and doesn't repeat it.

## How to read the rules

Each rule carries an enforcement tag:

| Tag | Meaning |
| --- | ------- |
| **Tool** | A tool fails your build if you break the rule. The tool is named. |
| **Review** | No tool checks the rule. A reviewer raises it in your pull request. |

The words *must* and *must not* mark rules that a tool enforces or that a
reviewer blocks a merge on. The word *should* marks a judgment call. Break a
*should* rule when you have a reason, and state the reason in the pull
request.

Run `mise run check` before you push. It runs every pull request check that
works locally.

## Go source

### Formatting and imports

- Format code with `gofmt -s`. Run `mise run go:fmt`. **Tool**
- Put every file's license header first. See [License headers](conventions.md#license-headers).
  **Tool**
- Group imports in two blocks: the standard library, then everything else.
  Don't split third-party and module imports into separate blocks. **Review**
- Import the packages that have a required alias under that alias. For
  example, import `.../v2/errors` as `snerrors`. The full list is the
  `importas` setting in [`.golangci.yml`](https://github.com/michaeldcanady/servicenow-sdk-go/blob/main/.golangci.yml).
  **Tool**
- Scope a `//nolint` directive to one linter, and add a comment that says why.
  A bare `//nolint` must not appear. **Review**

### Naming

- Name packages in lowercase with no underscores or hyphens. API packages end
  in `api` (`tableapi`, `policyapi`). See [ADR 008](adrs/008-package-symbol-url-naming-independence.md)
  for how package, symbol, and URL names stay independent. **Review**
- Name files in lowercase `snake_case.go`. Follow the per-verb file split in
  [Module anatomy](conventions.md#module-anatomy), for example
  `table_request_builder_get_query_parameters.go`. **Review**
- Name request builders and request information types as
  [ADR 009](adrs/009-requestbuilder-requestinformation-naming.md) describes.
  **Review**
- Name constructors `New<X>`, `NewDefault<X>`, and `New<X>Internal`. See the
  [constructor triad](conventions.md#module-anatomy). **Review**
- Name an interface for what it does, in the form of an agent noun or a
  capability: `Revoker`, `Introspector`, `PasswordExchanger`. Don't prefix it
  with `I`. **Review**
- Name acronyms in one case: `URL`, `ID`, `JWT`, `HTTPClient`. **Review**
- Name a receiver with a short, stable abbreviation of its role, and use the
  same name on every method of the type. Models use `m`. Request builders use
  `rB`. Don't use `this` or `self`. **Review**
- Don't repeat the package name in an exported identifier. Write
  `tableapi.NewDefaultTableRequestBuilder`, not
  `tableapi.TableAPINewDefaultRequestBuilder`. **Review**

### Doc comments

- Document every exported identifier. **Review**
- Start a doc comment with the identifier's name. Go tooling and `go doc`
  expect this, so the rule overrides the prose rules below for the first word
  only. **Review**
- Write complete sentences that end in a period. **Review**
- Write the rest of the comment to the [prose rules](#prose) in this guide:
  active voice, present tense, and no Latin abbreviations. **Review**
- Describe what the identifier does and when it returns an error. Don't
  restate its signature. **Review**
- Mark a deprecation with the `{unreleased}` placeholder:
  `// Deprecated: deprecated since v{unreleased}. Use X instead.` The
  `stamp-deprecations` workflow replaces the placeholder with the release
  version. **Review**
- Explain *why* in an inline comment, not *what*. Delete a comment that
  repeats the code. **Review**

### Errors

- Return the shared sentinels, and reuse them by identity. See
  [The error taxonomy](conventions.md#the-error-taxonomy). **Review**
- Write error strings in lowercase, with no trailing punctuation and no em
  dashes. **Tool** (`staticcheck`)
- Wrap an underlying error with `%w`, and phrase the message as
  `failed to <verb> <object>: %w`. **Review**
- Compare errors with `errors.Is` and `errors.As`, never with `==` or a type
  assertion. **Tool** (`errorlint`)
- Test for nil with `conversion.IsNil` when the value is an interface. See
  [The nil-guard prologue](conventions.md#the-nil-guard-prologue). **Review**

### Structure and size

- Keep each function short enough to read without scrolling. A function that
  trips `gocognit` or `gocyclo` needs splitting, not a `nolint`. **Tool**
- Compose the helpers in `internal/` before you write your own. See
  [Compose `internal/`](conventions.md#compose-internal-dont-reinvent).
  **Review**
- Return early. Handle the error or nil case first and keep the success path
  at the left margin. **Review**

## Tests

The [testing guide](testing.md) explains the three test rings and when to use
each. This section covers how a test reads.

- Name a test function `Test<Type>_<Method>` or `Test<Function>`. **Review**
- Write table-driven tests. Name the field `name` and put it first in the
  struct. **Review**
- Name each subtest as a lowercase phrase that states the behavior, so a
  failure explains itself without opening the file. Write
  `"returns ErrNilRequestAdapter when the adapter is nil"`, not
  `"NilAdapter"` or `"happy path"`. **Review**
- Use `require` for any check where a failure makes the next line panic or
  meaningless, such as an `err` check before you dereference a result. Use
  `assert` for the remaining comparisons. **Tool** (`testifylint`)
- Put the expected value first: `assert.Equal(t, expected, actual)`. **Tool**
  (`testifylint`)
- Don't call `t.Parallel()` in a test that calls `httpmock.Activate()`.
  `httpmock` replaces the global HTTP transport, so parallel tests race. You
  can use `t.Parallel()` in tests of pure functions. **Review**
- Use realistic ServiceNow data, such as `INC0010001` and 32-character
  `sys_id` values, not `"foo"` and `"bar"`. **Review**
- Assert the request, not only the response. Check the method, path, query,
  headers, and body. **Review**
- Include a row for each nil-guard sentinel, one mapped API error, and the
  success path. **Review**
- Put a test in the same package as the code it covers, in a file named
  `<file>_test.go`. **Review**

## Gherkin feature files

Feature files live in `tests/integration/v2/features/<module>/`.

- Open each feature with the user-story block: `As a …`, `I want …`,
  `So that …`. **Review**
- Tag the feature with its ring and module, for example
  `@integration @mock @cmdb`. Tag each scenario with its outcome (`@happy` or
  `@error`) and, where it applies, `@offline` or `@e2e`. **Review**
- Put shared setup in a `Background` section, not in each scenario. **Review**
- Group scenarios under comment dividers such as `# ── Happy Path ──`. **Review**
- Write steps in the present tense from the developer's point of view:
  `Then the response should not be an error`. **Review**
- Put data in quoted arguments and numbers in the step text, so one step
  definition serves many scenarios. **Review**
- Keep each scenario to one `When`. Use `And` for extra `Given` and `Then`
  steps. **Review**

## Documentation and prose {#prose}

Everything you write in this repository follows the [Google developer
documentation style guide](https://developers.google.com/style). That covers
docs pages, code comments, commit messages, pull request descriptions, issues,
and Architecture Decision Records (ADRs). Agents and contributors run the
`google-tech-writing` skill (`.agents/skills/google-tech-writing`) before they
draft prose.

In short:

- Write in the active voice, second person ("you"), and present tense.
- Put the condition before the instruction: "If you add a module, copy
  `policyapi/`."
- Keep sentences short.
- Use American spelling and the serial comma.
- Write headings in sentence case.
- Write descriptive link text. Don't write "click here".
- Don't use "please note", "at this time", "simply", "easy", "let's", or
  exclamation points.
- Don't use Latin abbreviations. Write "for example", "that is", and "and so
  on".
- Don't give software feelings or intent. The SDK doesn't "want" or "know".

**Tool:** Vale checks Markdown and MDX with the Google, `write-good`, and
`proselint` styles. Run `mise run docs:lint:changed` on your changes. The rest
of these rules are **Review**.

### Docs site pages

- Put pages in `website/docs/`, and add each new page to
  `website/sidebars.ts`. **Review**
- Start every page with front matter that has a `title` and a `description`.
  **Review**
- Don't paste Go code into a page. Single-source it from
  `website/snippets/*.go` with the `GoSnippet` or `GoExample` component.
  **Tool** (`scripts/check-snippet-regions.sh`)
- Wrap each snippet in matching `// [START name]` and `// [END name]` markers.
  Prefix the name with the guide it belongs to, for example
  `ag_download`. **Tool**
- Begin each snippet file with the license header and the
  `//go:build snippets` constraint. **Review**
- Update the docs site in the same pull request as a change to the exported
  API, or state in the description why you didn't. **Review**
- Name a package readme `Readme.md`. **Review**

### ADRs

- Add an ADR only for a decision that is hard to reverse, surprising without
  context, and the result of a real trade-off. **Review**
- Number the ADR in sequence. Add it to `adrs/index.md` and to
  `website/sidebars.ts`. **Review**

## Commits, branches, and pull requests

- Write the commit subject and the pull request title as a
  [Conventional Commit](https://www.conventionalcommits.org/):
  `type(scope): subject`. Use the imperative mood, lowercase, and no trailing
  period. **Tool** (title lint in CI)
- Use the type that matches the effect on the published SDK: `feat`, `fix`,
  `refactor`, `perf`, `docs`, `test`, or `chore`. Work on CI, scripts, and
  tooling is always `chore`. **Review**
- Use the module or package as the scope, for example `feat(credentials)`.
  **Review**
- Mark a breaking change with a `BREAKING CHANGE:` footer. **Review**
- Don't edit `VERSION` or `CHANGELOG.md`. `release-please` generates both.
  **Review**
- Name a branch `type/kebab-description`, for example
  `docs/style-guide`. **Review**
- In the pull request description, say what changed and why, and link the
  issue with `Closes #N`. **Review**

## Shell scripts and YAML

- Start each shell script with a shebang and the license header. **Tool**
  (`scripts/add-license.sh --check-only`)
- Run `shellcheck` on every script. **Tool** (`mise run ci:lint`)
- Run `zizmor` and `actionlint` on every workflow. **Tool** (`mise run ci:lint`)
- Explain the *why* of a non-obvious step in a comment next to it. **Review**

## Related pages

- [Conventions reference](conventions.md): structure, the error taxonomy, and
  model rules.
- [Testing guide](testing.md): the three test rings and their idioms.
- [Architecture decision records](adrs/index.md): the reasons behind the
  rules.
