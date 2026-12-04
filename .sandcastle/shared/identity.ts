// The git identity of the factory's agent. The agent job configures git with
// it, and the preflight check treats any other author on an agent branch as a
// person whose commits the factory must not overwrite.

import { isMain, setOutput } from "./env.ts";

export const AGENT_NAME = "software-factory";
export const AGENT_EMAIL = "software-factory@users.noreply.github.com";

if (isMain(import.meta.url)) {
  setOutput("name", AGENT_NAME);
  setOutput("email", AGENT_EMAIL);
}
