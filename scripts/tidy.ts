// After `apply`: 1Claw also binds every new agent to the `default` vault with an examples/** read+write policy
// (verified 2026-12-13, also through `apply`). This removes that for the agents in the chart and pins them to the chart's vaults.
// It only touches agents named in org.yaml, and only deletes policies of those agents on vaults the chart does not list.
import { readFileSync } from "node:fs";
import { createClient } from "@1claw/sdk";
import { parse } from "yaml";

const file = process.argv[2] ?? "org.yaml";
const chart = parse(readFileSync(file, "utf8")).spec;
const c = createClient({ baseUrl: process.env.ONECLAW_BASE_URL ?? "https://api.1claw.co", apiKey: process.env.ONECLAW_API_KEY });
const ok = <T>(what: string, r: { data?: T | null; error?: unknown }): T => {
  if (r.error || !r.data) { console.error(`${what} failed: ${JSON.stringify(r.error)}`); process.exit(1); }
  return r.data;
};
const keep = new Set<string>(chart.vaults.map((v: { name: string }) => v.name));
const vaults = (ok("list vaults", await c.vault.list()) as any).vaults as { id: string; name: string }[];
const pinned = vaults.filter((v) => keep.has(v.name)).map((v) => v.id);
if (!pinned.length) { console.error("no chart vault found in the org: nothing to pin to"); process.exit(1); }
const mine = new Set<string>((chart.agents ?? []).map((a: { name: string }) => a.name));
for (const a of (ok("list agents", await c.agents.list()) as any).agents as { id: string; name: string; vault_ids: string[] }[]) {
  if (!mine.has(a.name)) continue;
  for (const v of vaults.filter((v) => !keep.has(v.name))) {
    for (const p of (ok("list policies", await c.access.listGrants(v.id)) as any).policies) {
      if (p.principal_id === a.id) { const r = await c.access.revoke(v.id, p.id); if (r.error) { console.error(`revoke failed: ${JSON.stringify(r.error)}`); process.exit(1); } console.log(`- removed ${a.name} policy ${p.secret_path_pattern} on vault ${v.name}`); }
    }
  }
  if (a.vault_ids.length !== pinned.length || a.vault_ids.some((id) => !pinned.includes(id))) {
    ok("pin", await c.agents.update(a.id, { vault_ids: pinned }));
    console.log(`~ pinned ${a.name} to ${[...keep].join(", ")}`);
  }
}
console.log("tidy done");
