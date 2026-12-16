# Competitive analysis: "Advertise with us" pages of Indian news publishers

**Prepared for:** Deccan Herald and Prajavani, The Printers (Mysore) Pvt Ltd
**Scope:** digital-advertiser landing pages only (not print, classifieds or recruitment)
**Date:** December 2026

---

## 1. What we did

1. **Searched** for the official "Advertise with us" or advertiser-solutions pages of the major Indian publishers:
   - Times of India / Times Internet
   - Hindustan Times / HT Media
   - The Hindu
   - Indian Express
   - NDTV
   - Dainik Bhaskar
   - Malayala Manorama
   - Mathrubhumi
2. **Tried to read each page directly.** We also tried global benchmarks: NYT Advertising, Guardian Advertising / Guardian Labs and BBC StoryWorks.
3. **Read our own presence:** deccanherald.com, prajavani.net and printersmysore.com.
4. **Pulled together** the common patterns, the gaps, and what that means for our two pages.

### Limits

Most publisher sites **block automated reading**, so we could not open their pages directly. That covers TOI/Times Internet, HT Media, The Hindu, Indian Express, NDTV, Bhaskar, NYT, the Guardian, the BBC and also deccanherald.com and prajavani.net.

For those publishers, the findings below rest on three sources:
- search-engine results and snippets,
- third-party reseller listings (The Media Ant, SmartAds), which tell us what ranks for these searches,
- established industry patterns.

**Manorama BrandHub** and **printersmysore.com** were read in full.

**Before quoting any competitor detail externally, verify it in a browser.**

---

## 2. Publisher-by-publisher

### Malayala Manorama: BrandHub (closest regional peer, read in full)
- **Where it lives:** a separate subdomain, `brandhub.manoramaonline.com`, with standalone `.html` pages.
- **Page title:** "Advertise with Manorama Online – Reach Kerala's Global Audience". This is a strong geo + language keyword pattern.
- **Section order:**
  1. Navigation (Platforms, Topics, Audience, Offerings, Contact)
  2. Hero with a "Get Connected" CTA
  3. "Advertiser Hub" banner
  4. Stat cards
  5. Award card
  6. Platform logos
  7. Content clusters
  8. Three offering cards
  9. Audience & reach (per-property monthly users, device split)
  10. UGC / surveys
  11. "Why Manorama Online"
  12. Contact form
  13. Footer contact block
- **How they show numbers:** heritage leads the stats. "136+ years of trust" sits next to "26+ years digital", "36M unique visitors", "40% female readers" and "#1 regional language news portal". Unique users are broken down per property (8.7M / 4.1M / 4.7M / 0.5M), plus a device split (90% mobile).
- **Products:**
  - Native storytelling (advertorials, video)
  - Digital solutions (display, text and video ads, special innovations, high-impact formats)
  - Events and activations (proprietary IPs, custom events)
  - UGC and surveys
- **Technical depth:** a separate targeting page lists inventory, custom (key-value), geographic (diaspora in UAE/USA/UK; Indian states) and device targeting.
- **Contact:**
  - **one named person** (Senior General Manager – Marketing) with a phone number,
  - a lead form with country, region and industry fields,
  - generic advertising and support email addresses.
- **Gaps:**
  - No source or date is cited for any number, including the "#1" claim.
  - No downloadable media kit.
  - The subdomain keeps SEO authority away from manoramaonline.com.

### Times of India / Times Internet *(could not be fetched; based on search results)*
- **Model:** a corporate advertising portal plus the Colombia ad network, selling a network-scale offering (resellers quote ~700M users across the network).
- **What's notable:** for "advertise on Times of India", **reseller pages rank first**. The Media Ant and SmartAds list formats, rack rates and their own phone numbers. The publisher's own destination isn't prominent in search results.
- **Formats described:** banners, interstitials, rich media, sponsored articles, video, and Times Ascent self-serve ("advertise with us" → a representative calls back).

### Hindustan Times / HT Media *(could not be fetched; based on search results)*
- **Model:** a corporate site (htmedia.in) with multi-brand packages: HT, Mint, HT Tech, Healthshots and others.
- **What's notable:**
  - Sells heavily on **content IPs and events**: "Elections with HT" (890M+ page views claimed) and cricket-season homepage packages with fixed entry points (cricket section, masthead, co-branded ad).
  - Export programs (e.g. Brand USA) describe audience-targeted display, geo-targeted to the top 10 metros.
- **Gap:** the same pattern as TOI, with resellers dominating search results for "advertise in Hindustan Times".

