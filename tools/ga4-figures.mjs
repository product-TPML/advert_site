// Pull the traffic figures used on the "Advertise with us" pages from GA4.
//
//   node tools/ga4-figures.mjs <service-account-key.json> [YYYY-MM]
//
// The month defaults to the last full calendar month. The key file is a Google
// service account key with read access to the properties below. Keep it out of
// git (.gitignore already ignores ga4api*.json): this repo is public.
//
// Prints the values to paste into content/dh.json and content/pv.json. It does
// not edit the content files, so every change to a public number stays a
// reviewed, deliberate edit.

import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';

const PROPS = {
  dh: { site: 358342113, epaper: 396619213, label: 'Deccan Herald - GA4' },
  pv: { site: 357974664, epaper: 259371436, label: 'prajavani-ga4' },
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

async function report(property, body) {
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: range, ...body }),
  });
  const j = await r.json();
  if (j.error) throw new Error(`GA4 property ${property}: ${j.error.message}`);
  return (j.rows || []).map((row) => ({
    dims: (row.dimensionValues || []).map((d) => d.value),
    vals: row.metricValues.map((v) => Number(v.value)),
  }));
}
const eq = (fieldName, value) => ({ filter: { fieldName, stringFilter: { value } } });
const one = async (property, metrics, dimensionFilter) =>
  (await report(property, { metrics: metrics.map((name) => ({ name })), ...(dimensionFilter && { dimensionFilter }) }))[0]?.vals || metrics.map(() => 0);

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
const fmt = (n) => n.toLocaleString('en-IN');

for (const [brand, p] of Object.entries(PROPS)) {
  // "Users" in the GA4 interface is activeUsers.
  const [users, views] = await one(p.site, ['activeUsers', 'screenPageViews']);

  // Location, as a share of users.
  const [india] = await one(p.site, ['activeUsers'], eq('country', 'India'));
  const [karnataka] = await one(p.site, ['activeUsers'], eq('region', 'Karnataka'));
  const [bengaluru] = await one(p.site, ['activeUsers'], {
    andGroup: { expressions: [eq('region', 'Karnataka'), eq('city', 'Bengaluru')] },
  });
  const geo = percents([
    { label: 'Bengaluru', value: bengaluru },
    { label: 'Rest of Karnataka', value: karnataka - bengaluru },
    { label: 'Rest of India', value: india - karnataka },
    { label: 'International', value: users - india },
  ]);

  // Device, as a share of page views. Tablet web counts as mobile web, smart TV as desktop.
  const byPlatform = await report(p.site, {
    dimensions: [{ name: 'platform' }, { name: 'deviceCategory' }],
    metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
  });
  const sum = (test, i) => byPlatform.filter((r) => test(r.dims[0], r.dims[1])).reduce((s, r) => s + r.vals[i], 0);
  const isApp = (pf) => pf === 'Android' || pf === 'iOS';
  const device = percents([
    { label: 'Mobile web', value: sum((pf, d) => pf === 'web' && (d === 'mobile' || d === 'tablet'), 1) },
    { label: 'Apps', value: sum((pf) => isApp(pf), 1) },
    { label: 'Desktop', value: sum((pf, d) => pf === 'web' && d !== 'mobile' && d !== 'tablet', 1) },
  ]);

  // Users by platform.
  const webUsers = sum((pf) => pf === 'web', 0);
  const appUsers = sum((pf) => isApp(pf), 0);
  const [epaperUsers] = await one(p.epaper, ['activeUsers']);

  console.log(`\n=== ${brand.toUpperCase()} · ${p.label} (${p.site}) · ${range[0].startDate} to ${range[0].endDate}`);
  console.log(`Users           ${fmt(users)}  (${floor1(users / 1e6)} M · ${Math.floor(users / 1e5)} lakh)`);
  console.log(`Page views      ${fmt(views)}  (${floor1(views / 1e6)} M · ${floor1(views / 1e7)} crore)`);
  console.log('Location (share of users)');
  geo.forEach((g) => console.log(`  ${g.label.padEnd(18)} ${String(g.pct).padStart(3)}%   ${fmt(g.value)}`));
  console.log('Device (share of page views)');
  device.forEach((g) => console.log(`  ${g.label.padEnd(18)} ${String(g.pct).padStart(3)}%   ${fmt(g.value)}`));
  console.log('Users by platform');
  console.log(`  Website          ${fmt(webUsers)}  (${floor1(webUsers / 1e6)} M · ${Math.floor(webUsers / 1e5)} lakh)`);
  console.log(`  Apps             ${fmt(appUsers)}  (${Math.floor(appUsers / 1e3)} K)`);
  console.log(`  E-paper (${p.epaper}) ${fmt(epaperUsers)}  (${Math.floor(epaperUsers / 1e3)} K)`);
}
