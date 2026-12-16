#!/usr/bin/env node
// Zero-dependency build for the "Advertise with us" pages (Node 18+).
//
//   node build.mjs            build + validate, list remaining placeholders
//   node build.mjs --strict   same, but FAIL if any placeholder remains (use before go-live)
//   node build.mjs --preview  test copy for GitHub Pages etc. → preview/ (noindex, root index.html
//                             redirects to the prototype). dist/ is not touched.
//
// Output:
//   dist/deccanherald/advertise-with-us.html   standalone production page
//   dist/prajavani/advertise-with-us.html      standalone production page
//   dist/prototype/index.html                  review shell with DH | PV toggle (not for production)

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage } from './src/template.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const STRICT = process.argv.includes('--strict');
const PREVIEW = process.argv.includes('--preview');
const OUT = PREVIEW ? 'preview' : 'dist';
const ROBOTS_RE = /<meta name="robots" content="[^"]*">/;
const BRANDS = ['dh', 'pv'];
const YEAR = new Date().getFullYear();

const c = { red: (s) => `\x1b[31m${s}\x1b[0m`, yel: (s) => `\x1b[33m${s}\x1b[0m`, grn: (s) => `\x1b[32m${s}\x1b[0m`, dim: (s) => `\x1b[2m${s}\x1b[0m`, b: (s) => `\x1b[1m${s}\x1b[0m` };

const css = await readFile(join(ROOT, 'src/styles.css'), 'utf8');
const js = await readFile(join(ROOT, 'src/script.js'), 'utf8');

let failed = false;
const built = [];

for (const key of BRANDS) {
  const raw = await readFile(join(ROOT, `content/${key}.json`), 'utf8');
  const founding = JSON.parse(raw).brand.foundingYear;
  const content = JSON.parse(raw.replaceAll('{{years}}', String(YEAR - founding)));
  let html = renderPage(content, { css, js, year: YEAR });
  if (PREVIEW) {
    if (!ROBOTS_RE.test(html)) throw new Error('robots meta not found; cannot mark preview as noindex');
    html = html.replace(ROBOTS_RE, '<meta name="robots" content="noindex, nofollow">');
  }
  const outRel = `${content.brand.outDir}/advertise-with-us.html`;
  const out = join(ROOT, OUT, outRel);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html, 'utf8');

  const { errors, warnings } = validate(html, content);
  const ph = placeholderReport(html);
  built.push({ key, name: content.brand.name, outRel, bytes: Buffer.byteLength(html), errors, warnings, ph });
  if (errors.length || (STRICT && ph.total)) failed = true;
}

await writePrototype(built);
if (PREVIEW) await writePreviewRoot();

/* ---------- report ---------- */
for (const r of built) {
  console.log(`\n${c.b(r.name)}  →  ${OUT}/${r.outRel}  ${c.dim(`(${(r.bytes / 1024).toFixed(1)} KB)`)}`);
  if (!r.errors.length) console.log(c.grn('  ✓ SEO / structure checks passed'));
  r.errors.forEach((e) => console.log(c.red(`  ✗ ${e}`)));
  r.warnings.forEach((w) => console.log(c.yel(`  ! ${w}`)));
  if (r.ph.total) {
    console.log(c.yel(`  Placeholders still to fill: ${r.ph.total} occurrence(s), ${r.ph.keys.length} key(s)`));
    console.log(c.dim('    ' + r.ph.keys.map(([k, n]) => (n > 1 ? `${k}×${n}` : k)).join(', ')));
  } else {
    console.log(c.grn('  ✓ No placeholders left'));
  }
}
if (PREVIEW) console.log(c.yel(`\nPreview build: pages marked noindex, written to ${OUT}/ (not for the CMS).`));
console.log(`\nPrototype: ${OUT}/prototype/index.html  ${c.dim('(run `node serve.mjs` to preview)')}`);
if (failed) {
  console.log(c.red(STRICT ? '\nBuild failed (strict mode: errors or placeholders remain).' : '\nBuild failed.'));
  process.exit(1);
}
console.log(c.grn('\nBuild OK.'));

