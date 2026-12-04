# CLAUDE.md

This file provides guidance to AI coding assistants (Claude Code and opencode) when working with code in this repository.

## What this is

A Go SDK (`github.com/michaeldcanady/servicenow-sdk-go/v2`) that exposes ServiceNow's REST APIs as a
fluent, typed client. It is built directly on Microsoft's Kiota abstractions
(`kiota-abstractions-go`, `kiota-http-go`, `kiota-serialization-*-go`) rather than a generated
Kiota client — the request-builder/parsable/backing-store pattern is hand-written to match Kiota's
conventions so the SDK "feels" like other Kiota-generated SDKs (e.g. msgraph-sdk-go).

## Write and speak to the Google technical writing standard

Everything you write or say in this repo — replies to the user, commit messages, PR descriptions,
issues, code comments, docs, specs, ADRs, and skill files — conforms to the **Google developer
documentation style guide** (`developers.google.com/style`). Run the
`google-tech-writing` skill (`.agents/skills/google-tech-writing`) before drafting or editing
any prose, and self-review against it before sending. The short version: active voice, second
person ("you"), present tense, conditions before actions, short sentences, standard American
spelling and punctuation, sentence-case headings, serial commas, descriptive link text; no
jargon, buzzwords, placeholder phrases (such as "please note" and "at this time"), exclamation
points, "let's", "simply"/"easy", anthropomorphism, or Latin abbreviations (write "for example",
"that is", "and so on" instead of "e.g.", "i.e.", "etc."). **Every agent and every skill in
`.opencode/` must be written to this standard and must stay that way when edited.** The skill files
themselves are the reference: read one if you need a worked example.

## Follow the style guide

The repo's style rules for Go code, tests, Gherkin features, docs, and commits are in
`website/docs/contributing/style-guide.md`. Run the `style-guide` skill (`.agents/skills/style-guide`) before you write or review code, tests,
feature files, docs, scripts, or commit text. Each rule carries a **Tool** or **Review** tag that
says whether CI or a reviewer enforces it. Report deviations you find to the `product-manager`
agent; don't fix them as a side effect.

## Consult the ADRs before you act

The repo's load-bearing design trade-offs are recorded as Architecture Decision Records (ADRs) in
`website/docs/contributing/adrs/` (index: `index.md`; plain-language overview: `design-decisions.md`).
They cover the request-builder/model architecture, error handling, pagination, nil-guard behavior,
naming, module path, and the branch/release flow. **Before proposing or changing anything in that
scope — and before answering "why does this repo do X" — read the covering ADR first**, and run the
`design-decisions` skill (`.agents/skills/design-decisions`) to get the rules applied to your
situation. These trade-offs (hand-writing on Kiota over generating from OpenAPI — ADR 003; backing
stores over plain fields — ADR 002; shared error sentinels — ADR 001; generic `core.PageIterator`
over per-module wrappers — ADR 005; trunk-first lazily-cut `release/vX.Y` branches — ADR 011) were
chosen over real alternatives; a change that contradicts one without saying so is the most common
way good work goes wrong in this repo. If you hit a genuinely new trade-off (a rejected alternative
plus a reason), flag it as an ADR candidate to the `product-manager` agent rather than silently
codifying it — routine bug fixes and formatting don't need ADR backing.

## Commands

Tasks are defined in `mise.toml` and `.mise/tasks/`; `mise install` installs the tools at the versions CI uses, and `mise tasks` lists every task.

```bash
mise run check                      # every PR check that runs locally; run before you push
mise run check:all                  # check + full-site Vale + docs build (the post-merge checks)
mise run go:build                   # go build ./...
mise run go:test                    # unit tests only (integration/e2e are build-tag gated, see below)
go test ./tableapi/... -run TestXxx -v   # single package / single test
mise run go:lint                    # golangci-lint run ./... (config: .golangci.yml)
mise run go:fmt                     # gofmt -s -w .
mise run go:test:oldstable          # unit tests on CI's oldstable Go release
mise run go:test:coverage           # unit tests + HTML coverage report (coverage.html)
mise run go:test:report             # unit tests + Markdown test report
mise run go:deps:check              # go mod verify + go mod tidy -diff in both modules
mise run go:vuln                    # govulncheck in both modules
mise run ci:lint                    # zizmor, actionlint, shellcheck
```

