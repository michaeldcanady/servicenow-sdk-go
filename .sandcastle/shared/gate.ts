// The first job of each flow. It answers one question: does this event start
// the flow? Workflow YAML never names a label, so the answer comes from
// lifecycle.ts.

import { FLOWS, startsFlow, type Flow } from "./lifecycle.ts";
import { isMain, requireEnv, setOutput } from "./env.ts";

function isFlow(value: string): value is Flow {
  return (FLOWS as readonly string[]).includes(value);
}

/** Returns "true" or "false" for the `go` output. */
export function gateOutput(env: NodeJS.ProcessEnv): "true" | "false" {
  const flow = requireEnv("FLOW", env);
  if (!isFlow(flow)) {
    throw new Error(`FLOW must be one of ${FLOWS.join(", ")}, not "${flow}"`);
  }
  const label = env["EVENT_LABEL"];
  return startsFlow(flow, requireEnv("EVENT_NAME", env), label === "" ? undefined : label) ? "true" : "false";
}

if (isMain(import.meta.url)) {
  setOutput("go", gateOutput(process.env));
}
