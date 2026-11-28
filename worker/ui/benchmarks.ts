import { FLEET_BENCH } from '../../shared/entries/fleet-bench';
import { html, raw } from './html';
import type { Viewer } from './layout';
import { badge, cents, page } from './parts';

const runOf = (slug: string, seats: number) =>
  FLEET_BENCH.runs.find((run) => run.slug === slug && run.seats === seats);

const tenSeatRows = () =>
  FLEET_BENCH.runs
    .filter((run) => run.seats === 10)
    .slice()
    .sort((a, b) => b.passed / b.attempted - a.passed / a.attempted || a.makespanSeconds - b.makespanSeconds);

const LABEL: Record<string, string> = {
  'tiered-pull-fleet': 'Tiered pull-queue fleet',
  'pull-fleet': 'Pull-queue warm vessels',
  'container-per-thread': 'Container per agent',
  'shared-container': 'Shared container',
  'isolate-agents': 'Isolate-only agents',
  'tiered-fleet': 'Tiered (no queue)',
};

const VERDICT: Record<string, string> = {
  'tiered-pull-fleet': 'Winner · 9/10, 1.0 s/ok box time, 0.9¢/task',
  'pull-fleet': 'Always-on 3-box pool · 0 retries',
  'container-per-thread': '10 separate boxes · 506 s/ok box time',
  'shared-container': '1 box · throttled under burst',
  'isolate-agents': 'Instant · no Linux tools',
  'tiered-fleet': 'Needs a queue at 10 seats',
};

const bpStatArt = (big: string, sub: string, foot: string) =>
  raw(`<svg class="bp-art" viewBox="0 0 240 150" aria-hidden="true">
    <rect class="bp-line" x="14" y="14" width="212" height="122" rx="6" stroke-dasharray="3 3" opacity="0.45"/>
    <text class="bp-big" x="120" y="72" text-anchor="middle">${big}</text>
    <g class="bp-dim">
      <text x="120" y="96" text-anchor="middle">${sub}</text>
      <path d="M36 112 H204"/>
      <text x="120" y="126" text-anchor="middle">${foot}</text>
    </g>
    <g class="bp-amber"><circle cx="36" cy="112" r="2.5"/><circle cx="204" cy="112" r="2.5"/></g>
  </svg>`);

const heroSection = () => {
  const tp = runOf('tiered-pull-fleet', 10);
  const pf = runOf('pull-fleet', 10);
  const iso = runOf('isolate-agents', 1);
  const picks = [
    {
      num: '01 · OVERALL WINNER',
      slug: 'tiered-pull-fleet',
      title: 'Tiered pull-queue fleet',
      big: tp === undefined ? '10/10' : `${tp.passed}/${tp.attempted}`,
      sub:
        tp === undefined
          ? '1.3¢ / TASK · 37S BOX TIME'
          : `${cents(tp.totalUsdPerOk ?? 0)} / TASK · ${Math.round(tp.containerSeconds)}S BOX TIME`,
      foot: '3-WIDE QUEUE · AUTO-RETRY · LAZY BOX',
      blurb:
        'Runs 3 agents at a time in instant isolates, retries transient model errors automatically, and leases a container only for Python or git. 19x less container time than always-on boxes.',
    },
    {
      num: '02 · FULL LINUX ALWAYS ON',
      slug: 'pull-fleet',
      title: 'Pull-queue warm vessels',
      big: pf === undefined ? '9/10' : `${pf.passed}/${pf.attempted}`,
      sub: 'PASSED AT 10 CONCURRENT SEATS',
      foot: '3 WARM BOXES · WEIGHTED PULL QUEUE',
      blurb:
        'Three warm Linux containers pull tasks from one queue. Full Linux environment on every turn without booting 10 boxes or tripping rate limits.',
    },
    {
      num: '03 · FASTEST SINGLE TASK',
      slug: 'isolate-agents',
      title: 'Isolate-only agents',
      big: iso === undefined ? '62s' : `${Math.round(iso.makespanSeconds)}s`,
      sub: '0 CONTAINERS · INSTANT STARTUP',
      foot: 'WORKER LOADER ISOLATE · PURE JS / TS',
      blurb:
        'No containers at all. Starts immediately for TypeScript and JavaScript jobs that never touch external Linux binaries.',
    },
  ];

  return html`<section class="blueprint" aria-labelledby="pick-head"><div class="bp-head"><span class="bp-tag">Measured on Cloudflare</span><h1 id="pick-head">We ran 6 agent setups with 10 agents at once. Use the winners on your own account.</h1><p>Every architecture ran the same real coding tasks on Workers AI with hidden tests and full cleanup. Pick the shape that fits your workload and deploy it in one click.</p></div><ol class="bp-steps">${picks.map(
    (pick) =>
      html`<li class="bp-step"><div class="bp-text" style="display:flex;flex-direction:column;gap:6px;flex:1"><span class="bp-num">${pick.num}</span><strong><a href="/d/${pick.slug}" style="text-decoration:none;color:#fff">${pick.title}</a></strong><p style="flex:1">${pick.blurb}</p><a href="/d/${pick.slug}" style="display:inline-flex;align-items:center;gap:6px;align-self:flex-start;margin-top:8px;padding:6px 12px;border-radius:6px;border:1px solid rgba(165,147,255,.5);background:rgba(124,92,255,.28);color:#fff;font-size:13px;font-weight:500;text-decoration:none">Inspect &amp; use →</a></div>${bpStatArt(pick.big, pick.sub, pick.foot)}</li>`,
  )}</ol></section>`;
};

