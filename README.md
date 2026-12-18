# "Advertise with us" pages: Deccan Herald and Prajavani

Two SEO-first static pages for **digital advertisers**, built from one shared template:

| Brand | Language | Live URL (planned) | Build output |
|---|---|---|---|
| Deccan Herald | English (`en-IN`) | `https://www.deccanherald.com/advertise-with-us` | `dist/deccanherald/advertise-with-us.html` |
| Prajavani | Kannada (`kn`) | `https://www.prajavani.net/advertise-with-us` | `dist/prajavani/advertise-with-us.html` |

Each output file is a **complete, self-contained HTML document**: CSS, JS and JSON-LD are inlined, so it can be pasted into the CMS as a standalone static page. The only external requests are Google Fonts and, once you add them, photos and logos.

The competitive research behind the design is in [`docs/competitive-analysis.md`](docs/competitive-analysis.md).

---

## Quick start

Requires Node 18+ and nothing else (no npm install).

```bash
node build.mjs            # build both pages, run SEO checks, list placeholders still to fill
node serve.mjs            # preview at http://localhost:4173/prototype/
node build.mjs --strict   # before go-live: fails if any placeholder remains
node build.mjs --preview  # test copy in preview/: noindex, root opens the prototype
```

The **prototype** (`dist/prototype/index.html`) is a review shell with:
- a **Deccan Herald | ಪ್ರಜಾವಾಣಿ** toggle,
- **Desktop / Tablet / Mobile** viewport buttons.

It is `noindex` and is **not** deployed. Only the two `advertise-with-us.html` files go to the CMS.

### Test link on GitHub Pages

Every push to `main` runs `.github/workflows/pages.yml`. It builds with `--preview` and publishes `preview/` to GitHub Pages:

| URL | Opens |
|---|---|
| `https://<account>.github.io/<repo>/` | redirects to the prototype |
| `…/prototype/` | the DH / ಪ್ರಜಾವಾಣಿ toggle (add `#pv` to open Prajavani first) |
| `…/deccanherald/advertise-with-us` | the DH page on its own |
| `…/prajavani/advertise-with-us` | the PV page on its own |

The preview copy differs from `dist/` in one way: every page says `noindex, nofollow`, so the github.io copy, with its placeholder contacts, stays out of Google. The `dist/` files you paste into the CMS keep `index, follow`.

**One-time setup:** in the repo, go to *Settings → Pages → Build and deployment → Source* and choose **GitHub Actions**. Then re-run the workflow from the *Actions* tab, or push again.

**Keep in mind:**
- A Pages site is public, even when the repo is private.
- Turn it off (*Settings → Pages → Unpublish*) once testing is done.

---

## Page journey

**One section per screen.** Every section is sized to fit one screen on a 1366×768 laptop and on a 390px phone (Contact takes two screens on phones). Each section after the hero opens with a **sticky heading bar**: it pins under the header while you're in that section, and the next section's bar pushes it out.

