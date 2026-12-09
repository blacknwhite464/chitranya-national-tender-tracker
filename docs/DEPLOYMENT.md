# Deployment — CHITRANYA NATIONAL TENDER TRACKER

## Recommended host: Vercel

This project uses Next.js App Router and server-side API routes that read the repository data files. Deploy it as a **Next.js application**, not as a static GitHub Pages site.

1. Open https://vercel.com/new
2. Sign in to Vercel.
3. Choose **Import Git Repository** and select `blacknwhite464/chitranya-national-tender-tracker`.
4. Framework preset: **Next.js** (auto-detected).
5. Build command: `npm run build`.
6. Install command: `npm install`.
7. No environment variables are required for the current read-only public site.
8. Click **Deploy**. Vercel will provide a public `.vercel.app` URL.
9. In Vercel Project Settings → Git, keep Production Branch set to `main`. Future pushes to `main` will trigger deployments.

## Routes to smoke-test after deployment

- `/` — public overview
- `/tenders` — verified tender notices
- `/auctions` — verified auction notices
- `/awards` — official contract award records
- `/sources` — registered public sources
- `/review` — discovery candidates (unverified; not an approval console)
- `/api/notices`, `/api/awards`, `/api/discovered`, `/api/sources` — read-only APIs

## Current production limitations

- The site is read-only. It has no authenticated administrator or persistent database yet.
- The scheduled collector workflow stores discovery JSON as GitHub Actions artifacts. It does **not** automatically commit data into the production site.
- The PPMO/e-GP, DMPC and DoR collectors discover candidates; they do not prove complete coverage of every public body.
- Public verified tender and auction feeds only show rows manually verified in `data/notices.json`.
- Contract award entries in `data/awards.json` link to the issuing agency's official award notices. The current list is not a complete national contract register.
- Do not deploy a static export: the API routes require a Next.js server runtime.

## Operational schedule

The GitHub Actions discovery workflow is scheduled daily. Run it manually from GitHub → Actions → Scheduled government notice discovery → Run workflow when an immediate refresh is needed. Download its artifact to inspect discovered candidates.
