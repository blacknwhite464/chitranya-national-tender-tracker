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
