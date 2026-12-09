# Data collection workers

Use independent source adapters for PPMO e-GP, local governments, provincial offices, public enterprises and auction issuers.

Each adapter must record the official source URL, permitted access method, terms/robots review, polling interval and last successful fetch. Fetch public pages/files conservatively; do not bypass login, CAPTCHA or access controls. Preserve original notice identifiers, dates and attachment URLs. Normalize, deduplicate and queue records for verification. Only verified records become public.

No live collector is enabled in this bootstrap. PPMO integration must first be assessed against the portal's current public interface and permitted access methods. Add adapters one by one after testing.
