# Operations and data integrity

## Current official source register
- Nepal e-GP / PPMO: https://bolpatra.gov.np/ — primary national procurement portal. Local HTTPS requests from the current development network timed out on 9 December 2026; this does not mean the portal is empty or permanently offline.
- PPMO bid notices: https://ppmo.gov.np/category/bid-notices/ — official PPMO bid notice and addenda listing.
- PPMO: https://ppmo.gov.np/ — procurement oversight notices, amendments, rules and guidance. HTTPS connectivity was confirmed from the development machine on 9 December 2026.
- DMPC notices: https://dmpc.moha.gov.np/en/page/notice — a specific government department's notices include auction/disposal examples. It is not a complete national auction register.

## Discover PPMO listing entries
Run `npm run collect:ppmo` to fetch up to three pages from the official PPMO Bid Notices listing. Set `PPMO_PAGES=5` before the command to inspect up to five pages.
- Results are saved to `data/discovered/ppmo-notices.json`.
- The collector extracts article titles and original PPMO article URLs, deduplicates by URL and keeps entries unverified.
- PPMO's category may contain deadline extensions, e-GP system announcements, addenda and other notices, not just new tender opportunities. Every candidate therefore starts as kind `other` and needs human classification.
- The collector does not download bidding documents, extract bid security/deadlines or publish candidates to the public notice API.
- If the listing request fails with a timeout or connection reset, retry later; do not treat the result as zero notices.

## Important scope limitation
A national source directory is not the same as complete national coverage. Local bodies, public enterprises and other issuers may publish outside the e-GP portal. Do not claim all 753 local governments or every auction publisher is integrated until each source is discovered, checked and monitored.

## Run checks and imports
- `npm run sources:check` checks whether registered official pages respond and writes the latest results to `data/health/latest.json`.
- A timeout or connection error means the checker could not reach that URL from its network. It does not mean there are no notices.
- The checker does not scrape, extract or verify notices.
- `npm run notices:import -- data/import-example.json` imports manually researched records. Imports are always marked unverified.
- Records are visible through the public API only after a reviewer changes verification to official in `data/notices.json` after checking the original notice, document, status and deadline.

## Verification checklist
1. Confirm issuing entity and notice number against the original official page/document.
2. Confirm notice type and publication date.
3. Check deadline and timezone (Nepal Standard Time, UTC+05:45); check amendments/cancellations.
4. Capture bid security, document fee and estimated cost only when explicitly stated.
5. Keep original source and document URLs.
6. Record reviewer and last-verified timestamp in the operational audit process.
7. Do not bypass authentication, CAPTCHA, rate limits or access controls. Respect terms and robots policies.

## Next production work
- Obtain permission/API/export guidance from PPMO for reliable automated e-GP ingestion.
- Add source-specific adapters only after public access method and terms are confirmed.
- Use a persistent database and authenticated reviewer workflow before enabling public publishing.
- Add scheduled jobs and alert delivery only after data quality and source coverage tests pass.

## Enrich discovered PPMO candidates

After running `npm run collect:ppmo`, run `npm run enrich:ppmo`.
- The enrichment worker visits up to 30 article pages by default, sequentially, with a delay between requests. Set `PPMO_DETAIL_LIMIT=60` to process up to 60 per run; set `PPMO_DELAY_MS=1200` for a slower crawl.
- Output is written to `data/discovered/ppmo-enriched.json`; the original discovery file is not modified.
- It attempts to repair common UTF-8/Latin-1 mojibake in Nepali titles, extracts article text and linked PDF/Office documents, and suggests notice type and CHITRANYA-relevant categories.
- These are machine suggestions only. The output remains unverified and is never published to the public notice API. Confirm every notice and document manually before importing or publishing.
- Requests are sequential and rate-limited. If PPMO returns errors or blocks access, stop and retry later; do not evade access controls.

## Automated daily discovery

GitHub Actions workflow `.github/workflows/ppmo-discovery.yml` is configured to run daily at 06:15 UTC (12:00 noon Nepal time) and can also be started manually from the repository's Actions tab. It discovers candidates, enriches up to 40 article pages and stores the JSON outputs as a 14-day workflow artifact. It does not commit scraped data, alter the public API or mark notices official. Download the artifact from the completed workflow run for review.

## Discover DMPC auctions and notices

Run `npm run collect:dmpc` to inspect the official Department for Management of Proceeds of Crime archive at https://dmpc.moha.gov.np/en/archive. Results are saved to `data/discovered/dmpc-notices.json`, deduplicated by official article URL, and kept unverified. The daily GitHub Actions discovery workflow also runs this collector. DMPC is one issuer only; it is not a complete nationwide auction source.

## Resumable enrichment and human review shortlist

The PPMO enrichment command now skips article pages already marked fetched in `data/discovered/ppmo-enriched.json`. Run `npm run enrich:ppmo` repeatedly to process the next pending batch; failed pages remain eligible for retry. It does not refetch successful pages on every run. After the batches are complete, run `npm run review:ppmo` to create:
- `data/discovered/ppmo-review.csv` — spreadsheet-ready shortlist with blank reviewer decision/notes columns.
- `data/discovered/ppmo-review.json` — machine-suggested opportunity records.

The shortlist is only a triage aid. Keyword classification can miss notices or produce false positives. A reviewer must open each original notice and attachments, confirm issuer, procurement type, publication date, deadline, bid security, amendments and whether the opportunity is still open. Never publish based on the machine suggestion alone.

## Enrich and review DMPC auction candidates

After `npm run collect:dmpc`, run `npm run enrich:dmpc`.
- The worker processes up to 10 DMPC article pages per run by default. Set `DMPC_DETAIL_LIMIT=25` to process a larger batch (maximum 50); set `DMPC_DELAY_MS=1500` for a slower request interval.
- Results are saved to `data/discovered/dmpc-enriched.json`. Successfully fetched pages are skipped on later runs; failed pages can be retried.
- The worker extracts article text and linked PDF/Office documents and suggests whether an entry may concern an auction or tender. These are machine suggestions only.
- Run `npm run review:dmpc` to create `data/discovered/dmpc-review.csv` and `data/discovered/dmpc-review.json` for human triage.
- DMPC is a single department. Do not treat its archive as a nationwide auction register, and do not publish candidates without checking the issuing authority, asset description, legal basis, deadline, amendments and current status.
