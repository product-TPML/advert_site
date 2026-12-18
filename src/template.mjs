// Shared page template for the "Advertise with us" pages.
// Every brand renders the same semantic markup; only content/<brand>.json changes.
// All copy is in the HTML itself (no client-side rendering) so search engines see everything.
//
// Journey: Hook (hero + quick contact) → Proof (why us, our work) → Offers (ad formats + branded content) → Contact
// Supporting detail (FAQ) sits after Contact.

import { icon } from './icons.mjs';

/* ---------- helpers ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ESC[ch]);

// Placeholder syntax inside content strings: {{ph:key|visible text}}
export const PH_RE = /\{\{ph:([a-z0-9-]+)\|([^}]*)\}\}/gi;
export const plain = (s) => String(s ?? '').replace(PH_RE, '$2');
// Rich text: escape, then turn placeholders into highlighted spans the build can report on.
const t = (s) => esc(s).replace(PH_RE, (_, k, v) => `<span class="ph" data-ph="${k}">${v}</span>`);
// Attribute-safe text (placeholders flattened).
const a = (s) => esc(plain(s));
// Values that are obviously dummy (example.com addresses, 00000 phone numbers) get flagged too.
const isDummy = (s) => /example\.com|00000/.test(String(s));
const flag = (s, key) => (isDummy(s) ? `<span class="ph" data-ph="${key}">${esc(s)}</span>` : t(s));
const tel = (p) => String(p).replace(/[^\d+]/g, '');

const statValue = (v) => {
  const p = plain(v);
  if (/^\d+(\.\d+)?$/.test(p) && !/\{\{ph:/.test(String(v))) return `<span data-count="${p}">${p}</span>`;
  return t(v);
};

const avatar = (seed) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#E6E1D8"/><circle cx="48" cy="38" r="16" fill="#B9B1A3"/><path d="M16 92c2-18 15-28 32-28s30 10 32 28z" fill="#B9B1A3"/><text x="48" y="88" font-family="sans-serif" font-size="9" text-anchor="middle" fill="#6F675B">PHOTO ${seed}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const personPhoto = (c, p, i, size) =>
  `<img class="person-photo" src="${p.photo || avatar(i + 1)}" alt="${a(c.ui.photoOf.replace('{name}', plain(p.name)))}" width="${size}" height="${size}" loading="lazy" decoding="async"${p.photo ? '' : ' data-ph="contact-photo"'}>`;

// Sticky heading bar: first child of its <section>, so it sticks while the section is on
// screen and is pushed out by the next section's bar (sticky is confined to its parent).
const sectionBar = (id, s) => `
    <div class="section-bar" data-bar>
      <div class="wrap bar-inner">
        <p class="eyebrow">${t(s.eyebrow)}</p>
        <h2 id="${id}-title">${t(s.title)}</h2>
      </div>
    </div>`;

/* ---------- JSON-LD ---------- */
function jsonLd(c) {
  const b = c.brand;
  const orgId = `${b.siteUrl}/#organization`;
  const graph = [
    {
      '@type': 'NewsMediaOrganization',
      '@id': orgId,
      name: b.name,
      ...(b.alternateName ? { alternateName: b.alternateName } : {}),
      url: b.siteUrl,
      logo: { '@type': 'ImageObject', url: b.logoUrl },
      foundingDate: b.foundingDate,
      foundingLocation: { '@type': 'Place', name: 'Bengaluru, Karnataka, India' },
      founder: { '@type': 'Person', name: b.founder },
      parentOrganization: {
        '@type': 'Organization',
        name: 'The Printers (Mysore) Private Limited',
        url: 'https://www.printersmysore.com/'
      },
      ...(b.sameAs && b.sameAs.length ? { sameAs: b.sameAs } : {}),
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'advertising sales',
          email: c.contact.enquiry.to,
          telephone: tel(c.contact.people[0].phone),
          areaServed: 'IN',
          availableLanguage: b.availableLanguage,
          url: `${b.pageUrl}#contact`
        }
      ]
    },
    {
      '@type': 'WebPage',
      '@id': `${b.pageUrl}#webpage`,
      url: b.pageUrl,
      name: plain(c.seo.title),
      description: plain(c.seo.description),
      inLanguage: b.lang,
      isPartOf: { '@type': 'WebSite', '@id': `${b.siteUrl}/#website`, url: b.siteUrl, name: b.name },
      about: { '@id': orgId },
      publisher: { '@id': orgId },
      breadcrumb: { '@id': `${b.pageUrl}#breadcrumb` },
      primaryImageOfPage: { '@type': 'ImageObject', url: c.seo.ogImage }
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${b.pageUrl}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: plain(c.ui.home), item: `${b.siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: plain(c.ui.breadcrumbPage), item: b.pageUrl }
      ]
    },
    {
      '@type': 'FAQPage',
      '@id': `${b.pageUrl}#faq`,
      mainEntity: c.faq.items.map((f) => ({
        '@type': 'Question',
        name: plain(f.q),
        acceptedAnswer: { '@type': 'Answer', text: plain(f.a) }
      }))
    }
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/<\//g, '<\\/');
}

