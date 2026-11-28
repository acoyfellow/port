# port

26 measured ways to run a coding agent on your own Cloudflare account. Each shape is one architecture — where tools run, what the agent can reach, how concurrency is bounded, and where state lives. Install any shape on your account with one click, run it, and tear it down cleanly.

- **Directory:** [port.customer0.dev](https://port.customer0.dev)
- **10-seat fleet benchmarks:** [port.customer0.dev/benchmarks](https://port.customer0.dev/benchmarks)

## 10-seat fleet winners

We ran 6 fleet architectures with **10 concurrent coding agents** (2× each of 5 real TypeScript tasks graded by hidden tests) on Workers AI (`deepseek-v4.1-flash-1017`). Every run was swept to **0 leftover resources**.

| Setup | 10-seat passed | Box-s / ok | Cold start p50 / p95 | Retries | Cost / finished task |
|---|---:|---:|---:|---:|---:|
| **`tiered-pull-fleet`** (3-wide queue + auto-retry + isolate first + lazy box) | **9/10 (90%)** *(19/20 over 2 runs)* | **1.0 s** (9.1 s total) | **0.72 s / 1.27 s** (n=6) | 6 (4 seats) | **0.9¢** |
| **`pull-fleet`** (3 warm containers + weighted pull queue) | 7/10 (70%) *(16/20 over 2 runs)* | 97.0 s (679.2 s total) | 0.68 s / 0.97 s (n=3) | 0 | 1.3¢ |
| `container-per-thread` (10 separate containers at once) | 7/10 (70%) | 506.4 s (3,545.0 s total) | 0.61 s (n=1) | 0 | 1.5¢ |
| `shared-container` (1 shared box, unthrottled) | 3/10 (30%) | 104.2 s (312.6 s total) | — | 0 | 2.3¢ |
| `isolate-agents` (10 isolates, unthrottled) | 2/10 (20%) | 0.0 s | — | 0 | 1.5¢ |
| `tiered-fleet` (isolate first + lazy box, no queue) | 1/10 (10%) | 11.1 s | — | 0 | 5.0¢ |

Full numbers, container cold-start samples, per-task failure list, escalation proof (`python3` → `42`), and spend accounting live in [`proof/fleet-search/FRONTIER.md`](proof/fleet-search/FRONTIER.md) and [`proof/fleet-search/report.json`](proof/fleet-search/report.json).

## What a shape is

Every shape runs the same agent: stock [Pi](https://pi.dev) (`pi-durable`) in a Durable Object through an AI Gateway. Only the Cloudflare infrastructure around the agent changes, so architectures can be compared fairly.

There are **26 verified shapes** in the live directory:

| Group | Shapes |
|---|---|
| No container / isolate-first (14) | `isolate-agents`, `durable-session`, `agent-room`, `self-editing-app`, `gadget-workspace`, `egress-filter`, `scheduled-agent`, `flight-recorder`, `safe-sql`, `workflow-plan`, `vector-memory`, `write-list`, `tiered-fleet`, `tiered-pull-fleet` |
| Container (12) | `chat-with-sandbox`, `container-per-thread`, `person-with-computer`, `shared-container`, `sealed-box`, `git-gatekeeper`, `snapshot-rollback`, `beam-fleet`, `beam-space`, `nix-git`, `pull-fleet`, `self-observe` |

Each shape lives in `shapes/<slug>/`:

- `shape.ts`: directory metadata (parts, diagram edges, strengths, limits, eval plan)
- `src/` (plus helper Workers like `gate/`, `filter/`, `query/`, `recorder/`)
- `alchemy.run.ts`: deploys the shape for isolated runs
- `smoke.ts`: verification run

## What you can do on the site

1. **Pick a setup.** Compare all 26 shapes on `/` or jump straight to the 10-seat fleet winners on `/benchmarks`.
2. **Sign in with Cloudflare.** Pick one account; port requests only the permissions an install uses.
3. **Install and run.** port deploys the shape's resources onto your account and runs its check.
4. **Tear down.** port deletes every resource it created and verifies 0 remain.

Everything runs on your Cloudflare account and your bill.

## How shapes are tested

| Test | What it proves | Result files |
|---|---|---|
| Shape smoke run | Pi finishes a task, survives a mid-task restart, the shape's own invariant holds (for example refusing force-pushes in `nix-git` or recording every tool call), and teardown leaves 0 resources. | `proof/pi/<slug>.json`, `proof/shapes/<slug>.json` |
| 10-seat fleet benchmark | 1-seat and 10-seat concurrent coding runs on live `deepseek-v4.1-flash-1017` with hidden tests, Coordinator-measured container-seconds, and 0-leftover sweeps. | `proof/fleet-search/report.json`, `proof/tiered-pull/report.json`, `proof/fleet-search/FRONTIER.md` |
| Single-agent coding eval | Earlier 5-task coding eval across shapes with file tools (ran on Kimi K2.6 before Workers AI deprecated it on 2026-11-20). | `proof/eval-all.json` |
| Button install | End-to-end website button install and teardown on a signed-in account. | `proof/install/` |

## Develop

```sh
npm install
npm run build      # regenerates directory entries, fleet benchmarks, and shape bundles
npm test           # vitest
npm run lint       # biome
npm run dev        # local server
```

After updating shapes or benchmark receipts, run `npm run build` and `node scripts/gen-og.mjs`. Shape runs use `node scripts/shape.mjs` (`up`, `smoke`, `down`, `sweep`).
