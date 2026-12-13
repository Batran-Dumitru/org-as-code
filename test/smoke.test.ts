// Live check: npm run smoke. Applies org.yaml (additive), then proves the org matches it and nothing else moved. About 12 calls.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createClient } from "@1claw/sdk";

test("smoke: apply creates the agent, a second plan is clean, no vault is added", { skip: process.env.ONECLAW_SMOKE !== "1" }, async () => {
  const c = createClient({ baseUrl: "https://api.1claw.co", apiKey: process.env.ONECLAW_API_KEY });
  const names = async () => ({
    vaults: ((await c.vault.list()).data as any).vaults.map((v: any) => v.name).sort(),
    agents: ((await c.agents.list()).data as any).agents.map((a: any) => a.name).sort(),
  });
  const before = await names();
  const out = execFileSync("node_modules/.bin/1claw", ["apply", "-f", "org.yaml"], { encoding: "utf8" });
  assert.doesNotMatch(out, /created vault/);
  const after = await names();
  assert.deepEqual(after.vaults, before.vaults);
  assert.ok(after.agents.includes("oac-demo-reader"));
  for (const a of before.agents) assert.ok(after.agents.includes(a), `${a} must survive apply`);
  assert.equal(spawnSync("node", ["scripts/plan.ts", "org.yaml"], { encoding: "utf8" }).status, 0, "second plan must be clean");
});