/* ---------- format gallery ---------- */
function zoneTag(formats, id) {
  const f = formats.find((x) => x.id === id);
  return f ? `<span class="z-tag">${esc(f.short || f.size)}</span>` : '';
}

// A slot in the wireframe. data-pick names the radio it selects when tapped (wired up in script.js).
const pick = (id) => ` data-pick="f-${id}"`;

function mockDesktop(c, fmts) {
  const z = (id, extra = '') => `<div class="z z-${id} ${extra}"${pick(id)}>${zoneTag(fmts, id)}</div>`;
  return `
          <div class="mock mock-desktop" aria-hidden="true">
            <div class="m-skin m-skin-l z z-skinner"${pick('skinner')}></div>
            <div class="m-page">
              <div class="m-nav"><span class="m-logo">${esc(c.brand.shortName)}</span><span class="m-navlines"><i></i><i></i><i></i><i></i></span></div>
              ${z('billboard')}
              <div class="m-body">
                <div class="m-main">
                  <div class="m-h"></div><div class="m-h m-short"></div>
                  <div class="m-img"></div>
                  <div class="m-lines"><i></i><i></i><i></i></div>
                  ${z('native', 'z-card')}
                  <div class="m-lines"><i></i><i></i></div>
                  ${z('leaderboard')}
                  <div class="m-lines"><i></i><i></i></div>
                </div>
                <div class="m-rail">
                  ${z('mpu')}
                  ${z('halfpage')}
                </div>
              </div>
            </div>
            <div class="m-skin m-skin-r z z-skinner"${pick('skinner')}></div>
            <div class="z z-interstitial z-overlay">${zoneTag(fmts, 'interstitial')}</div>
          </div>`;
}

function mockMobile(c, fmts) {
  const z = (id, extra = '') => `<div class="z z-${id} ${extra}"${pick(id)}>${zoneTag(fmts, id)}</div>`;
  return `
          <div class="mock mock-mobile" aria-hidden="true">
            <div class="phone">
              <div class="m-nav"><span class="m-logo">${esc(c.brand.shortName)}</span></div>
              ${z('m-banner')}
              <div class="m-h"></div><div class="m-h m-short"></div>
              <div class="m-img"></div>
              <div class="m-lines"><i></i><i></i><i></i></div>
              ${z('m-mrec')}
              <div class="m-lines"><i></i><i></i></div>
              ${z('m-scroll')}
              <div class="m-lines"><i></i></div>
              ${z('m-native', 'z-card')}
              ${z('m-sticky', 'z-sticky')}
              <div class="z z-m-interstitial z-overlay">${zoneTag(fmts, 'm-interstitial')}</div>
            </div>
          </div>`;
}

// One device view: format picker | wireframe | spec card. Radios + :has() do the switching.
function deviceBlock(c, dev, fmts, mock) {
  const F = c.formats;
  return `
        <div class="dev dev-${dev}">
          <fieldset class="fmt-list">
            <legend class="fmt-legend">${t(c.display.hint)}</legend>
            ${fmts
              .map(
                (f, i) => `<input type="radio" name="fmt-${dev}" id="f-${f.id}" value="${f.id}"${i === 0 ? ' checked' : ''}><label for="f-${f.id}"><span class="fmt-name">${t(f.name)}</span></label>`
              )
              .join('\n            ')}
          </fieldset>
          ${mock}
          <div class="fmt-specs" aria-live="polite">
            ${fmts
              .map(
                (f) => `<div class="spec spec-${f.id}">
              <h3>${t(f.name)}</h3>
              <dl>
                <div><dt>${esc(F.labels.size)}</dt><dd>${esc(f.size)}</dd></div>
                <div><dt>${esc(F.labels.placement)}</dt><dd>${t(f.placement)}</dd></div>
                <div><dt>${esc(F.labels.files)}</dt><dd>${t(f.files)}</dd></div>
                <div><dt>${esc(F.labels.weight)}</dt><dd>${t(f.weight)}</dd></div>
              </dl>
            </div>`
              )
              .join('\n            ')}
            <a class="btn btn-primary btn-sm spec-cta" href="#contact" data-track="formats-cta-${dev}">${t(c.display.cta)} ${icon('arrow', 'ico ico-sm')}</a>
          </div>
        </div>`;
}

