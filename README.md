# CHITRANYA NATIONAL TENDER TRACKER

Public Nepal-wide tender and auction discovery platform.

## Current working foundation
- Responsive public dashboard with search and filters for verified notices.
- JSON notice API that deliberately returns only records reviewed and marked official.
- Initial official source register for Nepal e-GP, PPMO and a government department auction notice page.
- Source availability checker (does not scrape or claim tender records).
- JSON import utility with duplicate-resistant IDs; every imported notice remains unverified.
- Data-integrity and source-coverage operating guidance.

## Run locally
npm install
npm run dev

## Check official source availability
npm run sources:check

This performs a polite HTTP availability check against the registered public pages. It is not a tender scraper.

## Import researched notices
npm run notices:import -- data/import-example.json

All imports are unverified by default. Review the original notice, issuing entity, deadline, amendments and documents before changing a record to verification=official in data/notices.json.

## Important coverage status
The national e-GP portal is the primary procurement source. PPMO is the oversight authority. The listed auction page is only one known publisher. This repository does not yet have permission/API-backed automated e-GP ingestion, full 753-local-government coverage, or a complete national auction register. Do not interpret source registration as complete notice coverage.

## Principles
- Preserve original source URLs and publication metadata.
- Do not bypass authentication, CAPTCHA, rate limits or access controls.
- Keep secrets and service-account credentials out of the public repository.
- Never display an unverified record as a verified opportunity.
- Deadlines should be stored with explicit Nepal Standard Time offsets where available.

## Deploy the public website

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the Vercel deployment steps. This project needs a Next.js server runtime; GitHub Pages static hosting is not supported by its API routes.
