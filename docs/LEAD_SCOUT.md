# TradeHax Lead Scout

## Purpose
Surface **buying signals** for website builds, AI/automation, and related TradeHax services so the founder can reply within hours — without violating platform terms.

## Hard rule
**Do not scrape Facebook / Instagram / Meta.**

- Meta retired the Groups API (Graph API v19+, 2024).
- Automated collection of Facebook posts without Meta permission violates their Terms of Service.
- A ban on personal or Page accounts destroys inbound faster than silence.

Lead Scout only uses **public, permitted** sources.

---

## What “intelligent meta bot” becomes in practice

A Cloudflare Worker (or scheduled GitHub Action) that:

1. Polls allowed public feeds every 15–60 minutes
2. Scores matches against TradeHax offer keywords
3. Dedupes by URL / hash
4. Pushes high-score hits to SMS / email / Discord webhook
5. Stores a short lead queue the founder reviews and replies to as a human

Human reply stays mandatory. Automation finds; you close.

---

## Allowed signal sources (v1)

| Source | How | Intent examples |
|--------|-----|-----------------|
| **X (Twitter)** | Official X API or list searches | “need a website”, “anyone recommend a web designer”, Philly/NJ geo |
| **Reddit** | Public JSON / OAuth | r/philadelphia, r/southjersey, r/smallbusiness, r/entrepreneur |
| **Google Alerts** | RSS | `"need a website" Philadelphia`, `"web designer" "South Jersey"` |
| **Craigslist** | Public search RSS where available | gigs / computer services in philadelphia / southjersey |
| **Google Business / Maps** | Manual + GBP posts | Claim + weekly posts (not scrape competitors) |
| **Meta Lead Ads** | Official Ads API | Paid, compliant lead forms — only official path on Facebook |

---

## Keyword packs (score matches)

**Core intent**
- need a website / looking for a web designer / rebuild our site
- website for my business / landing page / online booking
- automate my / AI for my business / chatbot for
- Shopify / Stripe setup / intake form

**Region boost**
- South Jersey, Egg Harbor, Atlantic City, Atlantic County
- Philadelphia, Philly, Cherry Hill, Camden, Cape May

**Negative filters**
- hiring full-time only, unpaid internship, crypto pump, NSFW

---

## Facebook without scraping (still do this)

1. **Join local groups as a human** (South Jersey business, Philly small business, contractor groups).
2. Answer real questions with value; soft link to tradehax.net when relevant.
3. Run **Meta Lead Ads** with a small daily budget targeting website / small business interest + 25–50 mi of Egg Harbor / Philly.
4. Use **Page** + **Google Business Profile** as the public faces — not a bot in groups.

---

## Fastest path to customers this week

1. Claim / optimize **Google Business Profile** for TradeHax (website design + IT, Egg Harbor / Atlantic County).
2. Post 2× weekly on the Page + GBP with before/after or “scope in 24h” offers.
3. $20–50/day Meta Lead Ads for “website design” + local radius (official, legal).
4. Deploy Lead Scout v1 on Reddit + Google Alerts RSS → Discord/SMS.
5. Personally monitor 5 local FB groups 15 min/day until paid ads + SEO compound.

SEO landing pages shipped:
- `/website-design-south-jersey`
- `/website-design-philadelphia`

Submit sitemap in Google Search Console after deploy.

---

## Implementation status

- [x] Regional SEO + local landing pages (this repo)
- [ ] Worker skeleton `workers/lead-scout` (next)
- [ ] Discord webhook alerts
- [ ] D1 / KV dedupe store
- [ ] Optional X API + Reddit OAuth credentials

When ready, say “build lead scout worker” and we implement the Cloudflare Worker against the sources above only.
