# Beta access policy

- Free, invitation-based access only.
- BYOK is the default and only mode: customers supply and own their provider API keys, and pay
  their own provider bills directly. SpendGuard charges nothing during the beta.
- No SpendGuard subscription charges. Billing, pricing pages, subscription selection, and
  upgrade controls remain hidden from beta users. Existing Stripe/subscription backend
  infrastructure is preserved (not deleted) for later commercialisation, but note it is
  currently **unenforced** even when present (`RELEASE_BLOCKERS.md` #4) — "hidden" is a UI
  decision, not a security boundary, and should not be treated as one.
- No unlimited-service guarantee. No managed inference. No customer credit purchasing.
- Known limitations to communicate honestly to any invited agency before they route real
  traffic: streaming (SSE) is not supported today (hard rejection, not a silent failure); audit
  log immutability is enforced by convention only, not by the database, as of this writing;
  encryption key rotation has no supported path yet.
- Data retention and service-availability policy, privacy policy, and terms of service
  appropriate for a beta: not drafted as part of this Phase 0 pass — flag as an open item for
  Phase 7 (closed beta prep), and note that legal/privacy terms should get qualified review
  before publishing, not be written from assumptions.
