// Read-only plan: POST /v1/org/apply/diff and print it. Never calls apply. Exit 0 = org matches the YAML, 2 = changes pending, 1 = invalid or API error.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@1claw/sdk";
import { parse } from "yaml";
import { lintFile } from "./lint.ts";

type Action = { kind: string; name: string; action: string; fields?: string[]; drifted_fields?: string[]; reason?: string };
export type Plan = { chart_name?: string; actions?: Action[]; warnings?: string[] };

const MARK: Record<string, string> = { create: "+", patch: "~", unchanged: "=", skipped_drifted: "!", refused: "x" };

export function render(plan: Plan): { text: string; pending: boolean } {
  const lines = (plan.actions ?? []).map((a) => {
    const note = a.fields?.length ? ` (${a.fields.join(", ")})` : a.drifted_fields?.length ? ` (edited outside the chart: ${a.drifted_fields.join(", ")})` : a.reason ? ` (${a.reason})` : "";
    return `  ${MARK[a.action] ?? "?"} ${a.kind}/${a.name}${note}`;
  });
  const n = (k: string) => (plan.actions ?? []).filter((a) => a.action === k).length;
  lines.push("", `${n("create")} to create, ${n("patch")} to patch, ${n("unchanged")} unchanged, ${n("skipped_drifted")} drifted, ${n("refused")} refused`);
  for (const w of plan.warnings ?? []) lines.push(`warning: ${w}`);
  return { text: lines.join("\n"), pending: n("create") + n("patch") > 0 };
}

if (import.meta.main) {
  const file = process.argv[2] ?? "org.yaml";
  const errs = lintFile(file);
  if (errs.length) { for (const e of errs) console.error(`x ${e}`); process.exit(1); }
  const client = createClient({ baseUrl: process.env.ONECLAW_BASE_URL ?? "https://api.1claw.co", apiKey: process.env.ONECLAW_API_KEY });
  const state = existsSync(".1claw/apply-state.json") ? JSON.parse(readFileSync(".1claw/apply-state.json", "utf8")) : {};
  const { data, error } = await client.org.diffChart(parse(readFileSync(file, "utf8")), state);
  if (error || !data) { console.error(`plan failed: ${typeof error === "string" ? error : JSON.stringify(error)}`); process.exit(1); }
  const { text, pending } = render(data as Plan);
  console.log(`Plan for ${(data as Plan).chart_name ?? file}\n${text}`);
  process.exit(pending ? 2 : 0);
}