Integration and e2e tests are excluded from a plain `go test ./...` by build tags. Both live in the separate `tests/integration/v2` module:
```bash
mise run go:test:integration   # godog/BDD, uses httpmock — no live instance needed
mise run go:test:e2e           # hits a real ServiceNow instance via .env credentials (sets SN_OFFLINE=false)
```

Docs (Docusaurus, in `website/`) are built via `mise run docs:build` / served via `mise run docs:serve` (Node 20+; `mise run docs:setup` first). `mise run docs:lint` runs Vale on the whole site; `mise run docs:lint:changed` runs it on the Markdown files you changed. Site pages live in `website/docs/`; Go code samples are single-sourced from `website/snippets/*.go` via the `GoSnippet`/`GoExample` MDX components (`// [START x]` / `// [END x]` region markers). All engineering docs live on the docs site: contributor guides under `website/docs/contributing/`, ADRs at `website/docs/contributing/adrs/` (new ones must be added to `adrs/index.md` and `website/sidebars.ts`), module design blueprints at `website/docs/contributing/blueprints/`, and the release-branch-protection runbook at `website/docs/contributing/release-branch-protection.md`. The repo keeps no top-level `docs/` directory.

## Architecture

### Client entry point and fluent chaining

`NewServiceNowServiceClient(opts...)` (`servicenow_service_client.go`) builds a
`ServiceNowServiceClient` wrapping a `core.RequestBuilder` rooted at the instance base URL.
Every API surface hangs off it via chained builder methods, e.g.:

```go
client.Now().Table("incident").ByID(sysID).Get(ctx, nil)
client.Now().Attachment().File().Post(ctx, media, nil)
client.CustomerService()...
client.Cdm()...
client.AppointmentBooking()...
```

Each `<Name>()` method on a builder clones the parent's path parameters (`maps.Clone`), adds/overrides
one entry, and constructs the child builder with the same `RequestAdapter`. This is how the URL
template's path parameters accumulate as you chain deeper (see `now_request_builder.go` for the
`Now()` namespace's own set of children).

### `core/` — shared request/response machinery

