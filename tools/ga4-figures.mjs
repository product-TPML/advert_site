// Pull the traffic figures used on the "Advertise with us" pages from GA4.
//
//   node tools/ga4-figures.mjs <service-account-key.json> [YYYY-MM]
//
// The month defaults to the last full calendar month. The key file is a Google
// service account key with read access to the properties below. Keep it out of
// git (.gitignore already ignores ga4api*.json): this repo is public.
//
// Every figure is for the WEBSITE only (GA4 platform = web): campaigns run on
// deccanherald.com and prajavani.net, not in the apps or the e-paper.
//
// Prints the values to paste into content/dh.json and content/pv.json. It does
// not edit the content files, so every change to a public number stays a
// reviewed, deliberate edit.

import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';

const PROPS = {
  dh: { site: 358342113, label: 'Deccan Herald - GA4' },
  pv: { site: 357974664, label: 'prajavani-ga4' },
};

const [keyPath, monthArg] = process.argv.slice(2);
if (!keyPath) {
  console.error('Usage: node tools/ga4-figures.mjs <service-account-key.json> [YYYY-MM]');
  process.exit(1);
}

function lastFullMonth() {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
const month = monthArg || lastFullMonth();
if (!/^\d{4}-\d{2}$/.test(month)) throw new Error(`Month must be YYYY-MM, got ${month}`);
const [y, m] = month.split('-').map(Number);
const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
const range = [{ startDate: `${month}-01`, endDate: `${month}-${String(lastDay).padStart(2, '0')}` }];

async function accessToken(path) {
  const k = JSON.parse(readFileSync(path, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const claim = b64({
    iss: k.client_email,
    scope: 'https://www.googleapis.com/auth/analytics.readonly',
    aud: k.token_uri,
    iat: now,
    exp: now + 3600,
  });
  const sig = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(k.private_key, 'base64url');
  const r = await fetch(k.token_uri, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`Token request failed: ${j.error_description || j.error}`);
  return j.access_token;
}

const token = await accessToken(keyPath);

const eq = (fieldName, value) => ({ filter: { fieldName, stringFilter: { value } } });
const WEB = eq('platform', 'web');
const webAnd = (...more) => ({ andGroup: { expressions: [WEB, ...more] } });

async function report(property, body) {
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: range, dimensionFilter: WEB, ...body }),
  });
  const j = await r.json();
  if (j.error) throw new Error(`GA4 property ${property}: ${j.error.message}`);
  return (j.rows || []).map((row) => ({
    dims: (row.dimensionValues || []).map((d) => d.value),
    vals: row.metricValues.map((v) => Number(v.value)),
  }));
}
const totals = async (property, metrics, dimensionFilter) => {
  const row = (await report(property, { metrics: metrics.map((name) => ({ name })), ...(dimensionFilter && { dimensionFilter }) }))[0];
  return Object.fromEntries(metrics.map((name, i) => [name, row ? row.vals[i] : 0]));
};

// Whole-number percentages that add up to 100 (largest remainder).
function percents(parts) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const rows = parts.map((p) => ({ ...p, exact: (p.value / total) * 100 }));
  rows.forEach((r) => (r.pct = Math.floor(r.exact)));
  let left = 100 - rows.reduce((s, r) => s + r.pct, 0);
  [...rows].sort((a, b) => (b.exact - b.pct) - (a.exact - a.pct)).forEach((r) => { if (left > 0) { r.pct++; left--; } });
  return rows.map(({ label, value, pct }) => ({ label, value, pct }));
}

const floor1 = (n) => Math.floor(n * 10) / 10;
const fmt = (n) => Math.round(n).toLocaleString('en-IN');
const big = (n) => `${fmt(n)}  (${floor1(n / 1e6)} M · ${Math.floor(n / 1e5)} lakh · ${floor1(n / 1e7)} crore)`;
const minSec = (s) => `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;

for (const [brand, p] of Object.entries(PROPS)) {
  // "Users" in the GA4 interface is activeUsers.
  const t = await totals(p.site, ['activeUsers', 'screenPageViews', 'sessions', 'sessionsPerUser', 'averageSessionDuration']);

  // Location, as a share of users.
  const { activeUsers: india } = await totals(p.site, ['activeUsers'], webAnd(eq('country', 'India')));
  const { activeUsers: karnataka } = await totals(p.site, ['activeUsers'], webAnd(eq('region', 'Karnataka')));
  const { activeUsers: bengaluru } = await totals(p.site, ['activeUsers'], webAnd(eq('region', 'Karnataka'), eq('city', 'Bengaluru')));
  const geo = percents([
    { label: 'Bengaluru', value: bengaluru },
    { label: 'Rest of Karnataka', value: karnataka - bengaluru },
    { label: 'Rest of India', value: india - karnataka },
    { label: 'International', value: t.activeUsers - india },
  ]);

  // Device, as a share of page views. Tablets count as mobile, smart TVs as desktop.
  const byDevice = await report(p.site, { dimensions: [{ name: 'deviceCategory' }], metrics: [{ name: 'screenPageViews' }] });
  const pv = (test) => byDevice.filter((r) => test(r.dims[0])).reduce((s, r) => s + r.vals[0], 0);
  const device = percents([
    { label: 'Mobile', value: pv((d) => d === 'mobile' || d === 'tablet') },
    { label: 'Desktop', value: pv((d) => d !== 'mobile' && d !== 'tablet') },
  ]);

  // Returning readers: users GA4 marks as "returning" in the month.
  const nvr = await report(p.site, { dimensions: [{ name: 'newVsReturning' }], metrics: [{ name: 'activeUsers' }] });
  const returning = nvr.find((r) => r.dims[0] === 'returning')?.vals[0] || 0;

  console.log(`\n=== ${brand.toUpperCase()} · ${p.label} (${p.site}) · website only · ${range[0].startDate} to ${range[0].endDate}`);
  console.log(`Users              ${big(t.activeUsers)}`);
  console.log(`Page views         ${big(t.screenPageViews)}`);
  console.log(`Visits (sessions)  ${big(t.sessions)}`);
  console.log(`Returning readers  ${big(returning)}`);
  console.log(`Visits per reader  ${floor1(t.sessionsPerUser)}`);
  console.log(`Avg. visit length  ${minSec(t.averageSessionDuration)}`);
  console.log('Location (share of users)');
  geo.forEach((g) => console.log(`  ${g.label.padEnd(18)} ${String(g.pct).padStart(3)}%   ${fmt(g.value)}`));
  console.log('Device (share of page views)');
  device.forEach((g) => console.log(`  ${g.label.padEnd(18)} ${String(g.pct).padStart(3)}%   ${fmt(g.value)}`));
}
