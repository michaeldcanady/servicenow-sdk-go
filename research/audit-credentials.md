# Audit evidence: credentials rebuild cluster

This document records evidence for ticket #1028, part of map #1027. It covers 17 open issues. It reports facts and gives no verdicts. The grilling ticket for this cluster decides the verdicts.

Evidence was gathered on 2026-12-04 from `main` at `3d1b3fdb8`, the branch `origin/integration/credentials-rebuild`, merged and open pull requests, closed issues, issue comments, and ADRs 001, 006, 011, 014, 015, 016, and 017.

## Cluster-wide facts

These facts apply to most issues in the cluster and are not repeated per issue.

### Where the work lives

- The rebuild is not on `main`. On `main`, the `credentials` package still has the v2 surface: `WithInstance` and `WithURL` in `credentials/auth_options.go`, the exported `New*Credential` constructors, `Authority`, `CredentialError` and `Oauth2Error` in `credentials/error.go`, a client-ID-keyed `TokenStore`, and no `IDToken` field. `AccessToken.IsExpired` has no nil guard on `main`. No `internal/oidc` package exists on `main`. The five `ErrEmpty*` sentinels for client ID, client secret, base URL, username, and password are not in `errors/errors.go` on `main`.
- Pull request #872 ("feat(credentials): credentials rebuild (additive on v2)") is open. It merges `integration/credentials-rebuild` into `main`. It has 33 commits and changes 86 files. Its body says "Closes #834, #835, #836, #837, #838, #839, #840, #841, #842, #843, #844, #845, #846". It was created 2026-10-13 and last updated 2026-10-13. Its only recorded checks are "Apply Path Labels" and "GitGuardian Security Checks", both successful. It has no review decision.
- Pull request #863 (same ticket range, base `main`) was closed unmerged on 2026-10-13.
- Sub-pull requests that merged into the integration branch on 2026-10-13: #864 (issue #834), #865 (#835), #866 (#836), #867 (#837), #868 (#838), #869 (#844), #870 (#845), #871 (#843). Their bodies say "Refs", not "Closes", and their base is `integration/credentials-rebuild`.
- No commit on the integration branch covers #839, #840, #841, or #842 as separate pull requests. The branch implements those constructors inside the #838 work (`NewClientCredentialsProvider`, `NewJWTProvider`, `NewAuthorizationCodeProvider`, `NewBasicProvider`, `NewBearerTokenAuthenticationProvider` all exist on the branch).

### Design divergence between the issues and pull request #872

The issue bodies describe a breaking rebuild. Pull request #872 and ADR-017 on the integration branch describe an additive one.

- Issue #831 says the credential types, base token provider, and `Authority` "become unexported" and "disappear from the public surface". It says "the surface and option changes are breaking, so they ship in a major release".
- The integration branch adds `credentials/compat.go` and `credentials/compat_errors.go`. They keep these symbols as deprecated aliases and shims: the exported credential types, the `New*Credential` constructors, `Authority` and its constructors, `GetAuthentication`, `CredentialError`, `Oauth2Error`, the `WithX` options, and the client-ID `TokenStore` with `SetTokenStore`.
- `AuthOption` on the branch is an interface that both the `WithX` helpers and the new option structs satisfy.
- `.release-please-manifest.json` on the branch still reads `2.0.4`. The branch history contains a "v3 major version bump" commit (`a7a9843fa`) and its revert (`29ae86e94`).
- ADR-017 on the branch ("Ship the credentials rebuild additively on v2, not as a new major", status Accepted, maintainer decision 2026-10-13) records this as an exception to ADR-011. It is in the branch's ADR index and in `website/sidebars.ts`.
- On `main`, ADR-017 is a different record: `017-hybrid-domain-first-surface.md`, status Proposed. The pull request body says the branch ADR is "numbered 017 to avoid the ADR-014 on `docs/external-oidc-design` and the 015/016 staged in another checkout". Both files would carry number 017 after a merge.
- Which acceptance criteria this changes is listed per issue below.

### External OIDC work already on `main`

The earlier spec #822 (superseded by #832) was implemented and merged to `main` in separate pull requests, and its child issues are closed:

