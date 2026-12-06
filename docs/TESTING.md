# Testing Guide — TRUSTLENS AI

TRUSTLENS AI uses Node.js's built-in `node:test` runner with `tsx --test` so all deterministic rules, security guards, and HTTP API routes execute rapidly without requiring paid API keys.

## Running Tests

```bash
# Typecheck
npm run lint

# Run all 28 unit and HTTP integration tests
npm test

# Production build check
npm run build
```

## Test Suites

### 1. Deterministic Rules, Parsers & Client Utilities (`src/utils/scamRules.test.ts` — 13 tests)
- Brand impersonation URL detection (`hdfc-kyc-verify.xyz`), URL shorteners, punycode (`xn--`), direct IP URLs, and official domain non-false-positive verification.
- Invalid/empty URL handling.
- UPI pull/collect/cashback URI parsing (`upi://pay?...`).
- `jsQR` module verification on raw RGBA pixel frames.
- India-specific "Digital Arrest", remote-access (`AnyDesk`), and APK social-engineering detection.
- Risk classification boundaries (`0`, `29`, `30`, `59`, `60`, `79`, `80`, `100`, `insufficient_evidence`).
- Raw RFC-822 email header parsing (`SPF`, `DKIM`, `DMARC`, `Reply-To`/`Return-Path`/Display-Name mismatch, `Received` hops, attachment names).
- Client-side PII detection and redaction (`OTP`, `Aadhaar`, `Card` masking without corrupting normal text).
- Distinct extraction of UPI handles (`name@okicici`) vs standard email addresses.
- `localStorage` vault CRUD lifecycle (`saveScanReport`, snippet suppression when disabled, `deleteScanReport`, `clearScanHistory`, privacy settings persistence).
- Plain-text report summary formatting (`formatReportSummaryText`).

### 2. Backend Security, SSRF & AI Guardrails (`server/security.test.ts` — 7 tests)
- `isPrivateOrReservedIp`: blocks IPv4 loopback, RFC1918 (`10.x`, `172.16-31.x`, `192.168.x`), CGNAT (`100.64.0.0/10`), cloud metadata (`169.254.169.254`), multicast/reserved, IPv6 ULA/link-local (`fc00::/7`, `fe80::/10`), and IPv4-mapped IPv6 (`::ffff:127.0.0.1`, `::ffff:7f00:0001`).
- `isSafePublicHostname`: rejects `localhost`, `*.local`, `*.internal`, `metadata.google.internal`, and IP literals.
- DNS/TLS inspector isolation: verifies internal/blocked targets are rejected cleanly without outbound sockets.
- External threat-intel safety: blocks private/non-HTTP URLs, enforces user consent (`skipped_consent`), and reports unconfigured keys honestly.
- `parseGeminiJsonResponse` & `normalizeGeminiAnalysisOutput`: strips markdown code fences, clamps risk scores (`0–100`), falls back safely on invalid enums, and rejects corrupted output cleanly.
- File upload validation: verifies extension + MIME pairing and binary magic-byte signatures (`PNG`, `JPEG`, `WEBP`, `PDF`, and NUL-free `EML`/`TXT`).

### 3. Backend HTTP Integration Suite (`server/api.test.ts` — 8 tests)
Spins up `createApp(mockDeps)` on an ephemeral `127.0.0.1:0` port and executes real HTTP `fetch` requests against all Express routes:
- `GET /api/health` diagnostics + security headers (`X-Content-Type-Options: nosniff`, `X-Powered-By` stripped).
- `POST /api/analyze` empty submission `400` validation and full hybrid report merging.
- `POST /api/analyze` multipart upload enforcement (rejects `.exe` MIME and spoofed `.png` bytes, accepts valid PNG magic bytes).
- `POST /api/website/inspect` URL validation and DNS/TLS + lexical report enrichment.
- `POST /api/email/analyze` header auth failure (`spf=fail`, `dmarc=fail`) risk score boosting.
- `POST /api/identity/check` `insufficient_evidence` guard for standalone identifiers without context.
- `POST /api/copilot` malformed JSON `400` recovery and multilingual response handling.
- `POST /api/intel/lookup` and sliding-window `429` rate limiting.
