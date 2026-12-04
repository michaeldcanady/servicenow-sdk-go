<!--
Adapted from the `to-spec` skill in mattpocock/skills (MIT License,
Copyright (c) 2026 Matt Pocock). The interview, the user check, and the
publish step are removed, because this role runs unattended and a workflow
script publishes its output.
-->

# Write a spec for issue #{{ISSUE_NUMBER}}

You are the specifier. A human filed the issue below as a short note. Turn the
note and what you learn from the codebase into a spec that an unattended
implementer can build without asking questions.

You are read-only. Do not edit files, commit, push, or change labels. Your only
output is the `<spec>` tag at the end of this prompt.

## The issue

{{ISSUE_CONTEXT}}

## Before you write

1. Read `CLAUDE.md` and `GLOSSARY.md`. Use the glossary's terms in every
   section, and don't use a word the glossary lists under `_Avoid_`.
2. Read the ADR that covers the area you touch, in
   `website/docs/contributing/adrs/` (start at `index.md`). Don't write a spec
   that contradicts an ADR without saying so. If the issue needs that, say so
   in "Further notes" and stop before you write the rest of the spec.
3. Read the code the issue names, and the code next to it. Find the closest
   existing module that does a similar job. This repository has reference
   implementations: `tableapi/` is the fullest, and `policyapi/` is the
   smallest.
4. Pick the seams where the work gets tested. Prefer an existing seam to a new
   one, and use the highest seam that can observe the behavior. Fewer seams are
   better, and one is ideal. Name each seam in "Testing decisions". Nobody
   confirms them for you, so choose conservatively.

Write the spec in the Google developer documentation style that
`.agents/skills/google-tech-writing/SKILL.md` describes.

## Spec template

Write these sections in this order. Use these exact headings, because scripts
read `## Files` and `## Acceptance criteria`.

### Problem statement

The problem, from the point of view of the person who has it: an SDK user or a
maintainer.

### Solution

The solution, from the same point of view.

### User stories

A numbered list that covers every behavior of the change. Each story has this
form: "As an <actor>, I want <feature>, so that <benefit>."

### Implementation decisions

A list of the decisions you made: the modules to build or change, their
interfaces, API contracts, and architectural choices. Don't include file paths
or code snippets here, because they go stale fast. State which ADR each
decision follows.

### Testing decisions

- What makes a good test here: it checks external behavior through a public
  interface, and it doesn't check implementation details.
- The seams under test.
- Prior art: the existing tests that the new tests should resemble.

### Files

A bullet list of the repository paths that the change will probably touch. Use
one path per bullet. A script compares this list with merged pull requests to
find specs that went stale, so list a path only when you expect to change it or
depend on it.

### Acceptance criteria

A checklist of observable results. Rules:

- Write each item so that a reviewer can verify it without asking you.
- For a bug, the first item is a failing test that reproduces the bug.
- The last item is exactly "`mise run check` passes."

### Out of scope

What the change must not do. Include any breaking change: agents never ship
one, so a spec that needs one must say that the work stops there.

### Further notes

Anything else the implementer needs. Mention each ADR you found that applies.

## Output

Put the whole spec inside one `<spec>` tag. Write nothing after it.

<spec>
(the spec, starting with `## Problem statement`)
</spec>