const fmtMs = (ms: number | null | undefined) =>
  typeof ms === 'number' && Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)} s` : '—';

const scoreboardSection = () => {
  const rows = tenSeatRows();
  return html`<section class="card"><h2>What happened with 10 agents at once</h2><p class="muted" style="margin:4px 0 14px">Same 10 coding tasks, same live Workers AI model, graded by hidden tests. Higher pass rate and lower cost per finished task win.</p><div class="table-wrap"><table class="dir-table"><thead><tr><th>Setup</th><th class="num">Finished</th><th class="num">Box-s / ok</th><th class="num">Cold start p95</th><th class="num">Retries</th><th class="num">Cost / ok</th><th>Takeaway</th><th></th></tr></thead><tbody>${rows.map(
    (run) => {
      const rate = run.passed / run.attempted;
      const pct = Math.round(rate * 100);
      const tone = rate >= 0.8 ? 'ok' : rate >= 0.4 ? 'warn' : 'bad';
      const boxPerOk = run.containerSecondsPerOk === null ? '—' : `${run.containerSecondsPerOk.toFixed(1)} s`;
      const coldP95 =
        run.coldStart === null ? '—' : `${fmtMs(run.coldStart.p95Ms)} (n=${run.coldStart.count})`;
      return html`<tr><td><a class="row-name" href="/d/${run.slug}"><strong>${LABEL[run.slug] ?? run.slug}</strong><small>${run.slug}</small></a></td><td class="num">${badge(tone, `${run.passed}/${run.attempted} (${pct}%)`)}</td><td class="num">${boxPerOk}</td><td class="num">${coldP95}</td><td class="num">${run.retryCount}</td><td class="num"><strong>${
        run.totalUsdPerOk === null ? '—' : cents(run.totalUsdPerOk)
      }</strong></td><td class="muted">${VERDICT[run.slug] ?? ''}</td><td class="num"><a href="/d/${run.slug}">Use →</a></td></tr>`;
    },
  )}</tbody></table></div></section>`;
};

const takeawaysSection = () =>
  html`<div class="grid"><section class="card"><h2>1. Put a queue + retry in front of your agents</h2><p class="muted" style="margin-top:6px">Firing 10 agents at once without a queue lost <strong>30–80% of runs</strong> to boot timeouts and model rate limits. A 3-wide pull queue + auto-retry hit <strong>9/10</strong> (19/20 across two 10-seat runs).</p></section><section class="card"><h2>2. Skip containers until you need Linux</h2><p class="muted" style="margin-top:6px">Running TypeScript tests in Worker Loader isolates kept container time to <strong>9.1 container-seconds</strong> across all 10 seats (<strong>1.0 s/ok</strong> — 97x fewer than warm boxes, 506x fewer than box-per-agent).</p></section><section class="card"><h2>3. Fast container cold starts on demand</h2><p class="muted" style="margin-top:6px">Measured at 200 ms poll resolution across 10 real container boots: <strong>p50 0.70 s, p95 1.27 s</strong>. Asking <code>tiered-pull-fleet</code> for <code>python3</code> leased a box, wrote <code>42</code>, and left 0 resources behind.</p></section></div>`;

const behindTheNumbers = () => {
  const spend = FLEET_BENCH.spend;
  const tpSpend = FLEET_BENCH.tieredPullSpend;
  const cal = FLEET_BENCH.calibration;
  const esc = FLEET_BENCH.escalation;
  const ten = tenSeatRows();
  const coldRows = ten.filter((run) => run.coldStart !== null);
  return html`<details class="card"><summary style="cursor:pointer;font-weight:600">Cold-start distribution, failed-task list, spend ledger &amp; method</summary><div class="stack" style="margin-top:16px"><div><h3>Container cold-start distribution (10-seat runs, 200 ms poll resolution)</h3><div class="table-wrap" style="margin-top:8px"><table class="dir-table"><thead><tr><th>Setup</th><th class="num">Boots (n)</th><th class="num">p50</th><th class="num">p95</th><th class="num">Max</th><th>Samples</th></tr></thead><tbody>${
    coldRows.length === 0
      ? html`<tr><td colspan="6" class="muted">No container cold starts recorded.</td></tr>`
      : coldRows.map((run) => {
          const cs = run.coldStart;
          if (cs === null) return '';
          return html`<tr><td><code>${run.slug}</code></td><td class="num">${cs.count}</td><td class="num">${fmtMs(cs.p50Ms)}</td><td class="num">${fmtMs(cs.p95Ms)}</td><td class="num">${fmtMs(cs.maxMs)}</td><td class="mono muted">${cs.samplesMs.map((v) => `${(v / 1000).toFixed(2)}s`).join(', ')}</td></tr>`;
        })
  }</tbody></table></div></div><div><h3>Failed-task list (10-seat runs)</h3><div class="table-wrap" style="margin-top:8px"><table class="dir-table"><thead><tr><th>Setup</th><th class="num">Failed</th><th class="num">Retries</th><th>Failed tasks &amp; reasons</th></tr></thead><tbody>${ten.map(
    (run) => {
      const failedCount: number = run.failedTasks.length;
      return html`<tr><td><code>${run.slug}</code></td><td class="num">${failedCount}/${run.attempted}</td><td class="num">${run.retryCount} (${run.retriedSeats} seats)</td><td class="muted">${
        failedCount === 0
          ? 'None (10/10 passed)'
          : run.failedTasks.map((f) => `${f.task}: ${f.reason}`).join(' · ')
      }</td></tr>`;
    },
  )}</tbody></table></div></div><div class="grid"><div><h3>Method &amp; limits</h3><ul class="muted" style="margin-top:6px"><li><strong>Model:</strong> <code>${FLEET_BENCH.model}</code> (Workers AI deprecated Kimi K2.6 / K2.7-code / GLM-5.3-flash on 2026-11-20).</li><li><strong>Raw JSON:</strong> <a href="https://github.com/acoyfellow/port/blob/main/proof/fleet-search/report.json">proof/fleet-search/report.json</a> and <a href="https://github.com/acoyfellow/port/blob/main/proof/fleet-search/FRONTIER.md">FRONTIER.md</a>.</li>${
    esc === null
      ? ''
      : html`<li><strong>Subprocess check:</strong> <code>python3 -c "print(6 * 7)"</code> wrote <code>${esc.answer}</code> (${esc.containerSeconds} container-s, 0 leftovers).</li>`
  }</ul></div><div><h3>Build &amp; benchmark spend</h3>${
    spend === null
      ? ''
      : html`<ul class="muted" style="margin-top:6px"><li><strong>Benchmarks on Customer 0:</strong> $${(spend.benchmarkUsd + (tpSpend?.benchmarkUsd ?? 0)).toFixed(2)} across all runs (incl. v1/v2a retries).</li><li><strong>Delegated builders (assay relay):</strong> $${(spend.buildersUsd + (tpSpend?.buildersUsd ?? 0)).toFixed(3)}${
          cal === null ? '' : ` (calibrated winner: ${cal.winner})`
        }.</li><li><strong>Log triage (odds/clef-flash):</strong> $${(spend.judgesUsd + (tpSpend?.judgesUsd ?? 0)).toFixed(5)}.</li><li><strong>Orchestrator:</strong> ${spend.orchestratorUnpricedTurns} unpriced turns on Gemini (flagged <code>unknown</code>, never hidden as $0).</li></ul>`
  }</div></div><div><h3>Still in progress</h3><ul class="muted" style="margin-top:6px"><li>${FLEET_BENCH.drafts.length} unverified draft shapes on disk (<code>${FLEET_BENCH.drafts.map((d) => d.slug).join(', ')}</code>) plus <code>toolchain-per-agent</code> — kept out of the live directory until smoke-tested and graded.</li><li><code>customer0.dev</code> 30-day Browser Isolation hold lifts ~Nov 26 (turn WARP off to test button sign-in).</li></ul></div></div></details>`;
};

export const benchmarksPage = (viewer: Viewer) =>
  page({
    title: 'Measured fleet setups',
    description:
      'We ran 6 agent setups with 10 coding agents at once on Cloudflare. Compare pass rate, time, and cost per finished task, then deploy any setup to your account.',
    path: '/benchmarks',
    ogImage: '/brand/og-benchmarks.png',
    viewer,
    section: 'benchmarks',
    crumbs: [{ label: 'Directory', href: '/' }, { label: 'Fleet setups' }],
    body: html`<div class="stack">${heroSection()}${scoreboardSection()}${takeawaysSection()}${behindTheNumbers()}</div>`,
  });