/* ---------- validation ---------- */
function validate(html, content) {
  const errors = [];
  const warnings = [];
  const isKn = content.brand.lang.startsWith('kn');

  const h1s = html.match(/<h1[\s>]/g) || [];
  if (h1s.length !== 1) errors.push(`Expected exactly 1 <h1>, found ${h1s.length}`);

  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
  if (!title) errors.push('Missing <title>');
  else if (!isKn && title.length > 60) errors.push(`<title> is ${title.length} chars (max 60)`);
  else if (isKn && title.length > 70) warnings.push(`<title> is ${title.length} code units (Kannada: keep it short; Google truncates by pixel width)`);

  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (!desc) errors.push('Missing meta description');
  else if (!isKn && (desc.length < 70 || desc.length > 160)) errors.push(`Meta description is ${desc.length} chars (aim 70–160)`);
  else if (isKn && desc.length > 170) warnings.push(`Meta description is ${desc.length} code units (Kannada: keep it under ~160)`);

  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canon) errors.push('Missing canonical');
  else if (canon !== content.brand.pageUrl) errors.push(`Canonical ${canon} ≠ pageUrl ${content.brand.pageUrl}`);
  if (!/^https:\/\//.test(canon || '')) errors.push('Canonical must be an absolute https URL');

  if (!/<html lang="[a-z]{2}/.test(html)) errors.push('Missing <html lang>');
  for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) {
    if (!html.includes(`property="${p}"`)) errors.push(`Missing ${p}`);
  }

  (html.match(/<img\b[^>]*>/g) || []).forEach((tag) => {
    if (!/\salt="/.test(tag)) errors.push(`<img> without alt: ${tag.slice(0, 80)}…`);
    if (!/\swidth="/.test(tag) || !/\sheight="/.test(tag)) warnings.push('<img> without width/height (CLS risk)');
  });

  // JSON-LD parses and FAQ schema mirrors the visible FAQ
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ld) errors.push('Missing JSON-LD');
  else {
    try {
      const data = JSON.parse(ld[1]);
      const graph = data['@graph'] || [];
      const types = graph.map((n) => n['@type']);
      for (const t of ['NewsMediaOrganization', 'WebPage', 'BreadcrumbList', 'FAQPage']) {
        if (!types.includes(t)) errors.push(`JSON-LD missing ${t}`);
      }
      const faq = graph.find((n) => n['@type'] === 'FAQPage');
      const visible = (html.match(/<details class="faq-item">/g) || []).length;
      if (faq && faq.mainEntity.length !== visible) errors.push(`FAQ schema has ${faq.mainEntity.length} Qs, page shows ${visible}`);
      const org = graph.find((n) => n['@type'] === 'NewsMediaOrganization');
      if (org && !org.sameAs) warnings.push('JSON-LD: add official social profile URLs to brand.sameAs');
    } catch (e) {
      errors.push(`JSON-LD does not parse: ${e.message}`);
    }
  }

  // unique ids + in-page anchors resolve + labels point at real controls
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) errors.push(`Duplicate ids: ${[...new Set(dup)].join(', ')}`);
  const idSet = new Set(ids);
  [...html.matchAll(/href="#([^"]+)"/g)].forEach((m) => {
    if (!idSet.has(m[1])) errors.push(`Broken in-page link #${m[1]}`);
  });
  [...html.matchAll(/<label for="([^"]+)"/g)].forEach((m) => {
    if (!idSet.has(m[1])) errors.push(`<label for="${m[1]}"> has no matching control`);
  });

  // heading levels should not skip (h2 → h4)
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] - levels[i - 1] > 1) {
      warnings.push(`Heading level jumps h${levels[i - 1]} → h${levels[i]}`);
      break;
    }
  }

  // every content section (all but the hero) opens with a sticky heading bar holding its H2
  for (const m of html.matchAll(/<section id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
    const first = m[2].trimStart();
    if (!first.startsWith('<div class="section-bar"')) errors.push(`#${m[1]} does not start with a .section-bar`);
    else if (!new RegExp(`<h2 id="${m[1]}-title">`).test(first.slice(0, 600))) errors.push(`#${m[1]} bar has no <h2 id="${m[1]}-title">`);
  }

  // leftover template tokens
  if (/\{\{(?!ph:)[^}]*\}\}/.test(html)) errors.push('Unrendered {{token}} found in output');

  return { errors, warnings };
}