### The Hindu *(could not be fetched; based on search results)*
- **Formats** (per agencies): banners, roadblocks, video, sponsored articles.
- **Audience numbers conflict across sources:** 16.7M vs 38M MAU. This shows what happens when the publisher doesn't publish one dated, sourced figure: agencies fill the gap with inconsistent numbers.
- No clear official advertiser destination surfaced in search.

### Indian Express / NDTV *(could not be fetched; based on search results)*
- **Formats:** wide menus covering native, video, programmatic and connected TV (via NDTV Convergence).
- **Gap:** neither official advertising page surfaced in search; resellers own the results.

### Global benchmarks: NYT Advertising, Guardian Advertising, BBC StoryWorks *(industry patterns; could not be fetched)*
- **Dedicated advertiser sites** with:
  - a story-led hero,
  - audience "persona" cards rather than raw numbers alone,
  - an **ad-format gallery** showing each unit in context,
  - **case studies with measured results**,
  - research and insights content,
  - a clear "Contact sales" path, often with regional teams.
- **The trade-off:** these are multi-page sites. For one CMS page, we borrow the patterns but keep everything on a single scrollable URL.

### Our own presence today
- **printersmysore.com:**
  - "Partner with us" page with the hero "We deliver Karnataka like no one else".
  - Testimonials (Malabar Gold, Prestige, Bajaj Auto, Brigade, Mahindra and others).
  - A case-study carousel (Manipal Hospital, AMFI, Dozee, India Post…).
  - The DH Brandspot branded-content offering.
- **Problems:**
  - The numbers are stale: 90M page views a month (GA, Dec 2021) and 10.69M print readers (IRS 2019 Q2). A 2023 trade article quotes "100M+ monthly page views".
  - No named advertising contacts.
  - It's on the corporate domain, **not on deccanherald.com or prajavani.net**, where advertisers actually search.
- **deccanherald.com / prajavani.net:** we could not confirm whether an advertiser page exists, because the sites block automated reading. Please confirm internally.

---

## 3. Pattern matrix

| Pattern | Manorama | TOI / HT / Hindu / IE (via search) | Global (NYT / Guardian / BBC) | **Our pages** |
|---|---|---|---|---|
| Dedicated advertiser page on **main domain** | ✗ (subdomain) | Mostly corporate / group sites | ✗ (subdomains) | **✓ `/advertise-with-us`** |
| Heritage + digital scale together | ✓ | Partial | ✓ | **✓ hero stats + timeline** |
| Numbers cited with **source & date** | ✗ | ✗ | Sometimes | **✓ every stat has a source line** |
| Audience personas | Partial | ✗ | ✓ | **✓** |
| Visual ad-format gallery | ✗ | ✗ (resellers list specs) | ✓ | **✓ interactive desktop/mobile** |
| Case studies with results | ✗ | Event claims only | ✓ | **✓ (placeholders)** |
| Named contact people with photos | 1 name, no photo | ✗ | Regional teams | **✓ 3 photo cards** |
| Low-friction enquiry | Form | Callback (Times Ascent) | Form | **✓ pre-filled email, no backend** |
| FAQ for long-tail search | ✗ | ✗ | Sometimes | **✓ + FAQPage schema** |
| Organization / ContactPoint schema | Not visible | Unknown | Unknown | **✓** |
| Sister-brand cross-sell | Multiple properties | HT multi-brand | ✗ | **✓ DH ↔ PV band** |

---

## 4. Takeaways and how the pages use them

1. **The SEO opening.** For "advertise on/in [publisher]" searches, **resellers outrank the publishers themselves**, and they show their own phone numbers. A well-structured first-party page on the main domain, with a keyword-led title ("Advertise with Deccan Herald | Digital Ads in Karnataka"), one clear H1 and Organization + ContactPoint schema, is our best chance to take those searches back.
   → *Built in:* `/advertise-with-us` on each domain, a canonical tag, JSON-LD `@graph` (NewsMediaOrganization, WebPage, BreadcrumbList, FAQPage), and an FAQ that targets long-tail questions.

2. **Cite a source and date for every number.** Nobody does this, and The Hindu's conflicting MAU figures show the cost. It's a cheap credibility win with media planners.
   → *Built in:* every stat tile and audience block carries "Source: GA4, Month YYYY".

3. **Put legacy and modern scale side by side.** Manorama's "136 years + 36M users" works. We have 1948, Karnataka's first bilingual publisher, Sudha and Mayura, and a 2023 digital relaunch.
   → *Built in:* the hero stat strip ("78 years of trusted journalism", calculated at build time) and a 1948 → today timeline.