// Story-feed wireframe for the branded-content section (the sponsored card is highlighted).
function feedMock(c) {
  const row = (cls = '') => `<div class="feed-row ${cls}"><span class="feed-thumb"></span><span class="feed-lines"><i></i><i></i><i></i></span></div>`;
  return `
        <div class="mock feed-mock" aria-hidden="true">
          <div class="feed-page">
            <div class="m-nav"><span class="m-logo">${esc(c.brand.shortName)}</span><span class="m-navlines"><i></i><i></i><i></i></span></div>
            ${row()}
            ${row()}
            <div class="feed-row feed-sponsored">
              <span class="feed-thumb"></span>
              <span class="feed-lines"><b>${t(c.branded.feed.label)}${c.branded.feed.brand ? ` · ${t(c.branded.feed.brand)}` : ""}</b><i></i><i></i></span>
            </div>
            ${row()}
            ${row('feed-fade')}
          </div>
        </div>`;
}

// CSS that wires the radio buttons to the mock zones + spec cards (no JS needed).
export function galleryCss(c) {
  const on = [];
  const show = [];
  for (const [dev, list] of [['desktop', c.formats.desktop], ['mobile', c.formats.mobile]]) {
    for (const f of list) {
      on.push(`.dev-${dev}:has(#f-${f.id}:checked) .z-${f.id}`);
      show.push(`.dev-${dev}:has(#f-${f.id}:checked) .spec-${f.id}`);
    }
  }
  return `
@supports selector(:has(*)) {
  .spec { display: none; }
  ${show.join(',\n  ')} { display: block; }
  ${on.join(',\n  ')} { background: var(--brand-solid); border-color: var(--brand-solid); color: #fff; }
  ${on.map((s) => `${s}::after`).join(',\n  ')} { content: ""; }
  .z-overlay { opacity: 0; }
  ${on.filter((s) => /interstitial/.test(s)).join(',\n  ')} { opacity: 1; }
  .gallery:has(#dev-mobile:checked) .dev-desktop,
  .gallery:has(#dev-desktop:checked) .dev-mobile { display: none; }
}`;
}

