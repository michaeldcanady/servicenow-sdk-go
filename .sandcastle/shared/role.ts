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

export interface Setting {
  readonly model: Model;
  readonly effort: Effort;
}

export interface Role {
  readonly name: string;
  /** What starts this role, in plain words. */
  readonly trigger: string;
  /** The repository skill that the role's prompt invokes, if one exists. */
  readonly skill: string | undefined;
  /** The setting for each situation. Most roles have only "default". */
  readonly settings: Readonly<Record<string, Setting>>;
  /** The secrets this role's job holds. */
  readonly credentials: readonly string[];
}

const sonnetHigh: Setting = { model: MODELS.sonnet, effort: "high" };
const sonnetMedium: Setting = { model: MODELS.sonnet, effort: "medium" };
const haikuLow: Setting = { model: MODELS.haiku, effort: "low" };

export const ROLES = {
  improver: {
    name: "improver",
    trigger: "The nightly schedule, or a manual dispatch",
    skill: "improve-codebase-architecture",
    settings: { default: sonnetHigh },
    credentials: [AGENT_CREDENTIAL],
  },
  specifier: {
    name: "specifier",
    trigger: "An issue gains the spec label",
    skill: "to-spec",
    settings: { default: sonnetHigh },
    credentials: [AGENT_CREDENTIAL],
  },
  implementer: {
    name: "implementer",
    trigger: "An issue gains the implement label, or a manual dispatch",
    skill: "implement-spec",
    settings: { default: sonnetMedium },
    credentials: [AGENT_CREDENTIAL],
  },
  reviewer: {
    name: "reviewer",
    trigger: "A pull request opens or receives a push",
    skill: "code-review",
    // Every review runs on Sonnet. The first review gets more effort.
    settings: { first: sonnetHigh, followup: sonnetMedium },
    credentials: [AGENT_CREDENTIAL],
  },
  addresser: {
    name: "addresser",
    trigger: "A review of an agent pull request finishes",
    skill: undefined,
    settings: { default: haikuLow },
    credentials: [AGENT_CREDENTIAL],
  },
  retrospector: {
    name: "retrospector",
    trigger: "An agent pull request merges",
    skill: "retro",
    settings: { default: sonnetMedium },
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
