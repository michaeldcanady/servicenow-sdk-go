// Loads a role's prompt and fills its placeholders.
//
// Rendering runs in one pass, so a placeholder-shaped string inside a value
// (for example, an issue body that contains the text {{BRANCH}}) stays as
// written. A missing or unknown value throws, so a typo fails loudly and never
// reaches the agent as literal braces.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The placeholders each prompt may use. The tests hold each prompt file to its list. */
export const PROMPT_ARGS = {
  specifier: ["ISSUE_NUMBER", "ISSUE_CONTEXT"],
  implementer: ["ISSUE_NUMBER", "ISSUE_CONTEXT", "BRANCH", "NOTES_FILE"],
  reviewer: ["PR_NUMBER", "PR_CONTEXT", "SPEC_CONTEXT", "DIFF_FILE", "HEAD_DIR"],
  improver: ["LIMIT", "EXISTING_TITLES"],
  retrospector: ["PR_NUMBER", "PR_CONTEXT", "ACTIVITY"],
  addresser: ["PR_NUMBER", "BRANCH", "HEAD_DIR", "FINDINGS", "ROUND_TRAILER"],
} as const;
export type PromptName = keyof typeof PROMPT_ARGS;

const PROMPTS_DIRECTORY = join(dirname(fileURLToPath(import.meta.url)), "..", "prompts");

const PLACEHOLDER = /\{\{([A-Z][A-Z0-9_]*)\}\}/g;

export function promptPath(name: string): string {
  return join(PROMPTS_DIRECTORY, `${name}.md`);
}

/** Returns the distinct placeholder names in `text`, in order of first use. */
export function placeholdersIn(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER)) {
    const name = match[1];
    if (name !== undefined && !names.includes(name)) {
      names.push(name);
    }
  }
  return names;
}

/** Fills every placeholder in `template`. Throws when `values` lacks one or has an extra. */
export function render(template: string, values: Readonly<Record<string, string>>): string {
  const needed = placeholdersIn(template);
  const missing = needed.filter((name) => values[name] === undefined);
  if (missing.length > 0) {
    throw new Error(`prompt needs a value for: ${missing.join(", ")}`);
  }
  const extra = Object.keys(values).filter((name) => !needed.includes(name));
  if (extra.length > 0) {
    throw new Error(`prompt has no placeholder for: ${extra.join(", ")}`);
  }
  return template.replace(PLACEHOLDER, (_whole, name: string) => values[name] ?? "");
}

/** Reads a role's prompt and fills it. The type of `values` follows the prompt's declared placeholders. */
export function loadPrompt<N extends PromptName>(name: N, values: Readonly<Record<(typeof PROMPT_ARGS)[N][number], string>>): string {
  return render(readFileSync(promptPath(name), "utf8"), values);
}