/* ---------- page ---------- */
export function renderPage(c, ctx) {
  const b = c.brand;
  const year = ctx.year;
  const L = (k) => esc(c.ui[k]);
  const lead = c.contact.people[0];
  const W = c.why;

  return `<!DOCTYPE html>
<html lang="${b.lang}" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(plain(c.seo.title))}</title>
<meta name="description" content="${a(c.seo.description)}">
<link rel="canonical" href="${b.pageUrl}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="theme-color" content="${b.colors.brand}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${a(b.name)}">
<meta property="og:locale" content="${b.ogLocale}">
<meta property="og:title" content="${a(c.seo.ogTitle || c.seo.title)}">
<meta property="og:description" content="${a(c.seo.description)}">
<meta property="og:url" content="${b.pageUrl}">
<meta property="og:image" content="${c.seo.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${a(c.seo.ogImageAlt)}">
<meta name="twitter:card" content="summary_large_image">
${b.twitter ? `<meta name="twitter:site" content="${b.twitter}">\n` : ''}<link rel="icon" href="${b.favicon}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${b.fonts.href}">
${b.logoImg ? `<link rel="preload" as="image" href="${esc(b.logoImg)}">\n` : ''}<style>
:root {
  --brand: ${b.colors.brand};
  --brand-solid: ${b.colors.brandSolid || b.colors.brand};
  --brand-strong: ${b.colors.brandStrong};
  --brand-tint: ${b.colors.brandTint};
  --accent: ${b.colors.accent};
  --bar: ${b.colors.bar};
  --bar-track: ${b.colors.barTrack};
  --font-display: ${b.fonts.display};
  --font-body: ${b.fonts.body};
}
${ctx.css}
${galleryCss(c)}
</style>
<script type="application/ld+json">
${jsonLd(c)}
</script>
</head>
<body class="brand-${b.key}">
<a class="skip" href="#main">${L('skip')}</a>

<header class="site-header" data-header>
  <div class="wrap header-inner">
    <a class="logo" href="${b.siteUrl}/"${b.logoImg ? '' : ' data-ph="logo-file"'} aria-label="${a(b.name)} – ${L('home')}">${
      b.logoImg
        ? `<img src="${esc(b.logoImg)}" alt="" width="${b.logoWidth}" height="${b.logoHeight}" fetchpriority="high">`
        : `<span class="logo-word">${esc(b.logoText)}</span>`
    }</a>
    <nav class="main-nav" aria-label="${L('navLabel')}">
      <ul>
        ${c.nav.map((n) => `<li><a href="#${n.id}">${esc(n.label)}</a></li>`).join('\n        ')}
      </ul>
    </nav>
    <a class="btn btn-primary btn-sm header-cta" href="#contact" data-track="header-cta">${L('getInTouch')}</a>
  </div>
</header>

<main id="main">

  <!-- HOOK -->
  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <nav class="crumbs" aria-label="${L('breadcrumbLabel')}">
          <ol>
            <li><a href="${b.siteUrl}/">${L('home')}</a></li>
            <li aria-current="page">${L('breadcrumbPage')}</li>
          </ol>
        </nav>
        ${c.hero.eyebrow ? `<p class="eyebrow">${t(c.hero.eyebrow)}</p>` : ''}
        <h1 id="hero-title">${t(c.hero.h1)}</h1>
        <p class="lede">${t(c.hero.lede)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="#contact" data-track="hero-cta">${L('getInTouch')} ${icon('arrow', 'ico ico-sm')}</a>
          ${c.hero.mediaKitHref ? `<a class="btn btn-ghost" href="${esc(c.hero.mediaKitHref)}"${/^#|example\.com/.test(c.hero.mediaKitHref) ? ' data-ph="media-kit"' : ''} data-track="media-kit">${icon('download', 'ico ico-sm')} ${L('mediaKit')}</a>` : ''}
        </div>
      </div>

      <aside class="quick" aria-label="${a(c.hero.quick.label)}">
        <p class="quick-label">${t(c.hero.quick.label)}</p>
        <div class="quick-person">
          ${personPhoto(c, lead, 0, 64)}
          <div>
            <p class="quick-name">${t(lead.name)}</p>
            <p class="quick-role">${t(lead.role)}</p>
          </div>
        </div>
        <ul class="quick-actions">
          <li><a class="qa" href="mailto:${esc(lead.email)}" data-track="quick-email">${icon('mail', 'ico')}<span><strong>${L('emailUs')}</strong><small>${flag(lead.email, 'contact-email')}</small></span></a></li>
          <li><a class="qa" href="tel:${esc(tel(lead.phone))}" data-track="quick-call">${icon('phone', 'ico')}<span><strong>${L('call')}</strong><small>${flag(lead.phone, 'contact-phone')}</small></span></a></li>
          <li><a class="qa qa-primary" href="#enquiry" data-track="quick-brief">${icon('pen', 'ico')}<span><strong>${L('sendBrief')}</strong><small>${t(c.hero.quick.briefHint)}</small></span></a></li>
        </ul>
        <p class="quick-note">${icon('clock', 'ico ico-sm')} ${t(c.hero.quick.note)}</p>
      </aside>
    </div>

    <div class="wrap">
      <ul class="stats">
        ${c.hero.stats
          .map(
            (s) => `<li class="stat">
          <p class="stat-value">${statValue(s.value)}<span class="stat-unit">${t(s.unit)}</span></p>
          <p class="stat-label">${t(s.label)}</p>${s.source ? `
          <p class="stat-src">${t(s.source)}</p>` : ''}
        </li>`
          )
          .join('\n        ')}
      </ul>
      ${c.hero.statsSource ? `<p class="stats-src">${t(c.hero.statsSource)}</p>` : ''}
    </div>
  </section>

  <!-- PROOF -->
  <section id="why" class="section why" aria-labelledby="why-title">
    ${sectionBar('why', W)}
    <div class="wrap section-body">
      <div class="why-grid" data-carousel data-label="${a(W.title)}">
        <div class="why-card why-legacy">
          <h3>${t(W.legacy.title)}</h3>
          <ol class="milestones">
            ${W.legacy.items.map((m) => `<li><span class="ms-year">${t(m.year)}</span><span class="ms-text">${t(m.text)}</span></li>`).join('\n            ')}
          </ol>
          <p class="why-quote">${t(W.legacy.quote)}</p>
        </div>

        <div class="why-card where">
          <h3>${t(W.platforms.title)}</h3>
          <div class="site-id">
            ${icon('monitor', 'ico site-ico')}
            <p><span class="site-name">${t(W.platforms.site.name)}</span><span class="site-note">${t(W.platforms.site.note)}</span></p>
          </div>
          <dl class="site-stats">
            ${W.platforms.metrics.map((m) => `<div><dt>${t(m.label)}</dt><dd>${t(m.value)}</dd></div>`).join('\n            ')}
          </dl>
          <p class="src">${t(W.platforms.source)}</p>
        </div>

        <div class="why-card bars">
          <h3>${t(W.audience.title)}</h3>
          ${W.audience.blocks
            .map(
              (blk) => `<div class="bar-block">
            <p class="mini-title">${t(blk.title)}</p>
            <ul class="bar-list">
              ${blk.rows
                .map(
                  (r) => `<li><span class="bar-label">${t(r.label)}</span><span class="bar-track"><span class="bar-fill" style="--v:${Number(r.value)}%"></span></span><span class="bar-value">${r.ph ? `<span class="ph" data-ph="aud-${blk.key}">${r.value}%</span>` : `${r.value}%`}</span></li>`
                )
                .join('\n              ')}
            </ul>
          </div>`
            )
            .join('\n          ')}
          <p class="src">${t(W.audience.source)}</p>
        </div>

        <div class="personas">
          <p class="personas-label">${t(W.personasTitle)}</p>
          <ul class="persona-chips">
            ${W.personas.map((p) => `<li>${icon(p.icon, 'ico ico-sm')}<span>${t(p.title)}</span></li>`).join('\n            ')}
          </ul>
        </div>
      </div>
      <div class="carousel-dots" data-dots aria-hidden="true">${'<i></i>'.repeat(4).replace('<i>', '<i class="is-on">')}</div>
    </div>
  </section>

  <section id="work" class="section work" aria-labelledby="work-title">
    ${sectionBar('work', c.work)}
    <div class="wrap section-body">
      <div class="work-grid">
        ${c.work.cases
          .slice(0, 1)
          .map(
            (k) => `<article class="case" aria-labelledby="case-title">
          <div class="case-body">
            <p class="case-sector">${t(k.sector)} · ${t(k.brand)}</p>
            <h3 id="case-title">${t(k.title)}</h3>
            <p class="case-solution"><strong>${esc(c.work.labels.solution)}</strong> ${t(k.solution)}</p>
          </div>
          <dl class="case-results">
            ${k.results.map((r) => `<div><dt>${t(r.label)}</dt><dd>${t(r.value)}</dd></div>`).join('\n            ')}
          </dl>
        </article>`
          )
          .join('')}
        <div class="logos-wrap">
          <p class="logos-title">${t(c.work.logosTitle)}</p>
          <ul class="logos">
            ${Array.from({ length: c.work.logoCount }, (_, i) => `<li><span class="ph" data-ph="client-logos">${esc(c.work.logoPlaceholder)} ${i + 1}</span></li>`).join('\n            ')}
          </ul>
        </div>
      </div>
    </div>
  </section>

  <!-- OFFERS 1: display & high-impact = the interactive format explorer -->
  <section id="formats" class="section formats" aria-labelledby="formats-title">
    ${sectionBar('formats', c.display)}
    <div class="wrap section-body">
      <div class="gallery" data-gallery>
        <div class="fx-controls">
          <fieldset class="dev-switch">
            <legend class="sr-only">${esc(c.formats.labels.device)}</legend>
            <input type="radio" name="device" id="dev-mobile" value="mobile" checked><label for="dev-mobile">${icon('device', 'ico ico-sm')} ${esc(c.formats.labels.mobile)}</label>
            <input type="radio" name="device" id="dev-desktop" value="desktop"><label for="dev-desktop">${icon('monitor', 'ico ico-sm')} ${esc(c.formats.labels.desktop)}</label>
            <span class="dev-thumb" aria-hidden="true"></span>
          </fieldset>
        </div>
        ${deviceBlock(c, 'mobile', c.formats.mobile, mockMobile(c, c.formats.mobile))}
        ${deviceBlock(c, 'desktop', c.formats.desktop, mockDesktop(c, c.formats.desktop))}
      </div>
      <details class="all-specs">
        <summary>${icon('layers', 'ico ico-sm')} ${esc(c.formats.labels.allSpecs)}</summary>
        <div class="table-scroll" tabindex="0" role="region" aria-label="${esc(c.formats.labels.allSpecs)}">
          <table>
            <thead><tr><th scope="col">${esc(c.formats.labels.format)}</th><th scope="col">${esc(c.formats.labels.device)}</th><th scope="col">${esc(c.formats.labels.size)}</th><th scope="col">${esc(c.formats.labels.placement)}</th><th scope="col">${esc(c.formats.labels.files)}</th><th scope="col">${esc(c.formats.labels.weight)}</th></tr></thead>
            <tbody>
              ${[
                ...c.formats.desktop.map((f) => [f, c.formats.labels.desktop]),
                ...c.formats.mobile.map((f) => [f, c.formats.labels.mobile])
              ]
                .map(
                  ([f, d]) => `<tr><th scope="row">${t(f.name)}</th><td>${esc(d)}</td><td>${esc(f.size)}</td><td>${t(f.placement)}</td><td>${t(f.files)}</td><td>${t(f.weight)}</td></tr>`
                )
                .join('\n              ')}
            </tbody>
          </table>
        </div>
        <p class="note">${t(c.formats.note)}</p>
      </details>
    </div>
  </section>

  <!-- OFFERS 2: branded content -->
  <section id="branded" class="section branded" aria-labelledby="branded-title">
    ${sectionBar('branded', c.branded)}
    <div class="wrap section-body branded-grid">
      <div class="branded-copy">
        <p class="branded-text">${t(c.branded.text)}</p>
        <ul class="ticks">
          ${c.branded.points.map((pt) => `<li>${icon('check', 'ico ico-sm')}<span>${t(pt)}</span></li>`).join('\n          ')}
        </ul>
        <a class="btn btn-primary" href="#contact" data-track="solution-branded">${t(c.branded.cta)} ${icon('arrow', 'ico ico-sm')}</a>
      </div>
      ${feedMock(c)}
    </div>
  </section>

  <!-- CONTACT -->
  <section id="contact" class="section contact" aria-labelledby="contact-title">
    ${sectionBar('contact', c.contact)}
    <div class="wrap section-body">
      <ol class="steps-strip" aria-label="${a(c.contact.stepsLabel)}">
        ${c.contact.steps
          .map((s, i) => `<li><span class="ss-n" aria-hidden="true">${i + 1}</span><span class="ss-text"><strong>${t(s.title)}</strong><small>${t(s.time)}</small></span></li>`)
          .join('\n        ')}
      </ol>
      <div class="contact-grid">
        <ul class="people">
          ${c.contact.people
            .map(
              (p, i) => `<li class="person">
            ${personPhoto(c, p, i, 56)}
            <div class="person-body">
              <h3 class="person-name">${t(p.name)}</h3>
              <p class="person-role">${t(p.role)} <span class="person-area">· ${t(p.area)}</span></p>
              <ul class="person-links">
                <li><a href="mailto:${esc(p.email)}" data-track="contact-email">${icon('mail', 'ico ico-sm')}<span class="sr-only">${L('email')}: </span>${flag(p.email, 'contact-email')}</a></li>
                <li><a href="tel:${esc(tel(p.phone))}" data-track="contact-phone">${icon('phone', 'ico ico-sm')}<span class="sr-only">${L('phone')}: </span>${flag(p.phone, 'contact-phone')}</a></li>
              </ul>
            </div>
          </li>`
            )
            .join('\n          ')}
        </ul>

        <form class="enquiry" id="enquiry" action="mailto:${esc(c.contact.enquiry.to)}" method="post" enctype="text/plain" data-to="${esc(c.contact.enquiry.to)}" data-subject="${a(c.contact.enquiry.subject)}">
          <h3>${t(c.contact.enquiry.title)}</h3>
          ${c.contact.enquiry.fields
            .map((f) => {
              const id = `eq-${f.name}`;
              const req = f.required ? ' required' : '';
              let control;
              if (f.type === 'select') {
                control = `<select id="${id}" name="${f.name}"${req}><option value="">${esc(c.ui.choose)}</option>${f.options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`;
              } else if (f.type === 'textarea') {
                control = `<textarea id="${id}" name="${f.name}" rows="2"${req}></textarea>`;
              } else {
                control = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}"${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}${req}>`;
              }
              const opt = f.optional ? ` <span class="opt">${L('optional')}</span>` : '';
              return `<div class="field${f.wide ? ' field-wide' : ''}"><label for="${id}">${esc(f.label)}${f.required ? ' <span aria-hidden="true">*</span>' : ''}${opt}</label>${control}</div>`;
            })
            .join('\n          ')}
          <div class="form-foot">
            <button class="btn btn-primary" type="submit" data-track="enquiry-submit">${icon('mail', 'ico ico-sm')} ${esc(c.contact.enquiry.submit)}</button>
            <p class="form-fallback">${esc(c.contact.enquiry.fallback)} <a href="mailto:${esc(c.contact.enquiry.to)}" data-track="enquiry-fallback">${flag(c.contact.enquiry.to, 'enquiry-email')}</a></p>
          </div>
        </form>
      </div>
    </div>
  </section>

  <!-- classifieds are booked on a separate site -->
  <aside class="classifieds" aria-labelledby="classifieds-title">
    <div class="wrap"><div class="classifieds-inner">
      <span class="cl-badge">${icon('newspaper', 'ico')}</span>
      <p class="cl-text"><strong id="classifieds-title">${t(c.classifieds.title)}</strong> <span>${t(c.classifieds.text)}</span></p>
      <a class="btn btn-light btn-sm cl-link" href="${esc(c.classifieds.url)}" data-track="classifieds">${t(c.classifieds.link)} ${icon('arrow', 'ico ico-sm')}</a>
    </div></div>
  </aside>

  <!-- SUPPORTING DETAIL -->
  <section id="faq" class="section faq" aria-labelledby="faq-title">
    ${sectionBar('faq', c.faq)}
    <div class="wrap section-body faq-cols">
      ${[c.faq.items.slice(0, Math.ceil(c.faq.items.length / 2)), c.faq.items.slice(Math.ceil(c.faq.items.length / 2))]
        .map(
          (col) => `<div class="faq-list">
        ${col
          .map(
            (f) => `<details class="faq-item">
          <summary>${t(f.q)}</summary>
          <p>${t(f.a)}</p>
        </details>`
          )
          .join('\n        ')}
      </div>`
        )
        .join('\n      ')}
    </div>
  </section>

  <section class="sister" aria-labelledby="sister-title">
    <div class="wrap sister-inner">
      <h2 id="sister-title">${t(c.sister.title)}</h2>
      <p>${t(c.sister.text)}</p>
      <a class="btn btn-light btn-sm" href="${esc(c.sister.url)}" hreflang="${esc(c.sister.hreflang)}" data-track="sister-brand">${t(c.sister.link)} ${icon('arrow', 'ico ico-sm')}</a>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap footer-inner">
    ${
      b.logoImg
        ? `<img class="footer-logo-img" src="${esc(b.logoImg)}" alt="${a(b.name)}" width="${b.logoWidth}" height="${b.logoHeight}" loading="lazy">`
        : `<p class="logo-word footer-logo">${esc(b.logoText)}</p>`
    }
    <ul class="footer-links">
      ${c.footer.links.map((l) => `<li><a href="${esc(l.href)}"${l.verify ? ' data-ph="footer-link"' : ''}>${esc(l.label)}</a></li>`).join('\n      ')}
    </ul>
    <p class="copy">© ${year} ${esc(c.footer.copyright)}</p>
  </div>
</footer>

<nav class="action-bar" aria-label="${a(c.hero.quick.label)}" data-action-bar>
  <a href="tel:${esc(tel(lead.phone))}" data-track="bar-call">${icon('phone', 'ico')}<span>${L('call')}</span></a>
  <a href="mailto:${esc(c.contact.enquiry.to)}" data-track="bar-email">${icon('mail', 'ico')}<span>${L('email')}</span></a>
  <a class="ab-primary" href="#enquiry" data-track="bar-brief">${icon('pen', 'ico')}<span>${L('sendBrief')}</span></a>
</nav>

<script>
${ctx.js}
</script>
</body>
</html>
`;
}
