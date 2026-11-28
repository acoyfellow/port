import type { Entry } from '../../shared/entry';
import { entryDiagram, entryThumbnail } from '../../shared/entry-diagram';
import { shapeInstallOf } from '../../shared/shape-installs';
import { html, raw } from './html';
import type { Viewer } from './layout';
import { AI_COST_NOTE, badge, cents, linkButton, page, pageHead, postButton } from './parts';

const PRODUCT_LABEL: Record<Entry['parts'][number]['product'], string> = {
  worker: 'Worker',
  'durable-object': 'Durable Object',
  'worker-loader': 'Worker Loader',
  container: 'Container',
  'workers-ai': 'Workers AI',
  'ai-gateway': 'AI Gateway',
  kv: 'KV',
  d1: 'D1',
  vectorize: 'Vectorize',
  r2: 'R2',
  queue: 'Queues',
  workflow: 'Workflows',
  browser: 'Browser Rendering',
  access: 'Access',
  external: 'Outside Cloudflare',
};

const products = (entry: Entry) => [...new Set(entry.parts.map((part) => PRODUCT_LABEL[part.product]))];

export const entryHref = (entry: Entry) => `/d/${entry.slug}`;

export const entryCard = (entry: Entry) =>
  html`<a class="card entry" href="${entryHref(entry)}" data-entry="${entry.slug}"><div class="thumb" data-thumb>${raw(entryThumbnail(entry))}</div><div class="entry-top"><div class="entry-icon" aria-hidden="true">${entry.mark}</div><h2>${entry.name}</h2></div><p class="shape">${entry.shape}</p><p>${entry.oneLine}</p><div class="chips">${products(
    entry,
  ).map((label) => html`<span class="chip">${label}</span>`)}</div></a>`;

const list = (title: string, items: readonly string[]) =>
  items.length === 0
    ? ''
    : html`<section class="card"><h2>${title}</h2><ul class="muted">${items.map((item) => html`<li>${item}</li>`)}</ul></section>`;

const REPO = 'https://github.com/acoyfellow/port/blob/main';

const PI_TECH =
  'Every shape runs the same agent: stock Pi (pi-durable 1.4.0) inside a Durable Object. Pi owns the loop, the built-in tools (read, write, edit, bash, grep, find, ls) and the cost count. Its session lives in the Durable Object’s SQLite, so a restart mid-task picks up where it stopped. Model calls go through your AI Gateway to Workers AI. Only the place the tools run changes from shape to shape.';

const piSection = (entry: Entry) => {
  const receipt = entry.build;
  return html`<section class="card build pi-tech"><div class="pi-head"><a href="https://pi.dev" class="pi-mark" aria-label="Pi"><img src="/pi-logo.svg" alt="Pi logo" width="40" height="40"></a><h2>Runs on <a href="https://pi.dev">Pi</a></h2></div><p>${PI_TECH}</p>${
    entry.tools === undefined ? '' : html`<p><strong>Where the tools run here:</strong> ${entry.tools}</p>`
  }${
    receipt === undefined
      ? html`<p class="muted">No Pi run is recorded for this shape yet.</p>`
      : html`<p>${`Last run: Pi ${receipt.task}. ${receipt.infrastructure}`}</p><dl><div><dt>AI cost / run</dt><dd>${cents(receipt.usd)} <span class="muted">($${receipt.usd.toFixed(4)})</span></dd></div><div><dt>Tokens</dt><dd>${receipt.tokens.toLocaleString('en-US')}</dd></div><div><dt>Time</dt><dd>${receipt.seconds} s</dd></div><div><dt>Restart mid-task</dt><dd>${receipt.resumed ? 'resumed' : 'did not resume'}</dd></div></dl><p class="cost-note">${AI_COST_NOTE}</p><p class="muted">Run on <code>${receipt.on}</code>, then torn down. <a href="${REPO}/shapes/${entry.slug}">Source</a> · <a href="${REPO}/proof/pi/${entry.slug}.json">Receipt</a></p>`
  }</section>`;
};

