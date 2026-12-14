# org-as-code

Your 1Claw org as a YAML file. Lint it in CI, preview it read-only, apply it with `1claw apply`.

![demo](docs/demo.gif)

## Why I built this

_Build log #05._

- **Goal:** My 1Claw org (vaults, agents, policies) as a YAML file that goes through review like code.
- **Snag:** Every agent that 1claw apply creates is also bound to the default vault with an examples/** policy.
- **Fix:** Plan runs the read-only diff first, apply only adds (it never prunes), and a tidy step removes the default-vault policy and re-pins the agent. CI lints the file, which holds no secrets.
- **What I learned:** Know what your provisioning tool adds on its own, and remove it in the same pipeline.

## How 1Claw is used

| Feature | File | Endpoint or command |
|---|---|---|
| Declarative chart of vaults, agents and policies | `org.yaml` | `1claw apply -f org.yaml` (`POST /v1/org/apply`) |
| Read-only plan (diff against the live org) | `scripts/plan.ts` | `client.org.diffChart` (`POST /v1/org/apply/diff`) |
| Drop the default-vault policy 1Claw adds to new agents, pin agents to the chart's vaults | `scripts/tidy.ts` | `access.listGrants` / `access.revoke`, `agents.update` |
| Offline check of the YAML, run in CI with no secrets | `scripts/lint.ts`, `.github/workflows/ci.yml` | none |
| Live smoke: apply, then a second plan must be clean | `test/smoke.test.ts` | `1claw apply`, `vault.list`, `agents.list` |

## Why it is safe to run

`1claw apply` is additive. From the docs and checked live: there is no `--prune`, a resource removed from the YAML is left alone,
a resource edited outside the chart is skipped (`!`), and guardrails (tx limits, host allowlists) are refused, not written.
`org.yaml` here names the existing `leash` vault only so a policy can point at it (it reports `=`, unchanged). No vault is created.
It needs a human key (`1ck_...`): an agent cannot apply a chart.

## Use

```bash
npm install
cp .env.example .env        # put your human key in ONECLAW_API_KEY
npm run lint                # offline check, same as CI
npm run plan                # read-only: + create, ~ patch, = unchanged. Exit 0 clean, 2 pending, 1 error
npm run apply               # 1claw apply -f org.yaml
npm run tidy                # see below
npm test                    # mocked, no network
ONECLAW_SMOKE=1 npm run smoke   # live: about 12 calls, creates agent oac-demo-reader
```

Change `org.yaml` to your own vault name and agents first. Add an agent by appending to `spec.agents`, then `plan`, `apply`, `tidy`.

**Gotcha, `tidy`:** `apply` creates agents through the normal create path, which also binds each new agent to the `default` vault with an
`examples/**` read+write policy. `npm run tidy` removes that policy and pins the agents named in `org.yaml` to the vaults in `org.yaml`. It only touches those agents.

## Limits

- The chart schema in `lint.ts` follows the docs ("Declarative charts"); the server is the authority and rejects unknown fields too.
- Policy permissions are create-only: change one and `apply` refuses it and points at the policy endpoint.
- Connectors need a person to sign in, so they are not in the demo chart.

MIT licensed. Built for the 1Claw Creator Contest.
