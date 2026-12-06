# System Architecture — TRUSTLENS AI

TRUSTLENS AI separates deterministic forensics, privacy protection, network-isolated infrastructure checks, and AI reasoning into clear layers.

## High-Level Data Flow

```mermaid
sequenceDiagram
  actor User
  participant UI as React Client (src/)
  participant PII as PII Redactor (piiDetector.ts)
  participant API as Express API (server.ts)
  participant Rules as Deterministic Engine (scamRules.ts / emailParser.ts)
  participant Net as SSRF-Safe DNS/TLS (dnsInspector.ts)
  participant Intel as Threat Intel (threatIntel.ts)
  participant AI as Gemini Engine (geminiService.ts)

  User->>UI: Paste text, URL, email headers, or upload file
  UI->>PII: Scan & optionally mask OTP / Card / Aadhaar
  UI->>API: POST /api/analyze (or /website/inspect, /email/analyze)
  API->>API: Validate schema (Zod) + MIME/Magic Bytes
  API->>Rules: Extract URLs, UPI URIs, phones, emails, red flags
  API->>Net: Resolve public DNS (A/MX/TXT/_dmarc) & TLS cert
  alt External Consent Enabled & API Keys Configured
    API->>Intel: Query Web Risk / URLScan (private) / PhishTank / VirusTotal
  else Consent Disabled or Keys Missing
    API->>Intel: Return honest skipped_consent / unconfigured status
  end
  API->>AI: Send untrusted submission inside <untrusted_submission> + structured context
  AI-->>API: Structured JSON (verdict, risk_score, red_flags, actions)
  API-->>UI: Normalized ScanReport JSON
  UI->>User: Interactive Report + PDF/JSON export + localStorage Vault
```

## Module Breakdown

| Path | Responsibility |
| --- | --- |
| `server.ts` | Express app factory (`createApp`), security headers, sliding-window rate limiter, Multer in-memory upload + signature verification, score merging, error handling, and Vite/static SPA serving. |
| `server/geminiService.ts` | `@google/genai` integration with timeout guard (`GEMINI_TIMEOUT_MS`), transient retry logic (`429`/`503`), prompt-injection isolation tags, and resilient JSON extraction & normalization. |
| `server/dnsInspector.ts` | SSRF-hardened DNS (`resolve4`, `resolveMx`, `resolveTxt`, `_dmarc`) and TLS handshake certificate inspector. |
| `server/threatIntel.ts` | Optional adapters for Google Web Risk, URLScan.io (private visibility), PhishTank, and VirusTotal with `8s` `AbortSignal.timeout`. |
| `src/utils/scamRules.ts` | Pure indicator extractor, lexical URL analyzer, UPI URI parser, deterministic India + global scam pattern detector, and risk tier classifier. |
| `src/utils/emailParser.ts` | RFC-822 header unfolding, `Authentication-Results` (`SPF`/`DKIM`/`DMARC`) parsing, display-name/`Reply-To`/`Return-Path` mismatch detection, and attachment discovery. |
| `src/utils/piiDetector.ts` | Client-side detector & redactor for OTPs, cards, Aadhaar-format numbers, passwords/PINs, phones, and emails. |
| `src/utils/storage.ts` | Privacy-aware `localStorage` persistence for scan reports, privacy settings, theme, and Security Academy progress. |
| `src/utils/reportExport.ts` | Plain-text summary formatter, JSON download, and multi-page PDF generator (`jsPDF`). |

## Risk Score Merging Policy

1. External threat-intel confirmed matches (`status === 'matched'`) elevate the final score floor (`>= 88` for universal scans, `>= 90` for website inspector) so confirmed malicious URLs are never downplayed.
2. When deterministic local rules score higher than AI output, the backend computes a conservative weighted blend (`deterministic * 0.4 + ai * 0.6`, or `deterministic + authBonus` for spoofed email headers).
3. Final classification bands are strictly enforced by `classifyRiskScore`:
   - `80–100`: `critical` (`likely_scam`)
   - `60–79`: `high` (`likely_scam`)
   - `30–59`: `medium` (`suspicious`)
   - `0–29`: `low` (`likely_safe`)
   - Missing context with zero indicators: `unknown` (`insufficient_evidence`)