| Step | Section | What's in it |
|---|---|---|
| **Hook** | Hero | H1, value line and *Get in touch* (a *Media kit* button appears once `hero.mediaKitHref` is set). On the right, a **quick-contact card** (lead contact, Email / Call / Send a brief). Below, a 3-number stat strip with one shared source line. |
| **Proof** | `#why` | Legacy milestones and quote · where your ad runs (the website and its engagement) · audience (geography + device), then persona chips. |
| | `#work` | One featured case study, plus a 3×2 client-logo grid. |
| **Offers** | `#formats` | **Display & high-impact**: the interactive ad-format explorer, always open. A Mobile | Desktop switch (Mobile first and selected on load, on every screen size; its thumb glides across as the label colours cross-fade, instant for reduced motion), a format list, a page wireframe that highlights the chosen slot, and a spec card (size, placement, files, max weight) with a full-width *Plan a campaign* button. The spec column is as tall as the wireframe beside it; on phones the card title is hidden visually, since the highlighted chip and slot already name the format. Slots in the wireframe are tappable too: tapping one selects that format, just like the list. The interstitial has no slot to tap, so it is listed second. The full spec table sits in a collapsed row below. |
| | `#branded` | **Branded content** (DH Brandspot / PV's studio): short pitch, 2 points, and a story-feed wireframe with a highlighted card labelled "Featured". |
| **Contact** | `#contact` | A 4-step "what happens next" row, 3 contact cards, and the brief form (name, company, interest, optional budget, message). |
| Supporting | classifieds banner | A one-line banner sending classified advertisers to [DH Classifieds](https://dhclassifieds.com/). |
| | `#faq`, sister band, footer | 7 FAQs in two columns, for search and for objection handling. |

**On mobile:**
- The header shows the logo and *Get in touch* only. It **slides away while you scroll down and comes back on a small scroll up**; the sticky section bar moves up and down with it.
- The quick-contact card is replaced by a **sticky Call · Email · Send a brief bar**, which hides while Contact is on screen.
- The "why us" cards (with dots) and the format chips **swipe sideways**. The three hero stats fit side by side.
- The format explorer starts on the Mobile view (on desktop too), with the phone wireframe next to its spec card. When a format is chosen (in the row or by tapping the phone), the row slides sideways so that format is in view. The page itself never moves.

**Smoothness:**
- On phones nothing uses backdrop blur.
- The highlighted ad slot pulses with a transform/opacity ring that pauses off screen.
- One rAF-throttled scroll listener drives the header and the "stuck" shadow. Everything else uses IntersectionObserver.
- `prefers-reduced-motion` turns all motion off.

## How it's organised

```
content/dh.json      ← all Deccan Herald copy, numbers, contacts, colours, SEO fields
content/pv.json      ← all Prajavani copy (Kannada), numbers, contacts, colours, SEO fields
src/template.mjs     ← shared semantic HTML + JSON-LD (edit only for structural changes)
src/styles.css       ← shared styles; brand colours/fonts come from the content files
src/script.js        ← progressive enhancement only (header hide/show, stuck bars, count-up, nav highlight, carousel dots, email builder)
src/icons.mjs        ← inline SVG icons
build.mjs            ← renders, validates, writes dist/ (or preview/ with --preview)
.github/workflows/   ← publishes the preview build to GitHub Pages
serve.mjs            ← local preview server
docs/                ← competitive analysis
```

**Day-to-day edits only touch `content/*.json`.** Change a number, name or line of copy, run `node build.mjs`, and upload the new HTML.

### Placeholders

Anything still to be supplied is written in the content files as:

```
{{ph:key|visible placeholder text}}
```

On the page it shows with a **yellow dashed highlight**, so it can't be missed in review. To see the page as it will look once filled in, switch the marker off:
- in the prototype, use the **Highlight placeholders** switch in the toolbar (it remembers your choice),
- or add `?ph=off` to a page URL, e.g. `…/deccanherald/advertise-with-us?ph=off`.

This only hides the marker. The placeholders are still there and the build still lists them.
 `node build.mjs` lists every remaining key. Replace the whole token with the real value, for example:

```diff
- "value": "{{ph:stat-users|XX}}", "unit": "M+",
+ "value": "21", "unit": "M+",
- "label": "{{ph:stat-users-label|Monthly users}}"
+ "label": "Monthly unique users"
```

Plain numbers in hero stats (like `"21"`) animate with a count-up. The final number is always in the HTML for search engines and no-JS readers.

### Traffic figures: real, from GA4 (November 2026, website only)

These values are **real data, not placeholders**. They were pulled from GA4 on 17 December 2026, for 1–30 November 2026, the last full month.

**Website only.** Campaigns run only on deccanherald.com and prajavani.net. They don't run in the apps or the e-paper, which is an exact replica of the print edition. So every figure is filtered to GA4 platform = web, and the page doesn't mention apps, e-paper, newsletters or social as ad channels.

| Field (`content/*.json`) | DH | PV | How it's counted |
|---|---|---|---|
| `hero.stats` monthly users | 7.3 M+ (73,51,133) | 30 ಲಕ್ಷ+ (30,40,267) | GA4 "Users" (`activeUsers`) |
| `hero.stats` monthly page views | 16.3 M+ (1,63,55,040) | 2.1 ಕೋಟಿ+ (2,17,64,653) | `screenPageViews` |
| `why.audience` "Where they are" | Bengaluru 19 · rest of Karnataka 2 · rest of India 49 · international 30 | 71 · 13 · 6 · 10 | share of users by city / region / country |
| `why.audience` "How they read" | mobile 79 · desktop 21 | 91 · 9 | share of page views (tablets count as mobile) |
| `why.platforms` visits a month | 13.2M (1,32,41,516) | 1 ಕೋಟಿ+ (1,01,59,176) | `sessions` |
| `why.platforms` returning readers | 2.1M (21,27,376) | 19 ಲಕ್ಷ (19,48,889) | users GA4 marks "returning" |
| `why.platforms` visits per reader | 1.8 | 3.3 | `sessionsPerUser` |
| `why.platforms` average visit | 1 min 17 s | 2 ನಿ 59 ಸೆ | `averageSessionDuration` |

GA4 properties used: **DH** "Deccan Herald - GA4" (358342113) and **PV** "prajavani-ga4" (357974664).

Large numbers are rounded **down** (7.35 M shows as 7.3 M+). The percentages are whole numbers that add up to 100.

The hero has three stats: users, page views and years. The social followers stat was removed, since ads don't run on social.

**To refresh the numbers**, run this with a GA4 service-account key that has read access:

```
node tools/ga4-figures.mjs path/to/key.json            # last full month
node tools/ga4-figures.mjs path/to/key.json 2026-11    # a given month
```

It prints every value above. Paste them into `content/*.json`, update the month in the source lines (`hero.statsSource`, `why.audience.source`, `why.platforms.source`), and update this table. The script never edits the content files itself.

**Keep the key file out of git.** This repo is public. `.gitignore` already ignores `ga4api*.json` and `*service-account*.json`.

The build also flags:
- `example.com` emails and `00000` phone numbers,
- placeholder photos and the logo,
- footer links marked `"verify": true`,
- the media-kit link if it is set to `#contact` or an example.com URL.

Other fields to update in `content/*.json`:
- **Contacts:** `contact.people[]` takes `name`, `role`, `area`, `email`, `phone` and `photo` (an image URL, ideally square, ≥176×176). **The first person is the hero's quick-contact card**, and their phone number is used by the mobile "Call" button. Set `contact.enquiry.to` to the shared ad-sales inbox; the mobile "Email" button uses it.
- **Reply promise:** `hero.quick.note`, e.g. "We reply within one working day". Only keep it if sales can honour it.
- **Audience bars:** `why.audience.blocks[].rows[]` (`label`, `value` as a percentage). Add `"ph": true` to a row to mark its value as a placeholder. Update `why.audience.source`.
- **Where your ad runs:** `why.platforms` holds `site` (`name`, `note`), four `metrics` (`value`, `label`) and `source`. Only list channels where campaigns actually run.
- **Case study:** `work.cases[0]` is the single featured case. Extra cases in the list are ignored by design.
- **Hero stats:** `hero.stats[]` (`value`, `unit`, `label`, optional `source` per tile) and `hero.statsSource`, one source line under the strip.
- **Offers:** `display` holds the explorer's heading, hint and CTA. `branded` holds the branded-content pitch, `points`, CTA and the feed-mock label (`feed.label`, plus an optional `feed.brand` shown after it). Ad formats live in `formats.desktop[]` / `formats.mobile[]` (`name`, `size`, `short` label on the wireframe, `placement`, `files`, `weight`). The list order is the order on the page, and the first format is selected when the page loads. Slot taps send a `format-slot-<id>` analytics event.
- **Classifieds banner:** `classifieds` (`title`, `text`, `link`, `url`). Clicks send a `classifieds` analytics event.
- **Section headings:** each section's `eyebrow` + `title` become its sticky bar. Keep titles short (they sit on one line on phones).
- **Logo:** `brand.logoImg` is the header and footer logo (currently the official Quintype-hosted SVGs). `logoWidth` and `logoHeight` are its native proportions, used to reserve space. `brand.logoUrl` is the logo used in structured data.
- **Brand colours:** `brand.colors`. These are the official website colours: **DH #0091AC** and **PV #B82831**.
  - `brand` is the exact brand colour. It's used for icons, bars, borders, large stat numbers, accents and the browser `theme-color`.
  - `brandSolid` is used wherever small white text sits on the colour (buttons, the solution card, the sister band, selected chips) and for small brand-coloured text and links.
    - **DH:** `brandSolid` is #007D94, a slightly deeper shade of the same teal. #0091AC gives only 3.72:1 against white, and WCAG AA needs 4.5:1 for normal-size text.
    - **PV:** `brandSolid` is #B82831 itself, which already passes (6.2:1).
  - `brandStrong` (the dark legacy card), `brandTint` (light backgrounds) and `barTrack` are derived from the brand colour.
  - If you change `brand`, keep white-on-`brandSolid` at 4.5:1 or above.
- **Social profiles:** `brand.sameAs` takes official profile URLs for the Organization schema.
- **Media kit:** there is no kit for now, so the button is hidden. To bring it back, add `"mediaKitHref": "<PDF URL>"` to `hero` in each content file; the label is `ui.mediaKit`.

---

## SEO architecture (what's built in)

- **URL:** `/advertise-with-us` on each main domain. A main-domain path, not a subdomain, so it inherits domain authority.
- **Head:**
  - unique `<title>` (DH ≤ 60 chars),
  - meta description,
  - absolute canonical, `robots: index, follow`,
  - Open Graph and Twitter cards, `theme-color`,
  - `lang` set per brand.
- **Structured data:** one JSON-LD `@graph` containing:
  - `NewsMediaOrganization`: founding date, founder, parent organisation The Printers (Mysore) Pvt Ltd, and an `advertising sales` ContactPoint,
  - `WebPage`, `BreadcrumbList` and `FAQPage`. The build checks that the FAQ schema matches the visible FAQ.
- **Content:** all copy is server-rendered in the HTML, with no client-side rendering. The page is fully usable with JavaScript off. The format gallery runs on CSS only; the enquiry form falls back to a plain `mailto:` link.
- **Semantics and accessibility:**
  - one H1 and a logical H2/H3 order,
  - landmarks, breadcrumb, skip link, labelled form fields,
  - keyboard-operable gallery (native radio buttons),
  - visible focus states, WCAG AA text contrast,
  - `prefers-reduced-motion` respected.
- **Performance:**
  - one HTML request plus fonts,
  - no hero image, so the H1 is the LCP element,
  - images carry `width`/`height` and lazy loading,
  - fonts use `font-display: swap`,
  - the Prajavani page loads only Kannada Noto fonts.
- **Analytics hooks:** every CTA, email and phone link carries `data-track`. If GTM/GA4's `dataLayer` exists, clicks push an `advertise_page_click` event with `click_name`.

### Build checks (`node build.mjs`)

The build checks:
- exactly one H1,
- title and description length,
- canonical matches the planned URL,
- `og:*` tags are present,
- every `<img>` has `alt`, `width` and `height`,
- JSON-LD parses and contains all four types,
- FAQ schema count equals the visible FAQ count,
- no duplicate ids, no broken in-page anchors, every `<label for>` points at a real control,
- no heading-level jumps,
- every section after the hero starts with a sticky heading bar holding its H2,
- no unrendered `{{tokens}}`.

---

## Go-live checklist

1. [ ] Fill every placeholder. `node build.mjs --strict` must pass. GA4 traffic figures are already real (November 2026). Refresh them with `tools/ga4-figures.mjs` if launch slips by a month or more.
2. [ ] The Prajavani editorial desk reviews all Kannada copy.
3. [ ] Brand team confirms colours, logo and share image (1200×630).
4. [ ] Ad-ops confirms the format list and specs. Sales confirms lead times, minimum budget and budget brackets.
5. [ ] Create the static pages in the CMS at `/advertise-with-us` on both domains, and paste the matching `dist/…/advertise-with-us.html`.
   If the CMS adds its own `<title>`, meta or canonical tags, make sure they don't duplicate the page's. Either fill the CMS SEO fields with the same values or switch them off for this page.
6. [ ] Add **"Advertise with us"** to the global footer of both sites (internal links are the strongest ranking signal for a new page).
7. [ ] Add both URLs to the XML sitemaps. Request indexing in Google Search Console.
8. [ ] Validate in the [Rich Results Test](https://search.google.com/test/rich-results) and the [Schema Markup Validator](https://validator.schema.org/).
9. [ ] Run Lighthouse on mobile. Targets: SEO 100, Accessibility ≥ 95, Performance ≥ 90.
10. [ ] Check the GA4/GTM `advertise_page_click` event fires, and set "enquiry-submit", "contact-email" and "contact-phone" as conversions.
11. [ ] Optional: 301-redirect any older advertise or contact-ads URLs to the new page.
12. [ ] Optional: point printersmysore.com "Partner with us" to these pages.

## Notes and decisions

- **Compact journey (Hook → Proof → Offers → Contact), agreed with the product team.** Removed on purpose:
  - the 6-card timeline and pull quote (now 3 milestones),
  - age and gender bars,
  - targeting and process as standalone sections (targeting is answered in the FAQ; process is in Contact),
  - case studies 2–3,
  - the second logo row,
  - the per-section "Talk to our team" links,
  - the objective and timeline form fields. Budget is kept as optional.
- **One section per screen (second round).** Also removed: the section intro lines, and the ad-format descriptions (the formats are standard across the industry; size, files, weight and placement stay). The "Explore ad formats" drawer became its own always-open section, and Solutions split into **Ad formats** and **Branded content**.
- **Declutter (December 2026).** Removed: the hero eyebrow (it repeated the breadcrumb and H1), the per-tile stat sources (now one line), the explorer's targeting chips (targeting and programmatic are answered in the FAQ), sizes in the format list (they're on the wireframe and in the spec card), the native in-feed point under Branded content (it's a format in the explorer), and the "DH and PV together" FAQ (the sister band below says the same, with a link). The explorer CTA is now "Plan a campaign".

- **Prajavani is Kannada only, by decision.** The one exception is the `<title>`, which keeps "Prajavani" in Latin script so the page matches English-script searches like "advertise in Prajavani". Remove it if you want the title in Kannada only.
- **No `hreflang` between the pages.** They are two different brands, not translations of one page, so they cross-link with a normal link (the sister-brand band) instead.
- Google currently shows FAQ rich results only for a small set of sites. The FAQPage markup is still valid and helps search and AI answer engines understand the page.
- **Historical facts:** DH launched on 17 June 1948, founded by K. N. Guruswamy. Prajavani launched later in 1948 (sources disagree on the month). Sudha launched in 1965 and Mayura in 1968. Please verify these with the archives before publishing.