- `core.RequestBuilder` / `core.BaseRequestBuilder` — the base every `*api` request builder embeds.
- `core.BaseModel` — the base every model embeds; models are **backing-store-backed**, not plain
  structs — properties are read/written through `internal/store` accessor/mutator funcs against a
  `kiotaStore.BackingStore`, not struct fields (this changed from plain fields to store-backed
  accessors during the v2 rework — see PR #474 / commit `95ee5a9`).
- `core.ServiceNowItemResponse[T]` / `core.ServiceNowCollectionResponse[T]` — generic response
  envelopes; `T` is constrained only by `serialization.Parsable`, deliberately looser than
  `internal/model.ServiceNowItem` (`store.BackedModel` + `serialization.Parsable` +
  `GetSysID()`) used elsewhere (e.g. `tableapi`). Many real result payloads (e.g.
  `StatsResultModel`, `ConfigurationResult`, `ActivitySubscriptionModel`) aren't table records
  and have no `sys_id`, so tightening this to `model.ServiceNowItem` is not viable.
- `core.DefaultErrorMapping()` + `internal.GetErrorRegistryInstance()` — every request builder's
  `Send`/`SendPrimitive` call passes `core.DefaultErrorMapping()`, which maps HTTP status codes
  (`"400"`, `"401"`, `"404"`, `"5XX"`, `"XXX"`, ...) to `core.ServiceNowError` discriminator
  factories. New API-error handling should go through this, never a bespoke error struct.
  `internal.GetErrorRegistryInstance()` is a singleton `Dictionary` used to register/look up per-module
  error mappings.
- `core.PageIterator` / `core/paging.go` — cursor-based pagination via the response's `Link` headers
  (`core.ParseHeaders`). Only paginated endpoints (e.g. `tableapi`) use this.

### `internal/` — implementation helpers, never imported by consumers

- `internal/conversion` — `IsNil` (reflect-safe nil check used everywhere as the standard nil-guard),
  `As2`, `CollectionApply`/`CastCollection`, string→primitive converters.
- `internal/store` — `DefaultBackedModelAccessorFunc[S,T]` / `DefaultBackedModelMutatorFunc[S,T]` and
  the lower-level `DefaultStoreAccessorFunc`/`DefaultStoreMutatorFunc` — this is *the* mechanism every
  model's `GetX()`/`setX()` pair is built on.
- `internal/serialization` — `Serialize`/`SerializeXFunc`/`DeserializeXFunc` helper generators used in
  every model's `Serialize()` / `GetFieldDeserializers()`.
- `internal/http` — `RequestHeader`/`HTTPHeader`/`ContentType` enums (`.String()` methods), default
  middleware/client construction.
- `internal/ast` + `query/` — the fluent query-condition builder (`query.Field(...).Equals(...)`, etc.)
  compiles to an `internal/ast` expression tree with an `Operator` enum and a `StringerVisitor` that
  renders ServiceNow's `sysparm_query` encoded-query syntax.
- `internal/oauth2` — token/credential plumbing used by `credentials/`.
- `internal/kiota_request_information.go` / `ConfigureRequestInformation` — the one place that applies
  `Headers`/`Options`/`QueryParameters` from a per-verb `*RequestConfiguration` onto a
  `RequestInformation`. Request builders that also carry a request body do that step manually via
  `SetContentFromParsable` (see the `*_request_builder.go` `ToXRequestInformation` methods) because
  body content isn't part of the generic `RequestConfiguration[T]` shape.

### API modules (`accountapi/`, `tableapi/`, `attachmentapi/`, `batchapi/`, `caseapi/`, `documentsapi/`, `policyapi/`, `cdm*api/`, etc.)

One package per ServiceNow API surface, all structurally identical — `tableapi/` is the canonical/
fullest reference (paging + all verbs), `policyapi/` is the minimal single-resource reference. Every
package follows:

- **Constructor triad**: `New<X>RequestBuilderInternal(pathParameters, requestAdapter, ...)` (raw
  entry point), `NewDefault<X>RequestBuilder(rawURL, requestAdapter)` (default parsable),
  `New<X>RequestBuilder(rawURL, requestAdapter, factory)` (custom parsable).
- **One method per HTTP verb** (`Get`/`Post`/`Patch`/`Put`/`Delete`), each starting with:
  ```go
  if conversion.IsNil(rB) || conversion.IsNil(rB.RequestBuilder) {
      return nil, snerrors.ErrNilRequestBuilder
  }
  if conversion.IsNil(rB.GetRequestAdapter()) {
      return nil, snerrors.ErrNilRequestAdapter   // see error-sentinel note below
  }
  ```
- A matching `ToXRequestInformation` method building the `abstractions.RequestInformation`.
- Query parameters and request configuration types live in their **own files per verb**
  (`<resource>_request_builder_<verb>_query_parameters.go`,
  `..._request_configuration.go`), never inlined into the request builder file.
- A `Readme.md` per package describing the endpoint.
- `tableapi/` (canonical) and `policyapi/` (minimal) are the reference implementations to copy,
  the `design-decisions` skill (`.agents/skills/design-decisions`) captures the conventions
  behind this pattern, and the `principal-software-engineer` agent (`.opencode/agents/`) reviews
  new modules against it before they ship — use those instead of re-deriving the shape by hand.

### Error-sentinel layout (non-obvious — three separate places)

There are **three** distinct sentinel-error locations that look similar but are not interchangeable:
1. Root package `errors.go` (`package servicenowsdkgo`) — a couple of client-config-level sentinels.
2. `errors/errors.go` (imported as `snerrors "github.com/michaeldcanady/servicenow-sdk-go/v2/errors"`) —
   the shared, cross-package sentinels (`ErrNilRequestAdapter`, `ErrNilResponse`, `ErrNilConfig`,
   `ErrNilBody`, etc.) that most `internal/*`, `core/*`, and `*api` nil-guards should return.
3. Some individual API packages (e.g. `tableapi/errors.go`) additionally define their **own**
   package-local sentinels with similar-but-different wording. When adding a nil-guard, check
   `errors/errors.go` first and reuse an existing sentinel by exact identity (not just matching text)
   — many call sites historically duplicated the same message as a fresh `errors.New(...)` instead of
   sharing one sentinel, which breaks `errors.Is` for callers.

### `credentials/` — authentication

Pluggable credential/auth-provider implementations (authorization code, client credentials, ROPC,
JWT bearer) satisfying Kiota's `authentication.AuthenticationProvider`, wired in via
`servicenowsdkgo.WithAuthenticationProvider(...)` or the higher-level `WithRequestAdapter(...)` client
option.

## Testing conventions

- **Unit tests**: co-located `_test.go` per file, table-driven with `testify` (`assert`/`require`),
  HTTP mocked via `httpmock` and internal `testify/mock`-based mocks in `internal/mocking`. Every new
  exported type/method needs a test — this is enforced by convention (and by the
  `principal-qa-engineer` agent), not tooling.
- **Integration tests** (`tests/integration/v2/`, `//go:build integration`): Gherkin `.feature` files
  under `tests/integration/v2/features/` + step definitions using `godog`, `httpmock`, and `godotenv` for
  `.env`-based config — no live ServiceNow instance required.
- **E2E tests** (`tests/integration/v2/`, `//go:build e2e`): same godog feature files and step
  definitions as integration, but run against a real ServiceNow instance (no httpmock). Uses
  `@e2e`-tagged scenarios and tag filtering to select live-only tests. Credentials from `.env`.

## Subagent conventions

Every subagent defined in `.opencode/agents/` — whether reviewing code, scanning for missing tests, or
triaging issues — **reports findings to the `product-manager` agent rather than fixing them
immediately**, even when that same agent is the one who will eventually implement the fix. This
keeps a single place (the product-manager's specs/issues/ADRs) as the record of what was found and
why, before anyone starts changing code. `principal-software-engineer` already follows this
(it only reports); a scan-and-write agent like `principal-qa-engineer` still classifies and reports
first, and only writes tests after an explicit go-ahead — never fix-as-it-scans.

## Versioning & commits

`VERSION` and `CHANGELOG.md` are generated by `release-please` from Conventional Commits
(`feat:`, `fix:`, `refactor:`, `docs:`, `perf:`, `chore:`, `test:`, `BREAKING CHANGE:` footer for
majors) — **never edit `VERSION` or `CHANGELOG.md` by hand.**

**CI/workflow changes are always `chore`** — anything touching `.github/workflows/`, CI-only
`scripts/`, or other pipeline plumbing is `chore:`, never `fix:`/`feat:`, even when it fixes a
broken run. These don't affect the published SDK and must not appear in `CHANGELOG.md` as a fix
or feature.

**Deprecation notices use a `{unreleased}` placeholder** — write
`// Deprecated: deprecated since v{unreleased}. [use X instead.]`. The
`stamp-deprecations` workflow replaces `{unreleased}` with the pending version on the
release-please branch before it merges, so the tagged commit (and pkg.go.dev docs) carries the
final version.

## Agent skills

### Issue tracker

Issues live as GitHub issues in `michaeldcanady/servicenow-sdk-go`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles mapped onto the existing `status:*` label vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` at the repo root; ADRs under `website/docs/contributing/adrs/`. See `docs/agents/domain.md`.
