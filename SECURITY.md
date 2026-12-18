# Security Policy

## Supported Versions

| Version | Supported          |
| :---    | :---               |
| 1.0.x   | Yes                |

---

## Reporting a Vulnerability

We take the security of ScrapScrap seriously. If you discover a vulnerability or security flaw, please report it responsibly rather than opening a public GitHub issue.

Please report vulnerabilities privately via [GitHub Security Advisories](https://github.com/ridhoazfa/scrapscrap/security/advisories/new).

Include:
- A description of the vulnerability.
- Steps to reproduce or a proof of concept.
- Potential impact and affected components.

We will review reports promptly and publish patches accordingly.

---

## Security Architecture & Defenses

ScrapScrap implements multiple defense-in-depth measures:

### 1. Server-Side Request Forgery (SSRF) Defense
The HTTP crawler pool (`src/core/crawler-pool.js`) strictly validates all target domains before issuing GET requests and during HTTP 3xx redirects. The following destinations are blocked:
- Loopback addresses (`127.0.0.0/8`, `localhost`, `[::1]`)
- Private RFC1918 blocks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
- Cloud instance metadata services (`169.254.169.254`, `metadata.google.internal`, `instance-data`)
- Internal DNS domains (`*.local`, `*.internal`, `*.lan`, `*.arpa`)
- Non-HTTP protocols (`file:`, `ftp:`, `gopher:`, `dict:`)

Hostnames are checked a second time at connect time, after DNS resolution, so a public name that resolves to a private address is refused as well.

### 2. Spreadsheet Formula Injection (DDE Defense)
Scraped business titles, contact names, and notes are untrusted text. In `src/data/store.js`, any cell string starting with formula operators (`=`, `+`, `-`, `@`, `\t`, `\r`) is automatically prepended with a single quote (`'`), neutralizing automatic formula execution when exported CSV files are opened in Microsoft Excel, Google Sheets, or LibreOffice Calc.

### 3. Local Data Isolation
ScrapScrap does not transmit telemetry, analytics, or scraped records to external servers. All data remains exclusively on your local disk in `data/leads.json`.

### 4. Process Isolation
Chromium process termination uses tracked process IDs (`src/core/process-reaper.js`) to ensure that host user browser sessions are never impacted.

### 5. Lead Studio Server
The Studio API has no login, so it is closed off from everything except the page it serves (`src/ui/server.js`):
- It listens on `127.0.0.1` only. Set `HOST=0.0.0.0` to expose it, and only on a network you trust.
- It sends no CORS headers and refuses any request whose `Origin` is not its own, which stops other websites from reading leads or starting a crawl (CSRF).
- It refuses unknown `Host` headers, which stops DNS rebinding. On a network bind it accepts the machine's own addresses and hostname, plus any names listed in `ALLOWED_HOSTS`.
- Pages are served with `Content-Security-Policy: default-src 'self'`, `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`. The interface loads no script, style or font from a CDN.
- The interface writes scraped text with `textContent` only and links only `http(s)` URLs, because business names, emails and log lines come from third-party pages.

### 6. Browser Sandbox
The Chromium sandbox stays on. `--no-sandbox` is added only when the process runs as root, where Chromium cannot start without it (typical in Docker).
