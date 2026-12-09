# Contract award tracking

## Public data source
- PPMO e-GP public contract-record search: https://bolpatra.gov.np/egp/loadContractRecordsListPublic
- Issuing entity award notices, including Department of Roads contract award notices.
- PPMO bidding documents specify publication of contract award information, including procurement name, IFB number, successful bidder and contract price.

## Record lifecycle
1. Notice published / tender open
2. Intention to award / Letter of Intent
3. Letter of Acceptance / notification of award
4. Contract signed / public contract record
5. Contract ongoing / completed / terminated

Never promote an intention-to-award notice to a final award without supporting evidence.

## Data contract
Required fields: id, tenderTitle, issuer, winner, sourceUrl, verification. Optional fields include contractId, ifbNumber, contractAmountNpr, contractDate, province, district, municipality, category, status, documentUrl and lastCheckedAt.

Only records with verification=official appear at /api/awards. Do not invent missing winner names or amounts. Preserve the original notice and distinguish intent-to-award from signed contract records.
