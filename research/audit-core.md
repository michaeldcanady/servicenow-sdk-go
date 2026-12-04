# Audit evidence: core refactor issues

This file records evidence for research ticket #1032, part of map #1027. It reports facts only. The grilling ticket #1033 decides verdicts.

Evidence was gathered on 2026-12-04 against `main` at commit `3d1b3fdb8`. Each section covers the four checks from the map: still relevant, well-formed, ADR-consistent, and correctly placed.

## Cross-issue facts

- Issues #1021 through #1026 were created 2026-12-04 between 22:50 and 22:51 UTC. Each has the same two bot comments: the specifier workflow failed once, then failed twice, "so a human must decide what happens next."
- Issues #1021 through #1026 carry `status: new` and `agent: blocked`. None has a blocker edge, a parent, or an assignee. The `blocked_by` and `sub_issues` REST endpoints return nothing for all nine issues.
- No issue in scope has a parent issue. Child tasks #631, #632, and #633 are linked to #568 only through `Part of #568` text.
- ADR 022 (`022-request-builder-guard-helper.md`) does not exist on `main`. The `adrs/` directory jumps from 021 to 023. ADR 022 exists only in open PR #971.

## #568 [Epic]: Shared nil-guard and error-mapping helper

- **Labels:** `module: core`, `status: new`, `status: reviewed`, `priority: low`, `type: epic`. No assignee. Created 2026-07-25.
- **Child tasks:** #631 (draft ADR), #632 (implement helper), and #633 (migrate packages) are all closed on 2026-11-26 with the `stale` label and unchecked exit criteria. Each says `Part of #568`.
- **Open PR:** #971 "feat(core): add ValidateBuilder nil-guard helper (ADR 022)" is open and not a draft. It was created 2026-11-14 and last updated 2026-11-29. It has no review decision. It adds `core/request_builder_guard.go`, ADR 022, `docs/rules/R-BUILD-022.md`, and migrates two `policyapi` builders. Its body says `Closes #632. Part of #568, covers the ADR in #631.` and says remaining packages follow in #633. #632 and #631 are closed, although #971 is unmerged.
- **Code on `main`:**
  - `core.ValidateBuilder` does not exist (`grep ValidateBuilder` finds nothing outside PR #971).
  - The guard `conversion.IsNil(rB) || conversion.IsNil(rB.RequestBuilder)` appears 193 times in non-test code. The ticket text says about 46 files.
  - The issue says about 40 packages skip the adapter nil-guard. `IsNil(rB.GetRequestAdapter())` appears in 55 non-test files.
- **Issue text:** The proposal names `BaseRequestBuilder.Validate()` and `SendWithDefaultErrorMapping`. PR #971 instead adds a free function `ValidateBuilder` and states that adapter checks stay where they are. The proposal cites "ADR-006/ADR-001 territory in `docs/adr/`"; ADRs live in `website/docs/contributing/adrs/`, and there is no `docs/adr/`. The acceptance criteria name the `new-api-module` skill and `api-module-consistency-reviewer` agent; the CLAUDE.md names `design-decisions` and `principal-software-engineer` instead.
- **ADR consistency:** ADR 006 (accepted) requires a shared sentinel for nil-receiver guards. ADR 001 centralizes sentinels. ADR 003 and 007 are not touched by the proposal.
- **Overlap:** #1021 states the same problem (193 guard copies, 81 `DefaultErrorMapping` calls) and proposes a larger pipeline in `core`. #1021 does not mention #568, #971, or #632.

## #585 [Task]: Sentinel for unexpected response type

- **Labels:** `module: all`, `status: reviewed`, `priority: medium`, `type: spike`. Title prefix is `[Task]`; the type label is `spike`. Created 2026-08-01. No assignee, no PR link.
- **Code on `main`:** `errors.ErrWrongResponseType = errors.New("incorrect Response Type")` still exists at `errors/errors.go:30`. Its only references are `errors/errors_test.go` lines 36 and 73. No non-test code uses it.
- **Current assertion tail:** 60 non-test lines match `is not %T`. The issue references `tableapi/table_request_builder.go:107-109` and PR #584; both are as the issue describes.
- **Related:** #1021 cites "39 copies of the `resp is not %T` type-assertion tail" and proposes moving the cast into `core`. #881 (open, `status: reviewed`) applies ADR 001 phrasing and shared sentinels to Go error strings. Neither mentions #585. #578, the originating bug, is closed.
- **ADR consistency:** ADR 001 prefers shared sentinels in `errors/errors.go`. CLAUDE.md says to reuse existing sentinels by identity. The issue itself raises reviving the existing `ErrWrongResponseType`.

## #499 [Feature]: BYO logging via WithLogger option

- **Labels:** `module: core`, `type: feature`, `priority: low`, `status: in progress`. No assignee. Created 2026-07-18.
- **Linked PR:** #690 "feat: wire WithLogger into the default request pipeline" is open and not a draft (branch `feat/withlogger-middleware`, created 2026-08-25, last updated 2026-09-01). Its body says `Fixes #499`. The branch has three commits ahead of its merge base, the latest on 2026-08-25. It carries `type: documentation` and `module: core` labels. The branch is behind `main` (its log lists #681 through #688, which are older `main` commits).
- **Issue text versus code:**
  - The issue proposes `WithLogger(*slog.Logger)` using `log/slog`. On `main`, `WithLogger(logger internal.Logger)` takes an interface from `internal`, and the default is `&internal.NoOpLogger{}`. No non-test Go file imports `log/slog`.
  - `config.logger` is assigned in `servicenow_service_client_option.go:129` and read nowhere else in non-test code.
  - Docs: `website/snippets/config.go` has a `config_logger` snippet. `website/docs/user-guide/configuration.mdx:87` tells readers to prefer a middleware over `WithLogger`.
- **Acceptance criteria:** none is checked. On `main`, the option and no-op default exist and a docs snippet exists. Request, response, retry, and redirect logging does not exist on `main`; PR #690 adds a `LoggingMiddleware` for that.
- **Overlap:** #1022 states the same defect (`WithLogger` has no effect). It does not mention #499 or #690.

## #1021 Deepen the request-builder verb pipeline in core

- **Labels:** `type: refactor`, `module: core`, `status: new`, `agent: blocked`.
- **Evidence recount on `main` (non-test Go, excluding `.claude/`):**

| Ticket claim | Recount |
| --- | --- |
| 193 `IsNil(rB) \|\| IsNil(rB.RequestBuilder)` guards | 193 |
| 81 `core.DefaultErrorMapping()` calls | 81 |
| 81 `NewRequestInformationWithMethodAndUrlTemplateAndPathParameters` calls | 81 |
| 39 `resp is not %T` tails | 60 lines match `is not %T` |
| 66 `*_request_configuration.go` alias files | 66 |

- **ADR constraints named:** 006, 001, 004, 003, 007. All exist and are accepted (statuses read from file headings).
- **Overlap:** #568 and PR #971 cover the guard part. #585 covers the type-assertion failure sentinel. #1026 and #1025 touch other parts of `core`. The ticket names none of these.
- **Placement:** Has no parent and no blockers despite `agent: blocked`. The bot comments report a specifier failure.

## #1022 Apply WithMiddleware and WithLogger, and consolidate the client option chain

- **Labels:** `type: refactor`, `module: core`, `status: new`, `agent: blocked`.
- **Defect claim checked on `main`:**
  - `WithMiddleware` appends to `config.middleware` (`servicenow_service_client_option.go:82`). `getRequestAdapter()` (`servicenow_service_client_config.go:71-98`) reads `requestAdapter`, `authenticationProvider`, `requestAdapterOptions`, `backingStoreFactory`, and the base URL. It does not read `config.middleware` or `config.logger`.
  - `WithHTTPClient` is the only option here that feeds `requestAdapterOptions`.
  - `internal/http` has its own `WithMiddleware` and `middleware` fields in two config types.
- **Local `preparable` interface:** confirmed at `servicenow_service_client_config.go:89-91`. `credentials.Preparable` is used in `credentials/bearer_token_authentication_provider.go:30`.
- **Overlap:** #499 and PR #690 wire `WithLogger`. PR #690 touches the `internal/http` pipeline, so it may conflict with this refactor. The ticket does not mention them.
- **ADR consistency:** ADR 015 is accepted. The ticket's "Keep" constraint cites it for the single-URL rule. Not otherwise assessed.

## #1023 Deepen the token lifecycle in the credentials package

- **Labels:** `type: refactor`, `module: credentials`, `status: new`, `agent: blocked`.
- **Defect claims checked on `main`:**
  - Mutex held across network calls: `Revoke` takes `p.mutex.Lock()` and then calls `p.revokeToken` (`base_access_token_provider.go:88-116`). The `GetAuthorizationToken` path was not traced.
  - `Revoke` returns on a refresh-token revoke error (line 103-105) without clearing `p.token`. The doc comment above `Revoke` says the method is best-effort and still clears the token locally when the provider advertises no revocation endpoint.
  - Two expiry policies: `credentials/helper.go:19` uses `time.Now().Add(ExpiresIn)`. `credentials/external_oidc_client.go:140-150` sets `ExpiresAt` from the presented token through `tokenExpiry`.
  - Refresh-error fallthrough was not verified.
- **Placement:** A "credentials rebuild" cluster ticket (#1028) exists. The GitHub bot linked #1028 as a possible related issue on #1032. The map groups #1023 with the core cluster.
- **ADR consistency:** ADRs 014, 015, and 016 are accepted and exist.

## #1024 Replace per-property model accessors with typed property declarations

- **Labels:** `type: refactor`, `status: new`, `module: case-api`, `agent: blocked`. It has no `module: core` label, unlike the other core tickets.
- **Evidence recount:** `caseapi/case_result.go` has 622 lines and 81 `func` lines (the ticket says 79 methods). Two commented-out key constants exist (`//assignedToKey`, `//assignmentGroupKey`). `store.Default*` appears 1,054 times outside `.claude/` (the ticket says 536 call sites of the store and serialization helpers). `internal/serialization/model_setter.go:52` returns `errors.New("source is nil")` and `errors.New("setter is nil")`.
- **Overlap:** #881 (apply ADR 001 phrasing and sentinels to error strings) covers the inline error in `model_setter.go`. A Table2 and typed-models cluster exists (#1030) and ADR 019 (typed tables) is cited by this ticket.
- **ADR consistency:** ADR 002 and ADR 019 are accepted. The ticket tells the implementer to coordinate with ADR 019 and does not name an issue for it.

## #1025 Remove the second error-mapping path in internal

- **Labels:** `type: refactor`, `module: core`, `status: new`, `agent: blocked`.
- **Evidence on `main`:** `internal.GetErrorRegistryInstance()` has one non-test caller outside `internal/`: `batchapi/shared.go:43`. `credentials/` files match a broad grep for `Mutex` only because of `sync.Mutex` fields. `NewKiotaDeserializer` and `ConcurrentDictionary` have no non-test users outside `internal/`. `internal/serialization/model_setter.go` is a separate `ModelSetter` helper that #1024 also touches.
- **CLAUDE.md:** names `internal.GetErrorRegistryInstance()` as the per-module registry, as the ticket says.
- **ADR consistency:** ADR 001 and ADR 021 exist and are accepted.
- **Overlap:** #1024 lists `internal/serialization/model_setter.go`. This ticket lists `internal/Mutex.go`, `internal/kiota_deserializer.go`, and the `ModelSetter` type.

## #1026 Gather the paging plumbing into one testable module in core

- **Labels:** `type: refactor`, `module: core`, `status: new`, `agent: blocked`.
- **Evidence recount:** `core/page_iterator.go` has 340 lines. `paging.go` has 57, `page_result.go` has 55, and `service_now_collection_response.go` has 138.
- **ADR consistency:** ADR 005 (one generic page iterator, no per-module wrappers) is accepted and cited.
- **Overlap:** none found in open issues.

## Label findings requested by the map

- **#568:** carries both `status: new` and `status: reviewed`. Confirmed.
- **#1021 through #1026:** each carries both `status: new` and `agent: blocked`. Confirmed. None has a blocker edge.
- **#499:** is `status: in progress` with no assignee. Its linked PR #690 is open and last updated 2026-09-01. Confirmed no assignee.
- **#585:** the title uses `[Task]`, the type label is `type: spike`.
