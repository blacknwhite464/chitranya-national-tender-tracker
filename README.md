# CHITRANYA NATIONAL TENDER TRACKER

Public Nepal-wide tender and auction discovery platform.

## Status
Initial repository bootstrap. Live official source connectors are not yet enabled. Do not treat demo records or unverified notices as open opportunities.

## Planned capabilities
- Federal, provincial and local procurement notice discovery
- Tender and auction search, filters and deadline tracking
- Official source attribution and last-verified timestamps
- Document extraction with confidence scoring and human review
- Supplier category matching and alerts

## Development principles
- Use official public sources and permitted access methods only.
- Preserve original notice URLs and publication metadata.
- Never label a notice as open unless its status and deadline are verified from the issuing authority.
- Keep secrets and service-account credentials out of the public repository.

## Roadmap
1. Public dashboard and normalized notice schema
2. Official PPMO e-GP and source registry assessment
3. Local-government and provincial source directory
4. Scheduled source adapters, deduplication and health monitoring
5. PDF extraction, manual verification and confidence scoring
6. User accounts, saved searches and alerts
7. Auction sources and production hardening
