// Offline check of a 1Claw chart: no API calls, no secrets. Run in CI and by `plan`.
import { readFileSync } from "node:fs";
import { parse } from "yaml";

// shortcut: field lists come from docs.1claw.co "Declarative charts"; the server is the authority, so re-check them when `1claw diff` rejects a field this lets through.
const FIELDS = {
  chart: ["apiVersion", "kind", "metadata", "spec"],
  spec: ["vaults", "agents", "policies"],
  vault: ["name"],
  agent: ["name", "description", "system_prompt", "connectors", "bindings"],
  policy: ["vault_ref", "principal_ref", "paths", "permissions"],
};
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PERMS = ["read", "write", "delete"];
const KEY_SHAPED = /(ocv_|1ck_|plt_)[A-Za-z0-9]|sk-[A-Za-z0-9]{10,}/;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

export function lint(chart: unknown, text = ""): string[] {
  const errs: string[] = [];
  const unknown = (o: Obj, allowed: string[], where: string) => {
    for (const k of Object.keys(o)) if (!allowed.includes(k)) errs.push(`${where}: unknown field '${k}'`);
  };
  if (KEY_SHAPED.test(text)) errs.push("file contains something shaped like an API key: a chart is committed, keep secrets out");
  if (!isObj(chart)) return [...errs, "chart must be a YAML mapping"];
  unknown(chart, FIELDS.chart, "chart");
  if (chart.apiVersion !== "1claw/v1") errs.push("apiVersion must be 1claw/v1");
  if (chart.kind !== "Chart") errs.push("kind must be Chart");
  const meta = chart.metadata;
  if (!isObj(meta) || typeof meta.name !== "string" || !NAME.test(meta.name)) errs.push("metadata.name must be lowercase letters, digits and hyphens");
  const spec = chart.spec;
  if (!isObj(spec)) return [...errs, "spec must be a mapping"];
  unknown(spec, FIELDS.spec, "spec");

  const list = (key: string): Obj[] => {
    const v = spec[key] ?? [];
    if (!Array.isArray(v) || !v.every(isObj)) { errs.push(`spec.${key} must be a list of mappings`); return []; }
    return v;
  };
  const names = (kind: "vault" | "agent", items: Obj[]) => {
    const seen = new Set<string>();
    for (const [i, o] of items.entries()) {
      unknown(o, FIELDS[kind], `${kind}s[${i}]`);
      const n = o.name;
      if (typeof n !== "string" || !NAME.test(n)) errs.push(`${kind}s[${i}].name must be lowercase letters, digits and hyphens`);
      else if (seen.has(n)) errs.push(`duplicate ${kind} name '${n}'`);
      else seen.add(n);
    }
    return seen;
  };
  const vaults = names("vault", list("vaults"));
  const agentItems = list("agents");
  const agents = names("agent", agentItems);
  for (const a of agentItems) for (const b of (Array.isArray(a.bindings) ? a.bindings : []) as Obj[]) {
    const hosts = isObj(b) && isObj(b.guardrails) ? b.guardrails.allowed_hosts : undefined;
    if (!Array.isArray(hosts) || hosts.length === 0) errs.push(`agent '${a.name}': binding needs guardrails.allowed_hosts`);
  }
  for (const [i, p] of list("policies").entries()) {
    const w = `policies[${i}]`;
    unknown(p, FIELDS.policy, w);
    if (typeof p.vault_ref !== "string" || !vaults.has(p.vault_ref)) errs.push(`${w}.vault_ref must name a vault listed in spec.vaults`);
    const who = typeof p.principal_ref === "string" ? /^agent:(.+)$/.exec(p.principal_ref) : null;
    if (!who || !agents.has(who[1])) errs.push(`${w}.principal_ref must be agent:<name> of an agent in spec.agents`);
    if (!Array.isArray(p.paths) || p.paths.length === 0 || !p.paths.every((x) => typeof x === "string" && x)) errs.push(`${w}.paths must be a non-empty list of path globs`);
    if (!Array.isArray(p.permissions) || p.permissions.length === 0 || !p.permissions.every((x) => PERMS.includes(x as string))) errs.push(`${w}.permissions must be a non-empty list of ${PERMS.join("|")}`);
  }
  return errs;
}

export function lintFile(file: string): string[] {
  const text = readFileSync(file, "utf8");
  try { return lint(parse(text), text); } catch (e) { return [`not valid YAML: ${(e as Error).message}`]; }
}

if (import.meta.main) {
  const file = process.argv[2] ?? "org.yaml";
  const errs = lintFile(file);
  for (const e of errs) console.error(`x ${e}`);
  if (errs.length) process.exit(1);
  console.log(`ok ${file}`);
}
