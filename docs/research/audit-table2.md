# Audit evidence: Table2 and typed-model issues

This note gathers evidence for ticket #1030, part of the audit map #1027. It covers issues #881 through #887. It reports facts only and gives no verdicts. The grilling ticket #1031 decides the verdicts.

Evidence date: 2026-12-04. Code state: `main` at `3d1b3fdb8`.

## How to read this note

Each issue section reports facts under the four checks from the map: still relevant, well-formed, ADR-consistent, and correctly placed. "Sources" name the file, issue, or command that backs the fact.

## Facts that apply to several issues

- Issues #882 through #887 were created 2026-10-18, within about 40 minutes of PR #888 (merged 2026-10-18T05:35:28Z, "docs(adrs): add domain-first surface design records + agent rules"). That PR added ADRs 017 through 020 and the rule files under `docs/rules/`. Source: `gh api` on issues and PR #888.
- No Go code for these stories exists on `main`. Searches for `Table2`, `ForRecord`, `ByName`, and a top-level `tables/`, `store/`, or `serialization/` directory find only docs and rule files. The only `Table` entry is `NowRequestBuilder.Table(tableName string)` in `now_request_builder.go`. Source: `grep -rn` over `*.go`, `ls`.
- `NowRequestBuilder.Table(tableName string)` has the doc comment "Table returns a [tableapi.TableRequestBuilder] for the specified table name." It has no `// Deprecated:` paragraph. Source: `now_request_builder.go:51-52`.
- ADRs 017, 018, 019, 020, and 021 have status "Proposed. Accepted on merge; this record and its rule file ship together with the design-session work." The index (`adrs/index.md`) lists 018, 019, and 020 as "Proposed". Rule files `R-SURF-018`, `R-TBL-019`, `R-TBL-022`, `R-TBL-023`, `R-TBL-024`, and `R-ATT-020` have `status: proposed`. Source: `website/docs/contributing/adrs/`, `docs/rules/`.
- The ADR directory has no ADR 022. Source: `ls website/docs/contributing/adrs/`.
- All stories carry the milestone `v2.2.0` (20 open issues in that milestone). Source: `gh api repos/.../milestones`.
- The stories #882 through #887 carry the labels `status: new` and `ready-for-agent`. `docs/agents/triage-labels.md` maps the role `ready-for-agent` to the label `status: reviewed` and `needs-triage` to `status: new`. The repository also has a label named `ready-for-agent` ("Scoped, acceptance-criteriad ticket ready for an agent to pick up."). Source: `gh label list`, `docs/agents/triage-labels.md`.
- The REST dependency API (`/issues/N/dependencies/blocked_by` and `/blocking`) returns an empty list for all seven issues. None has a parent issue or sub-issues. The "Blocked by" relationships in #885, #886, and #887 exist only as text in the issue bodies. Source: `gh api` on each issue.
- On 2026-11-01 the `github-actions[bot]` posted a "no activity for 14 days" comment on all seven issues. The comment says the issue closes in 7 days if no one responds. All seven are still open on 2026-12-04. All seven were updated on 2026-11-05 (the date of the #881 re-scope comment). Source: issue comments, `updated_at`.
- Rule files `R-SURF-018`, `R-TBL-019`, `R-ATT-020`, and `R-TBL-024` contain `TODO(owner)` comments about open design points (see per-issue sections). Source: `docs/rules/`.
- `CLAUDE.md` says "The repo keeps no top-level `docs/` directory." `docs/rules/`, `docs/agents/`, and `docs/research/` (this note) exist on `main` or this branch. Source: `CLAUDE.md`, `ls docs`.

## #881 Apply ADR 001 phrasing and shared sentinels to Go error strings

Labels: `type: refactor`, `status: reviewed`. Milestone v2.2.0. No assignee, parent, or sub-issues. Comments: bot inactivity notice (2026-11-01), maintainer re-scope (2026-11-05).

### Still relevant

- Fresh scan on `main` (`3d1b3fdb8`) of non-test Go code, excluding `tests/` and `.claude/`:
  - Contractions in `errors.New` or `fmt.Errorf`: 3. They are `batchapi/rest_request.go:130` ("method can't be nil"), `batchapi/rest_request.go:315` ("path doesn't begin with ..."), and `tableapi/element_value.go:145` ("target type can't be %s"). This matches the issue's count.
  - Total `errors.New` and `fmt.Errorf` calls: 234 (the issue reports 231 on 2026-11-05).
  - Calls whose string contains `is nil` or `nil or empty`: 27 by a simple regex (the issue reports 30; the regex differs).
- `errors/errors.go` still defines these sentinels with `is nil` or `is empty` wording: `ErrNilRequestBuilder`, `ErrNilConfig`, `ErrNilBody`, `ErrNilInput`, `ErrNilRequestConfiguration`, `ErrNilQueryParameters`, `ErrNilFactory`, `ErrNilStore`, `ErrNilPathParameters`, `ErrEmptyPathParameters`, `ErrNilMutator`, `ErrNilModel`, `ErrEmptyMiddleware`, `ErrEmptyKey`, `ErrNilWriter`. Other sentinels there already use `cannot be nil`.
- `errors/errors.go:51` builds `parameter + " cannot be nil"` through a helper.
- No merged PR since 2026-11-05 touches these strings. The recent merged commits on `main` are CI changes (`chore(ci)`). Source: `git log`.
- The comment says the scope excludes `credentials/` until the credentials stack (#834 to #842) lands. #834 is open (`status: in progress`) and #842 is open (`status: reviewed`).

### Well-formed

- Labels `type: refactor` and `status: reviewed` are present. No `module:*` label is present. The scope spans every package.
- The body has context, scope, acceptance criteria with a runnable `grep` check, dependencies, and quality notes.
- The body refers to roadmap units "P0-12" and "P3-19" through "P3-23", "P3-39", and "P3-18". A search of the repository for `P3-19` and `P0-12` finds no file that defines these units. Source: `grep -rl`.
- The `grep` acceptance command returns the three contraction lines above, so the first acceptance criterion is currently unmet.
- The body lists five ordered PR groups but the issue has no sub-issues. The count of ad-hoc nil or required errors ("about 35") is approximate.
- The 2026-11-05 comment says the re-scope covers "every Go error string".

### ADR-consistent

- ADR 001 (status: Accepted, "implemented in the v2 rework") requires `"[parameter] cannot be nil"`, `"[parameter] is required"`, no contractions, and shared sentinels in an `errors` package.
- `R-ERR-001` (status: accepted) requires every sentinel to be declared once in `errors`, and bars package-level `errors.New` sentinels elsewhere. Its Verify command currently finds package-level sentinels outside `errors/`: `internal/ast/errors.go` (`ErrNilNode`, `ErrNilChild`, `ErrUnknownOperator`), `activitysubscriptionsapi/errors.go` (three), `query/errors.go` (`ErrNoConditions`, `ErrNilCondition`), and `core/page_iterator.go` (`ErrNoMoreItems`). Source: grep with the `R-ERR-001` pattern.
- `R-ERR-001` says "Message phrasing conventions moved to CONTRIBUTING (see LEDGER.md)". `CONTRIBUTING.md` has no match for "cannot be nil" or "contraction", and no `LEDGER.md` exists under `docs/`.
- ADR 021 (Proposed) covers best-effort error categorization. #1025 states that "ADR 001 and ADR 021 govern error handling".
- ADR 006 (Accepted) covers nil-receiver sentinel errors.
- `CLAUDE.md` says to reuse shared sentinels by identity so `errors.Is` works.

### Correctly placed

- The issue names #585 (sentinel for unexpected response type, open, `type: spike`) as a dependency for unit P3-20 and carves it out of scope.
- #568 (open epic, "Shared nil-guard + error-mapping helper") covers related nil-guard work. It carries both `status: new` and `status: reviewed`.
- #1025 ("Remove the second error-mapping path in internal", open) lists ADR 001 as a constraint and names `core/service_now_error.go` and `batchapi/shared.go`. Its file list does not overlap the contraction files above.
- #834 ("Move credential error sentinels to the shared errors package", open, `in progress`) overlaps the `credentials/` carve-out.
- The issue has no label for `module: all` or `module: core`.

## #882 Add Table2() collection builder with raw ByName escape hatch

Labels: `module: table-api`, `type: feature`, `status: new`, `ready-for-agent`. Comments: bot inactivity notice only.

### Still relevant

- `Table2()` and `ByName` do not exist in Go code on `main`. The legacy `Table(tableName string)` exists and has no deprecation paragraph.
- No merged PR or closed issue implements it. Searches for "Table2" in issues return only #882, #885, #886, #887, and the audit tickets.
- `website/docs/user-guide/migrate-v1-to-v2.mdx:37` maps v1 `.Table(name)` / `.TableV2(name)` / `.Table2(name)` to v2 `.Table(name)`.

### Well-formed

- The body has a demo, six acceptance criteria, and "Blocked by: None".
- The acceptance criteria require godoc on both entries, but do not require the `// Deprecated:` paragraph that `R-SURF-018` requires on `Table(name string)`.
- `R-SURF-018` Verify (`grep` for `Table2(` and a `Deprecated:` paragraph within six lines above `Table(name string)`) currently fails, because neither exists.
- The body states the ADR number as "ADR-018" and "ADR-006".
- The `R-SURF-018` file has a `TODO(owner)` asking whether the Kiota convention `ByTableName` should replace `ByName` (`R-BUILD-003` makes msgraph-sdk-go the tie-breaker). `R-BUILD-003` exists in `docs/rules/`.

### ADR-consistent

- ADR 018 (Proposed) decides `Table2()` as a collection builder, `.ByName(name)` for `/now/table/{name}`, a rename to `Table()` at the next major, and that the legacy `Table(name string) *TableRecord` keeps working for all of v2. The story matches these points.
- ADR 018 also says typed tables chain literally off the collection builder. The story defers that to #885.
- ADR 006 (Accepted) covers nil-receiver sentinels. The story cites it.
- ADR 008 (naming axes) is the basis for the `Table2` name. ADR 009 and `R-NAME-008` also exist. The story does not cite them.
- `R-SURF-018` has a `SHOULD NOT` on number-suffixed builder names outside this transition.

### Correctly placed

- It blocks #885, #886 (through #885), and #887 by body text. It has no blocker.
- #883 and #884 are independent of it by their own text.
- The migration table row at `migrate-v1-to-v2.mdx:37` includes the v1 `.Table2(name)` form, which #887 addresses.

## #883 Export public backing-store foundation for user-defined models

Labels: `module: core`, `type: feature`, `status: new`, `ready-for-agent`. Comments: bot inactivity notice only.

### Still relevant

- The store and serialization helpers remain under `internal/store` and `internal/serialization`. No top-level `store/` or `serialization/` directory exists on `main`. `core.BaseModel` is public.
- No merged PR or closed issue exports them. #564 (closed, "pre-GA public API surface audit") and #488 (closed, setters unexported in `appointmentbookingapi`) are the nearest closed issues that mention public surface.
- #1024 (open, "Replace per-property model accessors with typed property declarations", `agent: blocked`, `status: new`) concerns model accessor generation.

### Well-formed

- The body has a demo, five acceptance criteria, and "Blocked by: None".
- It cites ADR-019 and ADR-002, and the rule `R-TBL-019` for the parity check. The rule that covers the export is `R-TBL-024` ("The store and serialization foundation is exported"). `R-TBL-019` names `R-TBL-024` as its foundation rule.
- `R-TBL-024` Verify requires top-level `store/` and `serialization/` directories and no `internal/store` or `internal/serialization`. The story's last criterion allows a wrapping base type instead, and tells the implementer to update "that rule's Verify". `R-TBL-024` has a comment that paths follow the original ADR 019 and may change.
- `R-TBL-019` Verify requires an `ExampleUserDefinedTable` test, which belongs to #886.
- Label `module: core` is set. The change also touches `internal/`.

### ADR-consistent

- ADR 019 (Proposed) says "The `internal/store` and `internal/serialization` helpers are exported—or a convenience base type wraps them". The story allows both.
- ADR 019's consequences say exporting these helpers "widens the public surface and must be done deliberately".
- ADR 002 (Accepted, PR #474) covers backing-store models.
- `CLAUDE.md` describes `internal/` as "implementation helpers, never imported by consumers".
- ADR 007 (Accepted, no speculative builder chains) is not cited.

### Correctly placed

- It is a prerequisite of #886 by body text. #886 lists it as a blocker.
- #885 (built-in typed tables) does not list #883 as a blocker, although ADR 019 says built-ins and user tables share one foundation.
- #1024 and #1026 (open, `agent: blocked`) may affect model accessors. #1026 was not read for this note.

## #884 Record-scoped attachment helper ForRecord

Labels: `module: attachment-api`, `type: feature`, `status: new`, `ready-for-agent`. Comments: bot inactivity notice only.

### Still relevant

- `ForRecord` does not exist. `attachmentapi/` has request builders for `/now/attachment`, item, file, and upload, with no record filter helper. Source: `grep -rn ForRecord --include=*.go`.
- No merged PR or closed issue implements it.

### Well-formed

- The body has a demo, five acceptance criteria, and "Blocked by: None".
- `R-ATT-020` has a `TODO(owner)`: "define `parent` in `ForRecord(parent, tableName, sysID)`". The story does not define `parent` either.
- `R-ATT-020` Verify checks that `attachmentapi/` does not import `tableapi` and that `func ForRecord(` exists. The `parent` type, the return type, and the query-parameter mechanism are not specified in the story.
- The `attachmentapi` package has an existing upload builder that uses a `table_name` parameter. The story does not mention it.

### ADR-consistent

- ADR 020 (Proposed) decides an explicit-args helper, an explicit table name, no import of `tableapi`, a flat query, and attachments-only until a second consumer exists. The story matches each point.
- ADR 007 (Accepted) is cited and matches the "no generalized seam" criterion.
- ADR 008 (naming axes) and ADR 017 (hybrid surface) are referenced by ADR 020.
- The story does not cite the nil-guard ADR 006 in its criteria text, but it requires "nil-guard sentinels".

### Correctly placed

- It has no blockers. It blocks #887 by body text.
- It does not depend on #882, #883, or #885.
- It has no overlap with other open issues found by search ("ForRecord" returns only #884 and the audit tickets).

## #885 Built-in typed tables for Incident and Case with typed query

Labels: `module: table-api`, `type: feature`, `status: new`, `ready-for-agent`. Comments: bot related-issue notice (#882), bot inactivity notice.

### Still relevant

- No `Incident()` or `Case()` typed table exists on `Table2()` (which does not exist). `caseapi/` exists as a scoped API package. The fluent `query` package exists.
- No merged PR or closed issue implements it.

### Well-formed

- The body has a demo and six acceptance criteria. It lists "Blocked by: #882".
- The story covers two tables, typed query, typed references, and the "no domain actions" rule. Source: body.
- It cites `R-TBL-019`. The rules that cover field descriptors and references are `R-TBL-022` and `R-TBL-023`. Both rules have `TODO(owner)` comments to replace a type name in Verify, and their Verify commands search for generic types that do not exist yet.
- The `R-TBL-022` Verify command looks for `type [A-Za-z]*Field(Descriptor)?\[`. No such type exists on `main`.
- The acceptance criteria do not name an `IncidentPriority` type or its values beyond the example.
- The story contains no per-table field list for Incident or Case.

### ADR-consistent

- ADR 019 (Proposed) matches each requirement: built-ins chain literally off the collection builder, field descriptors drive typed query, the fluent builder coexists, references carry sys_id, display value, and link without navigation, and tables have no domain actions.
- ADR 019 places domain actions in scoped packages. `caseapi/` is an existing scoped package for case work.
- ADR 019's rule for future work says any built-in capability must be reachable by a user table.

### Correctly placed

- It lists only #882 as a blocker. ADR 019 says built-in and user tables share one exported foundation (#883).
- It blocks #886 and #887 by body text.
- #1024 (typed property declarations) touches `module: case-api` models and may overlap the typed-field design. Its body was not compared line by line.

## #886 User-defined typed tables via wrapper variable with parity

Labels: `module: table-api`, `type: feature`, `status: new`, `ready-for-agent`. Comments: bot related-issue notice (#883, #832), bot inactivity notice.

### Still relevant

- No `mycool.New(...)` example or `ExampleUserDefinedTable` exists. `R-TBL-019` Verify requires that example.
- No merged PR or closed issue implements it.

### Well-formed

- The body has a demo and five acceptance criteria. It lists three blockers: #882, #883, #885.
- The bot related-issue comment lists #832 ("Spec: Authenticate with external OIDC ..."), which is unrelated to this topic.
- "Parity test against built-in behavior" is defined by dirty tracking and absent-versus-zero only.

### ADR-consistent

- ADR 019 (Proposed) matches: wrapper variable `tables := mycool.New(client.Now().Table2())`, full parity, typed query through descriptors, and a docs note on Go static typing.
- `R-TBL-019` has a `TODO(owner)` that asks to clarify "consumers cannot modify built-in tables".

### Correctly placed

- It depends on #882, #883, and #885 by body text. It blocks #887.
- It is the last implementation story in the chain #882, #883, #885, #886.

## #887 Document new surface: glossary terms, conventions, migration note

Labels: `type: documentation`, `status: new`, `module: all`, `ready-for-agent`. Comments: bot inactivity notice only.

### Still relevant

- `GLOSSARY.md` (40 lines) has sections for OIDC terms and the software factory. It does not define "escape hatch", "typed table", "field descriptor", "wrapper type", or "record-scoped helper". Source: `grep -i` on `GLOSSARY.md`.
- `migrate-v1-to-v2.mdx:37` lists v1 `.Table2(name)` mapped to v2 `.Table(name)`. It does not mention v2's zero-argument `Table2()`.
- No docs page under `website/docs` outside the ADRs mentions "Table2" or "typed table". Source: `grep -rl`.
- The ADRs 018 through 020 already define "escape hatch", "wrapper variable", and "field descriptor" in prose.

### Well-formed

- The body has a demo and four acceptance criteria. It lists four blockers: #882, #884, #885, #886.
- It points to "the project's domain-modeling vocabulary conventions" without a file path. `GLOSSARY.md` uses a `**Term**:` definition plus an `_Avoid_:` line.
- "Contributor conventions" has no target file. Contributor guides live under `website/docs/contributing/` and `CONTRIBUTING.md`.
- The migration criterion states "the rename plan" for `Table2()` to `Table()`, which ADR 018 defines.
- The labels include `module: all` and `type: documentation`.

### ADR-consistent

- ADR 018 says docs "must be explicit about which to use" during v2. ADR 019 says the wrapper-variable pattern needs "a short explanation of Go static typing in the docs". ADR 020 says docs "must explain why" the API is flat. #887 covers the first item and part of the second; the Go static typing explanation is in #886's criteria. The ADR 020 explanation is not in any story's criteria.
- `CLAUDE.md` requires new ADRs to be added to the index and `website/sidebars.ts`, and requires Google-style prose with Vale.

### Correctly placed

- All four blockers are open stories. No documentation work is possible until they merge, by the issue's own text.
- The migration clarification about v1 `.Table2(name)` has no dependency on code, because the v1 form is already documented in the table.

## Cross-issue relationship summary

Blockers as written in issue bodies:

| Issue | Blocked by |
| --- | --- |
| #882 | none |
| #883 | none |
| #884 | none |
| #885 | #882 |
| #886 | #882, #883, #885 |
| #887 | #882, #884, #885, #886 |

None of these edges exist in the REST dependency API. Related open issues outside this cluster: #568, #585, #834, #842, #1024, #1025, #1026.

## Sources

- Issue and comment data: `gh api repos/michaeldcanady/servicenow-sdk-go/issues/{881..887}` and `/comments`.
- Map: #1027 and ticket #1030.
- ADRs: `website/docs/contributing/adrs/001`, `002`, `006`, `007`, `017` through `021`, and `index.md`.
- Rules: `docs/rules/R-SURF-018.md`, `R-TBL-019.md`, `R-TBL-022.md`, `R-TBL-023.md`, `R-TBL-024.md`, `R-ATT-020.md`, `R-ERR-001.md`.
- Code: `now_request_builder.go`, `errors/errors.go`, `attachmentapi/`, `tableapi/`, `internal/ast/errors.go`, `query/errors.go`, `core/page_iterator.go`, `activitysubscriptionsapi/errors.go`.
- Docs: `GLOSSARY.md`, `CONTRIBUTING.md`, `website/docs/user-guide/migrate-v1-to-v2.mdx`, `docs/agents/triage-labels.md`, `CLAUDE.md`.
- PR #888 (merged 2026-10-18), issues #564, #488, #585, #568, #834, #842, #957, #1024, #1025.
