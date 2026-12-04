# ServiceNow SDK

A typed Go client for ServiceNow's REST APIs, built on Kiota abstractions.

## Language

**OIDP**:
ServiceNow's Application Registry record that validates an ID token or user access token issued by an external IdP on inbound API calls, using the provider's JWKS endpoint.
_Avoid_: OIDC provider, OAuth OIDC entity, external OAuth entity

**External IdP**:
The third-party identity provider, such as Microsoft Entra ID, that issues the token the SDK presents to ServiceNow.
_Avoid_: identity provider, third-party provider

**Token authority**:
The entity that issues and controls the token for a flow. For external OIDC authentication the token authority is the external IdP, not ServiceNow.
_Avoid_: authority, authorization server (reserve for ServiceNow's own OAuth server)

**Third-party token grant**:
ServiceNow's inbound OAuth mechanism, configured as an OIDP record, that authenticates API calls using an ID token or user access token from a trusted external IdP for a user account.
_Avoid_: external ID token auth, third-party OIDC record

**External OIDC authentication**:
Authenticating to ServiceNow by presenting a token issued by an external IdP — an ID token by default, or an audience-scoped user access token when configured — rather than a token issued by ServiceNow's own OAuth server.
_Avoid_: federated auth, third-party OIDC login

## Software factory

**Software factory**:
The set of GitHub Actions workflows in `.sandcastle/` that run Claude agents on this repository to write specs, implement issues, review pull requests, and file ideas. A person decides what to build and merges every pull request.
_Avoid_: bot, automation, pipeline

**Factory role**:
One kind of agent that the factory runs, such as the specifier, implementer, reviewer, addresser, improver, or retrospector. Each has a prompt, a model, an effort level, and a spend limit.
_Avoid_: agent (reserve for the running process), persona, ServiceNow role

**Candidate**:
An issue that the nightly scan or a retrospective files. It is a short note, not a spec, and a person decides whether to ask for a spec.
_Avoid_: suggestion, proposal, ticket

**Spec**:
The body of an issue after the specifier expands it. It has a problem statement, a solution, a `## Files` list, and acceptance criteria that end with "`mise run check` passes."
_Avoid_: ticket, requirements document

**Stage**:
Where an issue is in the factory's lifecycle, such as `Specced`, `Queued`, `InProgress`, `PrOpen`, or `Blocked`. The stage always follows from the issue's labels.
_Avoid_: status, state, phase

**Door**:
A label on a pull request that says how hard the change is to reverse after release. A one-way door goes to a person, and the factory never fixes it automatically.
_Avoid_: risk level, severity

**Drift**:
The state of a spec when a later commit changed a file that the spec lists. A drifted issue leaves the implement queue until a person re-checks it.
_Avoid_: stale spec, outdated spec