function placeholderReport(html) {
  const counts = new Map();
  for (const m of html.matchAll(/data-ph="([^"]+)"/g)) counts.set(m[1], (counts.get(m[1]) || 0) + 1);
  // dummy values that live in attributes / JSON-LD rather than visible spans
  const head = html.slice(0, html.indexOf('<body'));
  const headDummies = (head.match(/example\.com|00000/g) || []).length;
  if (headDummies) counts.set('head-meta-and-schema (logo, og:image, contact)', headDummies);
  const keys = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const total = keys.reduce((s, [, n]) => s + n, 0);
  return { keys, total };
}

/* ---------- prototype shell ---------- */
async function writePrototype(pages) {
  const dh = pages.find((p) => p.key === 'dh');
  const pv = pages.find((p) => p.key === 'pv');
  const shell = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Prototype · Advertise with us · DH / Prajavani</title>
<style>
  :root { --bar: #151412; --ink: #F4F1EA; --muted: #A39D92; --dh: #007D94; --pv: #B82831; }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; background: #2A2825; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; padding: 10px 16px; background: var(--bar); color: var(--ink); font-size: 14px; }
  .bar strong { font-weight: 600; }
  .bar .tag { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); border: 1px solid #3A3733; border-radius: 999px; padding: 3px 8px; }
  .seg { display: inline-flex; background: #24221F; border: 1px solid #3A3733; border-radius: 999px; padding: 3px; }
  .seg button { all: unset; cursor: pointer; padding: 6px 14px; border-radius: 999px; color: var(--muted); font-weight: 600; }
  .seg button[aria-pressed="true"] { color: #fff; }
  .seg.brands button[data-brand="dh"][aria-pressed="true"] { background: var(--dh); }
  .seg.brands button[data-brand="pv"][aria-pressed="true"] { background: var(--pv); }
  .seg.vp button[aria-pressed="true"] { background: #4A4640; }
  .seg button:focus-visible { outline: 2px solid #E8B04B; outline-offset: 2px; }
  .spacer { flex: 1; }
  .bar a { color: var(--ink); }
  .ph-toggle { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px 6px 8px; border: 1px solid #3A3733; border-radius: 999px; background: #24221F; color: var(--muted); font-weight: 600; }
  .ph-toggle .sw { position: relative; width: 30px; height: 18px; border-radius: 999px; background: #4A4640; transition: background-color .2s; flex: none; }
  .ph-toggle .sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: transform .2s; }
  .ph-toggle[aria-pressed="true"] { color: #fff; }
  .ph-toggle[aria-pressed="true"] .sw { background: #C9A400; }
  .ph-toggle[aria-pressed="true"] .sw::after { transform: translateX(12px); }
  .ph-toggle i { display: inline-block; width: 14px; height: 10px; background: #FFF1A8; outline: 1px dashed #B39200; }
  .ph-toggle[aria-pressed="false"] i { background: transparent; outline-color: #6A655C; }
  .ph-toggle:focus-visible { outline: 2px solid #E8B04B; outline-offset: 2px; }
  .stage { display: flex; justify-content: center; padding: 0; height: calc(100% - 56px); }
  iframe { border: 0; width: 100%; height: 100%; background: #fff; transition: width .3s; }
  .stage.is-framed { padding: 20px 0; }
  .stage.is-framed iframe { border-radius: 14px; box-shadow: 0 20px 60px rgba(0,0,0,.45); }
  @media (max-width: 700px) { .bar .tag, .ph-toggle .lbl-long { display: none; } }
</style>
</head>
<body>
<div class="bar" role="toolbar" aria-label="Prototype controls">
  <strong>Advertise with us</strong><span class="tag">Prototype</span>
  <div class="seg brands" role="group" aria-label="Brand">
    <button type="button" data-brand="dh" aria-pressed="true">Deccan Herald</button>
    <button type="button" data-brand="pv" aria-pressed="false" lang="kn">ಪ್ರಜಾವಾಣಿ</button>
  </div>
  <div class="seg vp" role="group" aria-label="Viewport">
    <button type="button" data-vp="100%" aria-pressed="true">Desktop</button>
    <button type="button" data-vp="820px" aria-pressed="false">Tablet</button>
    <button type="button" data-vp="390px" aria-pressed="false">Mobile</button>
  </div>
  <button type="button" class="ph-toggle" id="ph-toggle" aria-pressed="true" title="Show or hide the yellow marker on placeholder text"><span class="sw" aria-hidden="true"></span><i aria-hidden="true"></i> Highlight<span class="lbl-long">&nbsp;placeholders</span></button>
  <span class="spacer"></span>
  <a id="open" href="../${dh.outRel}" target="_blank" rel="noopener">Open page ↗</a>
</div>
<div class="stage" id="stage"><iframe id="frame" title="Page preview" src="../${dh.outRel}"></iframe></div>
<script>
  var PAGES = { dh: '../${dh.outRel}', pv: '../${pv.outRel}' };
  var frame = document.getElementById('frame');
  var open = document.getElementById('open');
  var stage = document.getElementById('stage');
  var phBtn = document.getElementById('ph-toggle');
  var phOn = true;
  try { phOn = localStorage.getItem('adv-proto-ph') !== 'off'; } catch (e) {}
  var brand = 'dh';
  function pageUrl(b) { return PAGES[b] + (phOn ? '' : '?ph=off'); }
  function setPh(on) {
    phOn = on;
    phBtn.setAttribute('aria-pressed', String(on));
    open.href = pageUrl(brand);
    try { localStorage.setItem('adv-proto-ph', on ? 'on' : 'off'); } catch (e) {}
    // live switch inside the page, no reload (works when both are served from the same site)
    try { frame.contentWindow.postMessage({ type: 'adv-ph', on: on }, '*'); } catch (e) {}
  }
  phBtn.addEventListener('click', function () { setPh(!phOn); });
  // a newly loaded page gets the current state too
  frame.addEventListener('load', function () {
    try { frame.contentWindow.postMessage({ type: 'adv-ph', on: phOn }, '*'); } catch (e) {}
  });
  function setBrand(b) {
    if (!PAGES[b]) b = 'dh';
    brand = b;
    frame.src = pageUrl(b);
    open.href = pageUrl(b);
    document.querySelectorAll('[data-brand]').forEach(function (el) { el.setAttribute('aria-pressed', String(el.dataset.brand === b)); });
    try { localStorage.setItem('adv-proto-brand', b); } catch (e) {}
    if (location.hash !== '#' + b) history.replaceState(null, '', '#' + b);
  }
  function setVp(w) {
    frame.style.width = w;
    stage.classList.toggle('is-framed', w !== '100%');
    document.querySelectorAll('[data-vp]').forEach(function (el) { el.setAttribute('aria-pressed', String(el.dataset.vp === w)); });
  }
  document.querySelectorAll('[data-brand]').forEach(function (el) { el.addEventListener('click', function () { setBrand(el.dataset.brand); }); });
  document.querySelectorAll('[data-vp]').forEach(function (el) { el.addEventListener('click', function () { setVp(el.dataset.vp); }); });
  var initial = location.hash.slice(1);
  if (!PAGES[initial]) { try { initial = localStorage.getItem('adv-proto-brand'); } catch (e) {} }
  phBtn.setAttribute('aria-pressed', String(phOn));
  setBrand(initial || 'dh');
</script>
</body>
</html>
`;
  const out = join(ROOT, OUT, 'prototype/index.html');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, shell, 'utf8');
}

/* ---------- preview root: send visitors to the prototype ---------- */
async function writePreviewRoot() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="refresh" content="0; url=prototype/">
<title>Advertise with us · preview</title>
</head>
<body>
<p><a href="prototype/">Open the prototype</a> · <a href="deccanherald/advertise-with-us.html">Deccan Herald page</a> · <a href="prajavani/advertise-with-us.html">Prajavani page</a></p>
</body>
</html>
`;
  await writeFile(join(ROOT, OUT, 'index.html'), html, 'utf8');
}
