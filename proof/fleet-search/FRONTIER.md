# Fleet Architecture Search — Measured Results

Model: `workers-ai/@cf/deepseek-ai/deepseek-v4.1-flash-1017` on Cloudflare Customer 0.

| Shape | Seats | Passed | Makespan | Seat p50 | Seat p95 | Cold start p50 / p95 | Retries | Container-s | AI USD | Projected Infra USD |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| isolate-agents | 1 | 1/1 | 61.8 s | 61.8 s | 61.8 s | — | 0 | 0.0 s (0.0 s/ok) | $0.0150 | $0.00010 |
| tiered-pull-fleet | 1 | 1/1 | 64.7 s | 64.7 s | 64.7 s | — | 0 | 6.2 s (6.2 s/ok) | $0.0125 | $0.00015 |
| container-per-thread | 1 | 1/1 | 124.2 s | 124.2 s | 124.2 s | — | 0 | 124.2 s (124.2 s/ok) | $0.0057 | $0.00116 |
| shared-container | 1 | 1/1 | 143.2 s | 143.2 s | 143.2 s | — | 0 | 143.2 s (143.2 s/ok) | $0.0086 | $0.00134 |
| pull-fleet | 1 | 1/1 | 143.6 s | 143.6 s | 143.6 s | — | 0 | 141.1 s (141.1 s/ok) | $0.0078 | $0.00132 |
| tiered-fleet | 1 | 0/1 | 187.1 s | 187.1 s | 187.1 s | — | 0 | 0.0 s (—/ok) | $0.0115 | $0.00029 |
| tiered-pull-fleet | 10 | 9/10 | 250.3 s | 156.6 s | 250.3 s | 0.72 s / 1.27 s (n=6) | 6 | 9.1 s (1.0 s/ok) | $0.0827 | $0.00251 |
| pull-fleet | 10 | 7/10 | 383.5 s | 213.4 s | 383.5 s | 0.68 s / 0.97 s (n=3) | 0 | 679.2 s (97.0 s/ok) | $0.0832 | $0.00897 |
| container-per-thread | 10 | 7/10 | 511.0 s | 346.3 s | 511.0 s | 0.61 s / 0.61 s (n=1) | 0 | 3545.0 s (506.4 s/ok) | $0.0696 | $0.03312 |
| shared-container | 10 | 3/10 | 312.6 s | 121.2 s | 312.6 s | — | 0 | 312.6 s (104.2 s/ok) | $0.0652 | $0.00503 |
| isolate-agents | 10 | 2/10 | 64.4 s | 26.7 s | 64.4 s | — | 0 | 0.0 s (0.0 s/ok) | $0.0286 | $0.00058 |
| tiered-fleet | 10 | 1/10 | 307.0 s | 22.2 s | 307.0 s | — | 0 | 11.1 s (11.1 s/ok) | $0.0491 | $0.00113 |

## Container Cold-Start Distribution (10-seat runs)

| Shape | Boots (n) | p50 | p95 | Max | Samples |
|---|---:|---:|---:|---:|---|
| container-per-thread | 1 | 0.61 s | 0.61 s | 0.61 s | 0.61s |
| pull-fleet | 3 | 0.68 s | 0.97 s | 0.97 s | 0.66s, 0.68s, 0.97s |
| tiered-pull-fleet | 6 | 0.72 s | 1.27 s | 1.27 s | 0.49s, 0.52s, 0.72s, 1.16s, 1.22s, 1.27s |

## Failed-Task List (10-seat runs)

| Shape | Failed | Tasks & Reasons |
|---|---:|---|
| container-per-thread | 3/10 | `business-days` (POST /run?agent=fl-1-business-days-213b kept failing: Error: request timed out), `cart-merge` (POST /run?agent=fl-7-cart-merge-cc46 kept failing: Error: request timed out), `csv-parse` (POST /run?agent=fl-8-csv-parse-4208 kept failing: Error: request timed out) |
| isolate-agents | 8/10 | `cart-merge` (unanswered: model_error), `csv-parse` (unanswered: model_error), `money-words` (unanswered: model_error), `sku-glob` (unanswered: model_error), `business-days` (unanswered: model_error), `csv-parse` (unanswered: model_error), `money-words` (unanswered: model_error), `sku-glob` (unanswered: model_error) |
| pull-fleet | 3/10 | `csv-parse` (unanswered: model_error), `money-words` (unanswered: model_error), `sku-glob` (POST /fleet/submit?agent=fl-10-sku-glob-cde5 HTTP 409: {"ok":false,"reason":"duplicate-agent"}) |
| shared-container | 7/10 | `business-days` (unanswered: model_error), `cart-merge` (unanswered: model_error), `csv-parse` (unanswered: model_error), `money-words` (unanswered: model_error), `cart-merge` (unanswered: model_error), `money-words` (unanswered: model_error), `sku-glob` (unanswered: model_error) |
| tiered-fleet | 9/10 | `business-days` (unanswered: model_error), `cart-merge` (unanswered: model_error), `csv-parse` (hidden 0/1), `money-words` (unanswered: model_error), `sku-glob` (unanswered: model_error), `business-days` (unanswered: model_error), `csv-parse` (unanswered: model_error), `money-words` (unanswered: model_error), `sku-glob` (unanswered: model_error) |
| tiered-pull-fleet | 1/10 | `sku-glob` (unanswered: model_error) |

## 4-Line Spend Ledger

- **Orchestrator:** $0.0000 reported + 332 unpriced turns (245747 out tokens; `unknownSpend=true`)
- **Builders (assay relay):** $0.2383 across 4 seats
- **Judges (odds/clef & clef-flash):** $0.000688 across 24 items
- **Benchmark (Customer 0):** $0.4951 ($0.4394 AI + $0.05568 projected infra)

## Pareto Frontiers (100% pass)

- **1 seat (100% pass):** container-per-thread, isolate-agents, tiered-pull-fleet
- **10 seats (100% pass):** none
- **10 seats (pass-rate × cost × makespan tradeoff):** isolate-agents (2/10, $0.0146/ok, 64s), tiered-pull-fleet (9/10, $0.0095/ok, 250s)
