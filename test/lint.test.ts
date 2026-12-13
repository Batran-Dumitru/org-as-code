import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { lint, lintFile } from "../scripts/lint.ts";

const good = () => parse(readFileSync("org.yaml", "utf8"));

test("the shipped org.yaml is clean", () => assert.deepEqual(lintFile("org.yaml"), []));

test("unknown field is an error (typos must not pass silently)", () => {
  const c = good();
  c.spec.agents[0].system_promt = "x";
  assert.match(lint(c).join(), /unknown field 'system_promt'/);
});

test("duplicate agent names, bad names and dangling refs are caught", () => {
  const c = good();
  c.spec.agents.push({ name: "oac-demo-reader" }, { name: "Bad_Name" });
  c.spec.policies[0].principal_ref = "agent:ghost";
  c.spec.policies[0].vault_ref = "nowhere";
  const e = lint(c).join("\n");
  assert.match(e, /duplicate agent name 'oac-demo-reader'/);
  assert.match(e, /agents\[\d\]\.name must be lowercase/);
  assert.match(e, /principal_ref must be agent:/);
  assert.match(e, /vault_ref must name a vault/);
});

test("bad permission and key-shaped text are rejected", () => {
  const c = good();
  c.spec.policies[0].permissions = ["admin"];
  const keyish = ["1ck", "abcdef123456"].join("_"); // built at runtime so no key-shaped literal sits in the repo
  const e = lint(c, `value: ${keyish}`).join("\n");
  assert.match(e, /permissions must be/);
  assert.match(e, /shaped like an API key/);
});

test("a binding without allowed_hosts is rejected", () => {
  const c = good();
  c.spec.agents[0].bindings = [{ name: "crm", guardrails: {} }];
  assert.match(lint(c).join(), /allowed_hosts/);
});