- #824 closed 2026-10-12, pull request #833 (extract auth-code flow).
- #825 closed 2026-10-12, pull request #847 (`NewExternalOIDCProvider` with discovery and PKCE).
- #826 closed 2026-10-12, pull request #848 (persist and revoke tokens).
- #827 closed 2026-10-12, pull request #849 (distinguish OIDC auth failures; adds `ErrTokenAcquisition` and `ErrNotAuthenticated`).
- #828 closed 2026-10-12, pull request #850 (external OIDC user guide).
- #822 closed 2026-10-12. Epic #500 closed 2026-11-05.

`main` therefore has `NewExternalOIDCProvider`, `credentials/external_oidc_credential.go`, `credentials/external_oidc_client.go`, `credentials/oidc_discovery.go`, and `website/docs/user-guide/authentication/external-oidc.mdx`. It does not have `internal/oidc`, `ExternalOIDCOptions`, or `ExternalOIDCTokenSource`. Those exist only on the integration branch.

### Structure and labels

- Native sub-issue parents: #823 and #829 have parent #822 (closed). #831 has no parent and 10 sub-issues. #832 has parent #500 (closed) and 3 sub-issues. #834 through #843 have parent #831. #844, #845, and #846 have parent #832.
- Blocking edges (GitHub dependencies): #829 is blocked by #825 and #826, both closed. #832 is blocked by #831. #838 is blocked by #834 and #835. #839, #840, and #842 are each blocked by #838. #841 is blocked by #837 and #838. #843 is blocked by #842. #844 is blocked by #834. #845 is blocked by #844, #836, #837, and #838. #846 is blocked by #845. #823, #831, #834, #835, #836, #837 have no blockers.
- Every issue in the cluster carries `module: credentials`. No issue in the cluster carries an `agent: *` label.
- Issue #831's comments contain only an automated "possible related issues" comment pointing to #832. The same automated comment type appears on #832, #834, #839 through #841, #843 through #846.
- Issues #834 through #846 have no assignee and no milestone.

### Related issues outside the scope list

- #881 ("Apply ADR 001 phrasing and shared sentinels to Go error strings") is open and is cross-referenced from #834's timeline.

## Per-issue evidence

### #823 [Task]: Verify OIDP acceptance across remaining IdPs

- Labels: `module: credentials`, `status: reviewed`, `type: task`. Open. Created 2026-10-12. Parent #822 (closed). No blockers.
- Relevant: A comment by the repository owner on 2026-10-12 says "Research complete" and posts a per-provider matrix (Entra ID, Okta, Auth0, AD FS, Google) with sources, an "Unverified" section, and a "Recommendation" section. The comment lists KB0720547 as unreachable behind the login wall. No pull request references #823.
- The acceptance criteria are three checkboxes, all unchecked in the body. The comment addresses each: a matrix, per-cell citations or "unverified" marks, and a recommendation (keep the ID token default; keep the Entra v1 audience-scoped scope as a documented variant; keep the compatibility table).
- Content now on `main`: `website/docs/user-guide/authentication/external-oidc.mdx` has a compatibility table (lines 155 through 157 include Okta, Auth0, and Google) and a sources list that cites the ServiceNow docs, the ServiceNow community answer for Auth0, and the Google opaque-token point. The page cites the ServiceNow docs page and community post that the #823 comment cites.
- ADR consistency: ADR-014 names Google opaque access tokens and Auth0 custom claims as reasons for verbatim presentation. Spec #832 lists Google access tokens as out of scope.
- Placement: its parent #822 is closed and superseded by #832. Issue #832 does not list #823 as a sub-issue.

### #829 [Task]: Live verification against a real IdP tenant

- Labels: `module: credentials`, `status: reviewed`, `type: task`. Open. Created 2026-10-12. Parent #822 (closed). Blocked by #825 and #826, both closed.
- Relevant: No comments. No recorded live run exists in the issue, the guide, or the repository: a search of `tests/integration/v2/features` on the integration branch for e2e or live scenarios that mention OIDC or IdP returned no matches.
- Spec #832 says live verification "is an e2e concern, run manually with a staging app registration, and is not part of CI". Ticket #845's last acceptance criterion repeats it as "Optional, non-gating".
- Well-formed: three acceptance criteria, all unchecked. The body references "the docs ticket" for divergence ("folds back into the docs ticket"), which maps to #828 (closed) or #846 (open).
- Placement: parent #822 is closed. Issue #832 does not list #829 as a sub-issue.

