# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two groups, weighted equally:

- People who just cloned the repository and open Lead Studio for the first time. They have no context beyond the README.
- Operators who run crawls most days to build B2B outreach lists (freelancers, small agencies, solo founders).

Their main job in the UI is to set up a crawl, start it, and watch it work. Reviewing, correcting and exporting leads follows from that.

## Product Purpose

ScrapScrap finds small businesses on Google Maps, crawls their websites for contact emails, checks that each email domain can receive mail, and stores the result on the user's own machine. Lead Studio is the browser UI for that engine. Success is a clean, exportable list of reachable businesses without paying for a hosted lead service.

## Positioning

Local-first and open source. The data never leaves the machine: a flat JSON file, a Node server bound to loopback, no account, no cloud.

## Operating Context

- Runs on the user's computer at `http://localhost:3800`, started with `npm start` or a quickstart script.
- A crawl is a long-running background process (minutes to hours) that the user leaves open in a tab and checks on.
- Output goes to CSV for use in an outreach tool, or to an optional webhook.

## Capabilities and Constraints

- Crawl targets: country, one or more cities, one or more niches, minimum rating, minimum review count, headless or visible browser.
- One crawl at a time from the UI. Start, stop, live log.
- Lead list: search, filter, sort, paginate. Lead editor: business details, primary email, alternate emails, contact person, outreach status, notes, delete.
- Email check: syntax and blacklist cleaning, then DNS MX lookup.
- CSV export.
- No build step: plain HTML, CSS and JavaScript served by a dependency-free Node HTTP server. Must work offline; no CDN assets.
- The API has no login. It is same-origin and loopback-only by design.

## Brand Commitments

Set by the owner on 2026-12-18:

- Light theme.
- Display face Cormorant Garamond, body face Lora, monospace JetBrains Mono.
- No neon colors.
- No tinted pill badges whose text is the same hue as their fill.
- Must not read as AI-generated template design.
- Zero emoji in UI and docs (existing repository rule).

## Evidence on Hand

- Real local data in `data/leads.json` (git-ignored; never publish).
- 47 countries with city lists in `countries.json`; 24 niches in `src/core/niches.js`.
- No testimonials, usage numbers or benchmarks exist. Do not invent any.

## Product Principles

1. The crawl is the main event: its state is always visible and never ambiguous.
2. Say only what the engine actually did. No inflated labels or fake counts.
3. Local means private: nothing loads from or reports to a third party.
4. A first-time user can start a crawl without reading documentation.

## Accessibility & Inclusion

Keyboard-operable controls with visible focus, WCAG AA text contrast, and reduced-motion respected.