4. **Named people beat a faceless form.** Manorama names one person; most others hide behind forms or resellers.
   → *Built in:* 3 contact cards (photo, name, role, email, phone) plus a pre-filled email enquiry.

5. **Make formats tangible.** Indian publishers rarely show where an ad unit actually appears; global sites do.
   → *Built in:* an interactive format gallery (desktop and mobile wireframes, each zone highlighting with its spec card) plus a full spec table for search engines.

6. **Repeat the call to action** without becoming pushy.
   → *Built in:* the sticky "Advertise now" button, plus a "Talk to our team" link at the end of each major section.

7. **Cross-sell the bilingual footprint.** No competitor can offer English + Kannada reach in Karnataka the way DH + PV can.
   → *Built in:* the sister-brand band and FAQ entry for combined packages.

---

## 5. What the team needs to supply before go-live

The build prints a live checklist (`node build.mjs`). The key items:

| Item | Owner (suggested) |
|---|---|
| Current traffic: monthly unique users, page views, social followers, each with source and month | Digital analytics |
| Audience splits: geography, device, age, gender | Digital analytics |
| Platform reach: app users, e-paper, newsletter, YouTube, WhatsApp | Product / audience team |
| 3 sales contacts: photo, name, role, email, phone; plus a shared advertising inbox | Ad sales |
| Official logo SVG and 1200×630 share image for each brand | Brand / design |
| Brand colours (current values are placeholders) | Brand |
| 2–3 case studies with real results, and client-logo permissions | Ad sales / marketing |
| Ad specs: max file weights, and any formats to add or remove | Ad-ops |
| Lead times, minimum budget, budget brackets in the enquiry form | Ad sales |
| Year deccanherald.com / prajavani.net launched; confirm Prajavani's 1948 launch month | Editorial / archives |
| Name of Prajavani's branded-content studio (if it has one) | Ad sales |
| Social profile URLs for schema `sameAs`, and footer link URLs | Digital / SEO |
| Kannada copy review by Prajavani's editorial desk | Prajavani editorial |
| Existing media-kit PDF (or remove the "Download media kit" button) | Marketing |

---

## 6. Sources

- Manorama BrandHub: https://brandhub.manoramaonline.com/ and https://brandhub.manoramaonline.com/targeting-target-ads.html
- The Printers (Mysore): https://www.printersmysore.com/ and https://printersmysore.com/Legacy.html
- afaqs, "Deccan Herald & Prajavani witness growth in monthly active users after transitioning to Quintype's DXP" (15 Sep 2023): https://www.afaqs.com/companies/deccan-herald-prajavani-witnesses-growth-in-monthly-active-users-after-transitioning-to-quintypes-ai-powered-digital-experience-platform-dxp
- exchange4media, Deccan Herald digital relaunch: https://www.exchange4media.com/media-others-news/deccan-herald-announces-digital-rebirth-with-refreshed-website-design-129675.html
- afaqs, DH/PV paid digital tiers: https://www.afaqs.com/news/media/deccan-herald-prajavani-test-the-appetite-for-paid-digital-journalism-12773962
- Wikipedia, Deccan Herald: https://en.wikipedia.org/wiki/Deccan_Herald, and Prajavani: https://en.wikipedia.org/wiki/Prajavani
- Deccan Herald, "The spirit of freedom and the birth of a paper": https://www.deccanherald.com/specials/the-spirit-of-freedom-and-the-birth-of-a-paper-1228499.html
- The Media Ant, publisher listings (TOI, HT, The Hindu, Indian Express, NDTV, Manorama): e.g. https://www.themediaant.com/digital/the-hindu-advertising and https://www.themediaant.com/digital/hindustan-times-advertising
- SmartAds, publisher listings: e.g. https://smartads.in/services/digital/times-of-india-digital-advertising-in-india
- Brand USA, Hindustan Times program: https://www.thebrandusa.com/programs-opportunities/programs/consumer-media/hindustan-times/
- exchange4media, "HT Media adds new content-led innovations under 'Elections with HT'": https://www.exchange4media.com/marketing-initiative-news/ht-media-adds-new-content-led-innovations-under-elections-with-ht-134533.html
- Kevel, "Advertise with us" page examples: https://www.kevel.com/blog/advertise-with-us-examples
- Search Engine Land, Organization schema guide: https://searchengineland.com/guide/organization-schema