### #831 [Spec]: Rebuild the credentials package around a single provider surface

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Created 2026-10-12, updated 2026-11-05. No parent. 10 sub-issues (#834 through #843). Blocks #832.
- Type: the label is `type: refactor`. Other specs in the cluster: #832 carries `type: feature`.
- Relevant: see "Where the work lives". The implementation is on the integration branch and not on `main`. Pull request #872 does not list #831 under "Closes"; it says "Refs ... spec #831".
- ADR consistency: the body cites ADR-015 and ADR-016 and the vocabulary in `GLOSSARY.md`. ADR-015 (Accepted) states the credential types, `BaseAccessTokenProvider`, and `Authority` are unexported and that renaming exported symbols "ships in a major release". ADR-016 (Accepted) states ROPC keeps no `// Deprecated:` marker. The spec says `IsExpired` gains the nil guard "of ADR-006". ADR-006 scopes its sentinel rule to builder verb-method nil receivers and says "nil-response/null-element semantics elsewhere ... are unchanged"; ADR-006 does not mention token types. On the integration branch, `AccessToken.IsExpired` returns false for a nil receiver, not a sentinel error.
- ADR-001 (error standardization) covers shared sentinels; the spec places the five `ErrEmpty*` sentinels in the shared errors package.
- Divergence: the spec's Implementation Decisions say the v1 `GetAuthentication` adapter and the old credential constructors are removed. The integration branch keeps them as deprecated shims (see above). Per ADR-017, the removal waits for the next major.
- The spec's `CommonOptions` contents (allowed hosts, HTTP client, token store, scopes) and `TokenStore` "structured key of authority and client ID": on the branch the structured store is a new `KeyedTokenStore` interface, and `TokenStore` stays as the deprecated client-ID-keyed interface.

### #832 [Spec]: Authenticate with external OIDC via Authorization Code + PKCE

- Labels: `module: credentials`, `type: feature`, `status: reviewed`. Open. Parent #500 (closed). 3 sub-issues (#844, #845, #846). Blocked by #831 (open).
- The body says "Supersedes #822. Part of #500." Epic #500 closed 2026-11-05.
- Relevant: `main` already has an external OIDC provider (pull request #847, plus #848, #849, #850). This spec describes a second form of it: discovery in an `internal/oidc` package, `ExternalOIDCOptions`, an explicit token-source setting, and a `NewExternalOIDCProvider(clientID, ...)` over the per-flow options. The integration branch implements those. Pull request #872 says it "Refs ... spec #832".
- Spec content that overlaps merged work: user stories 8, 9, 10, 12, 13, 14, and 18 describe behavior that pull requests #847 through #850 delivered on `main` under #822.
- ADR consistency: the body says "Recorded in ADR-014 (amended: explicit presented-token selection)". ADR-014 on `main` has no amendment note and no mention of a token-source setting; its Decision names the `scopes` option as the way to present an access token. The spec's "Out of Scope" list (no machine-to-machine, no SDK-side validation, no Google access tokens) matches ADR-014's rejected alternatives.
- The spec says "Depends on the credentials rebuild (linked as a blocker)" and "ships in a minor release" and "Post-major, additive". The rebuild shipping as additive on v2 (ADR-017) changes the "post-major" premise.
- The automated comment lists #822, #828, and #824 as related; all three are closed.

### #834 Move credential error sentinels to the shared errors package

- Labels: `type: refactor`, `module: credentials`, `status: in progress`. Open. No assignee. Parent #831. No blockers. Blocks #838 and #844.
- Labeling: the timeline shows `status: in progress` applied, then `status: reviewed`, then `status: in progress` again after pull request #872 was cross-referenced. The timeline links pull requests #863 (closed), #864 (merged to the integration branch), and #872 (open). The timeline cross-references three pull requests (#863, #864, #872), so the map's note "no linked PR" differs from the timeline; pull request #872 is open and pull request #864 merged only into the integration branch.
- Relevant: the five sentinels (`ErrEmptyBaseURL`, `ErrEmptyClientID`, `ErrEmptyClientSecret`, `ErrEmptyUsername`, `ErrEmptyPassword`) exist in `errors/errors.go` on the integration branch and not on `main`. Pull request #864 states it "deletes `credentials/error.go`". On the integration branch, `credentials/compat_errors.go` keeps `CredentialError` and `Oauth2Error` and `NewOauth2Error` as deprecated types. This differs from acceptance criterion 2, "No code references `CredentialError`, `Oauth2Error`, `NewCredentialError`, or `NewOauth2Error`".
- On the branch, `errors/errors.go` also adds `ErrEmptyIssuer`, `ErrEmptyTokenProvider`, and three discovery sentinels.
- ADR consistency: ADR-001 and the root `CLAUDE.md` section on sentinel layout say shared cross-package sentinels belong in `errors/errors.go`. The issue follows that rule. Issue #881 (open) separately covers ADR-001 phrasing of error strings.
- Acceptance criteria: four checkboxes, all unchecked in the body.

### #835 Wire the token lifecycle

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocks #838.
- Relevant: pull request #865 merged into the integration branch. On the branch, `credentials/base_access_token_provider.go` has an `inflight *tokenFlight` field for coalescing, `credentials/store_lifecycle_test.go` and `credentials/token_lifecycle_test.go` exist, and `token_store.go` defines `TokenKey{Authority, ClientID}` and `KeyedTokenStore` with "A missing key loads as (nil, nil)". On `main`, none of these exist; `TokenStore` is keyed by client ID only.
- Earlier overlap on `main`: pull request #848 (closes #826) already made the base provider load, save, and delete through the client-ID-keyed store on `main`. Its body says persistence is "best-effort, so a store error never breaks authentication".
- Divergence: the issue says `TokenStore` "keys on a structured pair". On the branch the old `TokenStore` remains (deprecated) and a new `KeyedTokenStore` carries the structured key.
- ADR consistency: no ADR covers token persistence directly. ADR-014 lists "persist" under the SDK's token lifecycle responsibilities.

### #836 Add the presented-token field to the token types and make expiry nil-safe

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocks #845.
- Relevant: pull request #866 merged into the integration branch. On the branch, `AccessToken` has `IDToken string`, and `IsExpired` returns false for a nil receiver and uses `ExpiresAt` only. On `main`, `AccessToken` has no `IDToken` field and `IsExpired` has no nil guard (`credentials/access_token.go`, line 25 on `main`).
- ADR consistency: the issue cites ADR-006. ADR-006 covers nil-receiver guards on request-builder verb methods and says its scope is "verb-method nil-receiver guards specifically". The issue's guard returns `false` rather than a sentinel error because `IsExpired` returns `bool`.
- Acceptance criteria: three checkboxes, all unchecked in the body, including unit tests for the nil receiver and the clock-skew buffer.

### #837 Public clients: no secret at the token endpoint; per-authorization PKCE

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocks #841 and #845.
- Relevant: pull request #867 merged into the integration branch. On `main`, `credentials/public_client.go` exists with the PKCE verifier stored on the client (the issue's stated problem); `credentials/pkce.go` on `main` holds the shared PKCE helper from pull request #833. Pull request #934 (merged to `main`) keeps `client_secret` out of the authorization URL; it touches `credentials` but does not mention #837.
- ADR consistency: no ADR covers the public-client token endpoint method. ADR-014 says the external OIDC provider runs "as a public client".
- Acceptance criteria: three checkboxes, all unchecked in the body.

### #838 Introduce the provider surface: shared options, instance-once configuration, ROPC converted

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocked by #834 and #835 (both open). Blocks #839, #840, #841, #842, #845.
- Relevant: pull request #868 merged into the integration branch. On the branch, `CommonOptions`, `ROPCOptions`, and the other option structs exist and `NewROPCProvider` validates empty material with shared sentinels.
- Divergence from acceptance criteria: criterion 1 says "`WithInstance` and `WithURL` are gone from the credential options". The branch keeps the `WithX` helpers (deprecated). Criterion 5 says the credential, the base token provider, and `Authority` are unexported "and nothing in the repo constructs or depends on them"; the branch keeps exported aliases to them in `compat.go`. Criterion 6 says the v1 ROPC constructor, `GetAuthentication`, and its mock are removed; the branch restores `GetAuthentication` and `NewROPCCredential` as deprecated.
- ADR consistency: ADR-015 and ADR-016 are named in the body and agree with the body. ADR-016 says ROPC carries no `// Deprecated:` marker. On the branch, `compat.go` marks `ROPCCredential` and `NewROPCCredential` deprecated; `NewROPCProvider` has no marker (per the pull request body, which lists only the credential-level constructors as deprecated).
- Size: the issue body bundles shared options, instance-once, ROPC conversion, and unexporting. It blocks five other issues.

### #839 Client-credentials provider on the new surface

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocked by #838.
- Relevant: the branch has `NewClientCredentialsProvider` and `ClientCredentialsOptions` (listed in the pull request body and in ADR-017). No separate pull request references #839; pull request #872 lists it under "Closes".
- Divergence: criterion 3 says the old constructor is "gone from the public surface and referenced nowhere". The branch keeps `NewClientCredentialsCredential` as a deprecated shim in `compat.go`.
- The automated comment lists #831, #840, and #838 as related.

### #840 JWT provider on the new surface

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocked by #838.
- Relevant: the branch has `NewJWTProvider` and `JWTOptions`. The branch also adds `ErrEmptyTokenProvider`. No separate pull request references #840.
- Divergence: criterion 3 says the old JWT credential constructor is "referenced nowhere". The branch keeps `NewJWTCredential` as a deprecated shim.
- Overlap: the body and acceptance criteria follow the same pattern as #839 and #841 (new provider constructor, options struct, remove old constructor, seam tests).

### #841 Authorization-code provider on the new surface

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocked by #837 and #838.
- Relevant: the branch has `NewAuthorizationCodeProvider` and `AuthorizationCodeOptions`. On `main`, three constructors exist (`NewAuthorizationCodeProvider`, `NewPrivateAuthorizationCodeProvider`, `NewPublicAuthorizationCodeProvider`). The issue says the three collapse to one.
- Divergence: criterion 3 says the old credential constructor and the separate public and private provider constructors are "referenced nowhere". The pull request #872 body does not list the private and public constructors among the deprecated symbols, and the integration branch compat file shows `AuthorizationCodeCredential` as a deprecated alias. `NewPrivateAuthorizationCodeProvider` and `NewPublicAuthorizationCodeProvider` still exist on the branch (`credentials/authorization_code_credential.go`, lines 166 and 172).
- Overlap: #824 (closed, pull request #833) already extracted the shared authorization-code flow that this provider uses.

### #842 Align the Basic and Bearer providers and finish the surface cleanup

- Labels: `type: refactor`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocked by #838. Blocks #843.
- Relevant: the branch has `BasicOptions` and `BearerOptions`, and `NewBasicProvider` and `NewBearerTokenAuthenticationProvider` take variadic options.
- Divergence: criterion 2 says a repo-wide reference check "finds no use of any removed symbol", and the issue lists as removed: "the v1 credential constructors, `SetTokenStore`, the authority constructors, the `GetAuthentication` adapter and mock, and the old `WithX` option functions". Pull request #872 and ADR-017 list all of these as kept and deprecated. Criterion 3 says the public surface matches "the permitted list from ADR-015"; ADR-017 on the branch (Accepted) states the exception to that list and to ADR-011.
- Scope: the issue states "finish the surface cleanup", which is a cleanup of the other tickets' leftovers, in addition to the Basic and Bearer work.

### #843 Authentication guide and migration guide for the new surface

- Labels: `type: documentation`, `module: credentials`, `status: reviewed`. Open. Parent #831. Blocked by #842.
- Relevant: pull request #871 merged into the integration branch. The branch has `website/docs/user-guide/credentials-rebuild.mdx`, which says the rebuild "ships **additively** in the v2 module" and that the module path stays `.../v2`. The pull request body says it "replaces the v2→v3 migration guide with an additive `credentials-rebuild` guide (the old page described a v3 that no longer exists)".
- Divergence: criterion 3 says "the release manifest records the breaking change as a major". `.release-please-manifest.json` on the branch reads `2.0.4`, and the major-bump commit was reverted.
- Hand-edit rule: root `CLAUDE.md` says never edit `VERSION` or `CHANGELOG.md` by hand; the release manifest is not named there.
- Style: the root `CLAUDE.md` requires docs to follow the Google developer documentation style, and the snippets to be single-sourced from `website/snippets/*.go`.

### #844 Internal OIDC discovery document resolution

- Labels: `module: credentials`, `type: feature`, `status: reviewed`. Open. Parent #832. Blocked by #834. Blocks #845.
- Relevant: pull request #869 merged into the integration branch and added `internal/oidc/discovery.go` and `internal/oidc/discovery_test.go`, with the sentinels `ErrOIDCDiscoveryFailed`, `ErrOIDCDiscoveryMissingEndpoint`, and `ErrOIDCDiscoveryIssuerMismatch`. `main` has `credentials/oidc_discovery.go` from pull request #847 (the earlier implementation) and no `internal/oidc`.
- The pull request #872 body says "Discovery now uses the configured HTTP client instead of `http.DefaultClient`, and an empty issuer reports a new `ErrEmptyIssuer`".
- Divergence: the issue's design says it fails "with a new shared sentinel" (singular). The branch defines three discovery sentinels.
- ADR consistency: the body cites ADR-014 for ignoring the JWKS URL. ADR-014 states the SDK does no JWKS fetching.
- Blocker structure: #844 is blocked by #834 (sentinels).

### #845 External OIDC provider

- Labels: `module: credentials`, `type: feature`, `status: reviewed`. Open. Parent #832. Blocked by #844, #836, #837, and #838 (all open). Blocks #846.
- Relevant: pull request #870 merged into the integration branch. It adds `ExternalOIDCOptions` and `ExternalOIDCTokenSource`. `NewExternalOIDCProvider` already exists on `main` with a different signature (`clientID string, opts ...AuthOption`); pull request #847 delivered it and closed #825.
- The pull request #872 body says it "fixes the external OIDC ID-token extraction and matches `ErrRevocationEndpointNotSet` with `errors.Is`", through commit `cbb29a46a`.
- ADR consistency: ADR-014 matches the behaviors listed (verbatim token, no validation, default `openid` scope, best-effort revocation).
- Overlap: acceptance criteria 4 and 5 (cache, refresh, persist, revoke; IdP failures distinguishable from unauthenticated-server responses) correspond to behavior that pull requests #848 and #849 delivered on `main` under #826 and #827 (both closed).

### #846 External OIDC guide and troubleshooting

- Labels: `type: documentation`, `module: credentials`, `status: reviewed`. Open. Parent #832. Blocked by #845.
- Relevant: `website/docs/user-guide/authentication/external-oidc.mdx` is on `main` from pull request #850 (closes #828). The page covers IdP registration, the OIDP record with Client ID equal to `aud`, user-claim to `sys_user` mapping, JTI policy, the Entra ID v1 metadata URL, a troubleshooting table that includes "User Not Authenticated" causes, and a compatibility table for Okta, Auth0, Google, and others. The integration branch pull request body says it "fixes the external OIDC guide's redirect section".
- Overlap: acceptance criteria 1 through 3 correspond to content in that page on `main`. Closed issue #828 ("External OIDC authentication user-guide page") has the same subject.
- The compatibility table on `main` also has an AD FS row ("ID token or access token", client ID or the AD FS resource identifier, `upn` or `email`), so Okta, Auth0, Google, and AD FS each have a row.

## Cross-issue patterns for the grilling ticket

- Every issue #834 through #846 is auto-closed by pull request #872's "Closes" line when that pull request merges. No issue was closed by the sub-pull requests, which use "Refs".
- The issue acceptance criteria assume removal of old symbols; the integration branch keeps them as deprecated. Issues #834, #838, #839, #840, #841, #842, and #843 each carry at least one criterion that differs from the branch.
- Status label timeline: `status: in progress` is on #834 only; `status: reviewed` is on the other 16 issues. Eight issues have a sub-pull request merged to the integration branch (#834 through #838, #843 through #845); they show `reviewed` or `in progress`, and no label records that merge.
- Parent structure: #823 and #829 point at closed parent #822; #832 points at closed epic #500.
- Duplicate or overlapping subjects with closed issues: #823 with the research inside #822; #846 with #828; #845 with #825 through #827; #844 with the discovery in #825; #835 with #826.
- ADR numbering: ADR-017 is claimed by two files (one on `main`, one on the integration branch).
