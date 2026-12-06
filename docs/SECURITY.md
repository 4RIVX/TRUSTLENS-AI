# Security & Privacy Controls — TRUSTLENS AI

## 1. Secrets & Credential Isolation
- `GEMINI_API_KEY` and optional provider keys (`GOOGLE_WEB_RISK_API_KEY`, `URLSCAN_API_KEY`, `PHISHTANK_API_KEY`, `VIRUSTOTAL_API_KEY`) are read **only** on the Express backend (`server/*`).
- Never bundle keys into Vite `VITE_*` browser variables.
- `/api/health` exposes only boolean availability flags (`true` / `false`), never key values.

## 2. SSRF Protection (`server/dnsInspector.ts`, `server/threatIntel.ts`)
- Before DNS lookup or TLS handshake, hostnames are validated via `isSafePublicHostname()` (rejecting `localhost`, `*.local`, `*.internal`, `metadata.google.internal`, `.arpa`, and IP literals).
- Resolved IPv4/IPv6 addresses are screened via `isPrivateOrReservedIp()` covering `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10` (CGNAT), `127.0.0.0/8`, `169.254.0.0/16` (cloud metadata), `172.16.0.0/12`, `192.168.0.0/16`, `224.0.0.0/4`, `240.0.0.0/4`, IPv6 `::`, `::1`, `fc00::/7`, `fe80::/10`, `ff00::/8`, and IPv4-mapped IPv6 (`::ffff:*` dotted and hex forms).
- `inspectTlsCertificate()` explicitly validates a public resolved IP before opening a `tls.connect` socket and enforces a `3000ms` handshake timeout.
- Arbitrary target webpage HTML is **never** fetched or rendered by the server or browser.

## 3. File Upload Validation (`server.ts`)
- Uses `multer.memoryStorage()` with an `8 MB` hard limit—no temporary files are written to disk.
- Enforces paired extension-to-MIME validation (`isAllowedUploadDescriptor`) and inspects binary magic-byte signatures (`PNG`, `JPEG`, `WEBP`, `PDF`) and NUL-byte exclusion (`EML`, `TXT`) before processing.
- Dedicated error middleware maps oversized uploads (`LIMIT_FILE_SIZE`) cleanly to HTTP `413` and invalid files to HTTP `400`.

## 4. Prompt-Injection Isolation (`server/geminiService.ts`)
- Untrusted user submissions are wrapped inside explicit `<untrusted_submission>...</untrusted_submission>` boundaries with system instructions directing the model never to execute embedded prompts.
- Structured JSON Schema (`responseMimeType: 'application/json'`) constrains fields, and `normalizeGeminiAnalysisOutput()` validates/clamps all numeric bounds and enums.
- Upstream requests enforce configurable timeouts (`GEMINI_TIMEOUT_MS`, default `25s`) and retry transient `429`/`503` responses with exponential backoff.

## 5. HTTP Hardening & Privacy Controls
- Express disables `X-Powered-By` and sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`, and `X-DNS-Prefetch-Control: off`.
- Sliding-window `/api/*` rate limiter (`80 req/min/IP` default) includes bounded map pruning to prevent memory exhaustion.
- Client-side `piiDetector.ts` warns and masks OTPs, card numbers, and Aadhaar digits before backend submission (`autoRedactPiiBeforeSend: true` by default).
- Scan history stays in browser `localStorage` and suppresses original text snippets by default (`saveOriginalSnippetInHistory: false`).
- External threat-intel requests require explicit consent and enforce `AbortSignal.timeout(8000)`; URLScan.io always uses `visibility: "private"`.