const fleetBenchSection = (entry: Entry) => {
  const bench = entry.fleetBench;
  if (bench === undefined) return '';
  const ten = bench.tenSeats;
  const one = bench.oneSeat;
  return html`<section class="card build"><h2>Fleet benchmark ${
    bench.onPareto10 ? badge('ok', '10-seat Pareto') : badge('plain', 'Measured')
  }</h2><p class="muted" style="margin:4px 0 10px">Measured on Customer 0 using <code>${bench.model}</code> on <code>${bench.on}</code>. Every sweep left 0 resources behind. <a href="/benchmarks">Compare all 6 architectures →</a></p><dl>${
    ten === undefined
      ? ''
      : html`<div><dt>10-seat passed</dt><dd>${ten.passed}/${ten.attempted}</dd></div><div><dt>10-seat makespan</dt><dd>${ten.makespanSeconds} s</dd></div><div><dt>10-seat container-s</dt><dd>${ten.containerSeconds} s</dd></div><div><dt>Total / accepted</dt><dd>${
          ten.totalUsdPerOk === null ? '—' : cents(ten.totalUsdPerOk)
        }</dd></div>`
  }${
    one === undefined
      ? ''
      : html`<div><dt>1-seat baseline</dt><dd>${one.passed}/${one.attempted} in ${one.makespanSeconds} s (${one.containerSeconds} container-s)</dd></div>`
  }</dl></section>`;
};

const installAction = (entry: Entry, viewer: Viewer) =>
  shapeInstallOf(entry.slug) === undefined
    ? ''
    : viewer === null
      ? linkButton(`/sign-in?next=/d/${entry.slug}`, { label: 'Sign in to install' })
      : postButton(`/installs/shapes/${entry.slug}`, {
          label: 'Install on my account',
          busy: 'Installing… up to 2 minutes',
        });

const sourceLinks = (entry: Entry) =>
  entry.links === undefined || entry.links.length === 0
    ? ''
    : html`<nav class="source-links" aria-label="Original source"><span>Original:</span>${entry.links.map(
        (link) => html`<a href="${link.href}" rel="noopener">${link.label} ↗</a>`,
      )}</nav>`;

export const entryPage = (viewer: Viewer, entry: Entry) =>
  page({
    title: entry.name,
    description: entry.oneLine,
    path: `/d/${entry.slug}`,
    ogImage: entry.fleetBench === undefined ? '/brand/og.png' : '/brand/og-benchmarks.png',
    viewer,
    section: 'home',
    crumbs: [{ label: 'Directory', href: '/' }, { label: entry.name }],
    body: html`${pageHead(entry.name, entry.oneLine, installAction(entry, viewer))}${sourceLinks(entry)}<div class="stack">${fleetBenchSection(entry)}${piSection(entry)}<figure class="card diagram"><figcaption>${entry.shape}</figcaption>${raw(
      entryDiagram(entry),
    )}</figure><div class="grid">${list('Strengths', entry.strengths)}${list('Limits', entry.limits)}<section class="card"><h2>Parts</h2><ul class="muted">${entry.parts.map(
      (part) => html`<li><strong>${part.label}</strong> · ${part.detail}</li>`,
    )}</ul></section></div>${
      entry.build === undefined
        ? html`<div class="grid"><section class="card"><h2>Install ${badge(
            entry.install.status === 'ready' ? 'ok' : 'plain',
            entry.install.status === 'ready'
              ? 'Ready'
              : entry.install.status === 'planned'
                ? 'Planned'
                : 'Not planned',
          )}</h2><p class="muted">${entry.install.plan}</p></section><section class="card"><h2>Eval</h2><p class="muted">${entry.evalPlan}</p></section></div>`
        : ''
    }<p class="muted">This shape was first seen in <code>${entry.source}</code>. port builds its own copy on stock Pi.</p></div>`,
  });
