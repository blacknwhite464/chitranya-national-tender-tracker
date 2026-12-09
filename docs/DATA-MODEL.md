# Firestore collections

## notices/{noticeId}
`title`, `normalizedTitle`, `type` (tender|auction), `organization`, `province`, `district`, `localLevel`, `category`, `subcategory`, `description`, `publishedAt`, `deadline`, `estimatedValueNpr`, `bidSecurityNpr`, `tenderFeeNpr`, `sourceId`, `sourceName`, `sourceUrl`, `sourceNoticeId`, `verification` (official|secondary|unverified), `visibility` (public|private), `status`, `attachments`, `extractionConfidence`, `createdAt`, `updatedAt`, `lastVerifiedAt`.

## sources/{sourceId} (private)
Official URL, authority level, access method, terms/robots review, enabled flag, polling interval, health and last successful run.

## ingestionRuns/{runId} (private)
Source ID, start/end, status, fetched/created/duplicate/error counts and error summary.

## users/{uid}
Display name, email, role, saved notice IDs and alert preferences.

Public reads must be limited to records explicitly marked `visibility=public` and `verification=official`. Client writes are denied; ingestion runs under a trusted server identity.
