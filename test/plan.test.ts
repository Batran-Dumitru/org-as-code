import { test } from "node:test";
import assert from "node:assert/strict";
import { render } from "../scripts/plan.ts";

test("render marks creates and reports pending changes", () => {
  const { text, pending } = render({
    chart_name: "demo",
    actions: [
      { kind: "vault", name: "leash", action: "unchanged" },
      { kind: "agent", name: "oac-demo-reader", action: "create" },
      { kind: "agent", name: "x", action: "skipped_drifted", drifted_fields: ["description"] },
    ],
    warnings: ["w"],
  });
  assert.match(text, /\+ agent\/oac-demo-reader/);
  assert.match(text, /= vault\/leash/);
  assert.match(text, /! agent\/x \(edited outside the chart: description\)/);
  assert.match(text, /1 to create, 0 to patch, 1 unchanged, 1 drifted/);
  assert.match(text, /warning: w/);
  assert.equal(pending, true);
});

test("no create or patch means nothing pending", () => {
  assert.equal(render({ actions: [{ kind: "vault", name: "v", action: "unchanged" }] }).pending, false);
});
