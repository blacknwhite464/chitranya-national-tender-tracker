# Operations and data integrity
## Current official source register
- Nepal e-GP / PPMO: https://bolpatra.gov.np/ — national procurement portal. It exposes published projects, public entities and procurement categories.
- PPMO: https://ppmo.gov.np/ — procurement oversight notices, amendments, rules and guidance.
- DMPC notices: https://dmpc.moha.gov.np/en/page/notice — a specific government department's notices include auction/disposal examples. It is not a complete national auction register.

## Important scope limitation
A national source directory is not the same as complete national coverage. Local bodies, public enterprises and other issuers may publish outside the e-GP portal. Do not claim all 753 local governments or every auction publisher is integrated until each source is discovered, checked and monitored.

## Run checks
npm run sources:check checks whether registered official pages respond. It does not scrape notices.
npm run notices:import -- data/import-example.json imports manually researched records. Imports are always marked unverified.
Records are visible through the public API only after a reviewer changes verification to official in data/notices.json after checking the original notice, document, status and deadline.

## Verification checklist
1. Confirm issuing entity and notice number against the original official page/document.
2. Confirm notice type and publication date.
3. Check deadline and timezone (Nepal Standard Time, UTC+05:45); check amendments/cancellations.
4. Capture bid security, document fee and estimated cost only when explicitly stated.
5. Keep original source and document URLs.
6. Record reviewer and last-verified timestamp in the operational audit process.
7. Do not bypass authentication, CAPTCHA, rate limits or access controls. Respect terms and robots policies.

## Future production work
- Obtain permission/API/export guidance from PPMO for reliable automated e-GP ingestion.
- Add source-specific adapters only after public access method and terms are confirmed.
- Use a persistent database and authenticated reviewer workflow before enabling public publishing.
- Add scheduled jobs and alert delivery only after data quality and source coverage tests pass.
