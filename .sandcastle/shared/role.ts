// The factory roles: who runs, when, on which model, and with which credential.
//
// Change a model or an effort level here and nowhere else. When a role costs
// too much, lower its effort before you switch its model.

/** The only secret that an agent job may hold. */
export const AGENT_CREDENTIAL = "CLAUDE_CODE_OAUTH_TOKEN";

export const MODELS = {
  sonnet: "claude-sonnet-5-5",
  haiku: "claude-haiku-5-5",
} as const;
export type Model = (typeof MODELS)[keyof typeof MODELS];

export type Effort = "low" | "medium" | "high";

export interface Limits {
  /** Stop one agent invocation after this many agentic turns. */
  readonly maxTurns: number;
  /** Stop one agent invocation once its estimated spend reaches this many US dollars. */
  readonly maxBudgetUsd: number;
}

export interface Setting {
  readonly model: Model;
  readonly effort: Effort;
  readonly limits: Limits;
}

export interface Role {
  readonly name: string;
  /** What starts this role, in plain words. */
  readonly trigger: string;
  /** The name of the prompt file in prompts/, once the role's pull request adds it. */
  readonly prompt: string | undefined;
  /** The setting for each situation. Most roles have only "default". */
  readonly settings: Readonly<Record<string, Setting>>;
  /** The secrets this role's job holds. */
  readonly credentials: readonly string[];
}

// The limits are starting points. They apply to one invocation, not a whole
// run, and spend can pass a cap slightly. Tune them after you see real runs.
const sonnetHigh = (limits: Limits): Setting => ({ model: MODELS.sonnet, effort: "high", limits });
const sonnetMedium = (limits: Limits): Setting => ({ model: MODELS.sonnet, effort: "medium", limits });
const haikuLow = (limits: Limits): Setting => ({ model: MODELS.haiku, effort: "low", limits });

const SMALL: Limits = { maxTurns: 40, maxBudgetUsd: 3 };
const LARGE: Limits = { maxTurns: 150, maxBudgetUsd: 15 };

export const ROLES = {
  improver: {
    name: "improver",
    trigger: "The nightly schedule, or a manual dispatch",
    prompt: "improver",
    settings: { default: sonnetHigh({ maxTurns: 60, maxBudgetUsd: 5 }) },
    credentials: [AGENT_CREDENTIAL],
  },
  specifier: {
    name: "specifier",
    trigger: "An issue gains the spec label",
    prompt: "specifier",
    settings: { default: sonnetHigh(SMALL) },
    credentials: [AGENT_CREDENTIAL],
  },
  implementer: {
    name: "implementer",
    trigger: "An issue gains the implement label, or a manual dispatch",
    prompt: "implementer",
    settings: { default: sonnetMedium(LARGE) },
    credentials: [AGENT_CREDENTIAL],
  },
  reviewer: {
    name: "reviewer",
    trigger: "A pull request opens or receives a push",
    prompt: "reviewer",
    // Every review runs on Sonnet. The first review gets more effort.
    settings: { first: sonnetHigh(SMALL), followup: sonnetMedium({ maxTurns: 30, maxBudgetUsd: 2 }) },
    credentials: [AGENT_CREDENTIAL],
  },
  addresser: {
    name: "addresser",
    trigger: "A review of an agent pull request finishes",
    prompt: "addresser",
    settings: { default: haikuLow({ maxTurns: 30, maxBudgetUsd: 1 }) },
    credentials: [AGENT_CREDENTIAL],
  },
  retrospector: {
    name: "retrospector",
    trigger: "An agent pull request merges",
    prompt: "retrospector",
    settings: { default: sonnetMedium({ maxTurns: 30, maxBudgetUsd: 2 }) },
    credentials: [AGENT_CREDENTIAL],
  },
} as const satisfies Record<string, Role>;

export type RoleName = keyof typeof ROLES;

/** Returns the model and effort for a role in a situation. Throws when the role has no such situation. */
export function settingFor(role: RoleName, situation = "default"): Setting {
  const settings: Readonly<Record<string, Setting>> = ROLES[role].settings;
  const setting = settings[situation];
  if (setting === undefined) {
    throw new Error(`role ${role} has no situation "${situation}"`);
  }
  return setting;
}
