import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const tmpDir = join(root, '.tmp', 'og');
mkdirSync(tmpDir, { recursive: true });

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const blueprintB64 = readFileSync(join(root, 'static', 'blueprint.jpg')).toString('base64');
const faviconSvg = readFileSync(join(root, 'static', 'brand', 'favicon.svg'), 'utf8');

const reportPath = join(root, 'proof', 'fleet-search', 'report.json');
const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : null;

const runOf = (slug, seats) => report?.runs?.find((r) => r.slug === slug && r.seats === seats);
const passedOf = (run) => (run ? run.trials.filter((t) => t.passed === true).length : 0);
const centsOf = (run) => {
  if (!run) return '0.9¢';
  const ok = passedOf(run);
  if (ok === 0) return '—';
  const c = ((run.aiUsd + run.projectedInfraUsd) / ok) * 100;
  return c < 10 ? `${c.toFixed(1)}¢` : `${Math.round(c)}¢`;
};

const tp10 = runOf('tiered-pull-fleet', 10);
const pf10 = runOf('pull-fleet', 10);
const iso1 = runOf('isolate-agents', 1);
const tpPassed = tp10 ? `${passedOf(tp10)}/${tp10.trials.length}` : '8/10';
const tpCost = centsOf(tp10);
const tpBox = tp10 ? `${Math.round(tp10.containerSeconds)}s` : '107s';
const pfPassed = pf10 ? `${passedOf(pf10)}/${pf10.trials.length}` : '9/10';
const isoSec = iso1 ? `${Math.round(iso1.makespanMs / 1000)}s` : '62s';

const shell = (body) => `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; }
  .canvas {
    position: relative;
    width: 1200px;
    height: 630px;
    padding: 52px 60px;
    background: #1e1446;
    color: #e4dcff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    isolation: isolate;
  }
  .canvas::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: url('data:image/jpeg;base64,${blueprintB64}') center / 720px auto repeat;
    opacity: 0.22;
    mix-blend-mode: soft-light;
  }
  .canvas::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      radial-gradient(110% 90% at 88% 0%, rgba(124, 92, 255, 0.42), transparent 56%),
      linear-gradient(180deg, rgba(20, 12, 50, 0.14), rgba(20, 12, 50, 0.88));
  }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: inline-flex; align-items: center; gap: 14px; font-size: 26px; font-weight: 700; color: #fff; letter-spacing: -0.02em; }
  .brand svg { width: 34px; height: 34px; display: block; }
  .tag {
    display: inline-block;
    font: 600 14px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #a593ff;
    border: 1px solid rgba(165, 147, 255, 0.5);
    padding: 9px 14px;
    border-radius: 6px;
  }
  h1 { color: #fff; font-size: 54px; line-height: 1.08; letter-spacing: -0.028em; max-width: 980px; font-weight: 700; }
  .lead { color: #c4b8f5; font-size: 24px; line-height: 1.38; max-width: 920px; margin-top: 14px; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 10px; }
  .box {
    border: 1px solid rgba(228, 220, 255, 0.24);
    border-radius: 14px;
    background: rgba(20, 12, 50, 0.62);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .num { font: 600 13px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: #a593ff; letter-spacing: 0.1em; text-transform: uppercase; }
  .big { font: 700 44px/1.05 ui-monospace, SFMono-Regular, Menlo, monospace; color: #fff; letter-spacing: -0.02em; margin-top: 4px; }
  .sub { font-size: 17px; color: #e4dcff; font-weight: 600; }
  .meta { font-size: 14px; color: #b3a5ec; }
  .foot { display: flex; align-items: center; justify-content: space-between; font: 500 16px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: #b3a5ec; padding-top: 8px; border-top: 1px dashed rgba(228, 220, 255, 0.22); }
</style>
</head>
<body>${body}</body>
</html>`;

const render = (name, htmlDoc) => {
  const htmlPath = join(tmpDir, `${name}.html`);
  const outPath = join(root, 'static', 'brand', `${name}.png`);
  writeFileSync(htmlPath, htmlDoc);
  execFileSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1200,630',
      `--screenshot=${outPath}`,
      `file://${htmlPath}`,
    ],
    { stdio: 'pipe' },
  );
  console.log(`rendered ${outPath}`);
};

render(
  'og',
  shell(`<div class="canvas">
    <div class="top">
      <div class="brand">${faviconSvg}<span>port</span></div>
      <span class="tag">Agent infra on Cloudflare</span>
    </div>
    <div>
      <h1>26 ways to run a coding agent on your own Cloudflare account.</h1>
      <p class="lead">Real code, hidden-test benchmarks, and one-click deploy with clean teardown. Everything runs on your account and your bill.</p>
    </div>
    <div class="cards">
      <div class="box">
        <span class="num">01 · Compare</span>
        <div class="big">26</div>
        <div class="sub">Measured architectures</div>
        <div class="meta">Isolates, Durable Objects, Containers, Workflows</div>
      </div>
      <div class="box">
        <span class="num">02 · 10-Seat Fleet</span>
        <div class="big">${tpCost}</div>
        <div class="sub">Best cost / finished task</div>
        <div class="meta">tiered-pull-fleet · ${tpPassed} passed · ${tpBox} box time</div>
      </div>
      <div class="box">
        <span class="num">03 · Deploy</span>
        <div class="big">0 left</div>
        <div class="sub">Verified clean teardown</div>
        <div class="meta">Sign in with Cloudflare · keep or delete anytime</div>
      </div>
    </div>
    <div class="foot">
      <span>port.customer0.dev</span>
      <span>stock Pi · Workers AI · AI Gateway</span>
    </div>
  </div>`),
);

render(
  'og-benchmarks',
  shell(`<div class="canvas">
    <div class="top">
      <div class="brand">${faviconSvg}<span>port</span></div>
      <span class="tag">10-Seat Fleet Benchmarks</span>
    </div>
    <div>
      <h1>We ran 6 agent setups with 10 agents at once on Cloudflare.</h1>
      <p class="lead">Unthrottled bursts lost 50–80% of runs to rate limits. Putting a 3-wide pull queue over Worker isolates beat every baseline.</p>
    </div>
    <div class="cards">
      <div class="box">
        <span class="num">01 · Overall winner</span>
        <div class="big">${tpPassed}</div>
        <div class="sub">Tiered pull-queue fleet</div>
        <div class="meta">${tpCost}/task · ${tpBox} container-s · auto-retry + lazy Linux</div>
      </div>
      <div class="box">
        <span class="num">02 · Full Linux always on</span>
        <div class="big">${pfPassed}</div>
        <div class="sub">Pull-queue warm vessels</div>
        <div class="meta">3 warm containers · weighted pull queue</div>
      </div>
      <div class="box">
        <span class="num">03 · Fastest single task</span>
        <div class="big">${isoSec}</div>
        <div class="sub">Isolate-only agents</div>
        <div class="meta">0 containers · instant Worker Loader startup</div>
      </div>
    </div>
    <div class="foot">
      <span>port.customer0.dev/benchmarks</span>
      <span>same stock Pi agent · hidden tests · 0 leftovers</span>
    </div>
  </div>`),
);
