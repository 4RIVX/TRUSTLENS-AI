# TRUSTLENS AI — Hackathon Submission Document

## A. Project Title & Track

- **Project Name:** TRUSTLENS AI
- **Tagline:** See Through the Deception.
- **Event:** PromptWars x Sphoorthy Engineering College (Hack2Skill)
- **Participation Type:** Individual / Solo
- **Repository:** https://github.com/4RIVX/TRUSTLENS-AI

---

## B. Problem Statement

Digital scams across India and globally increasingly exploit multi-channel social engineering—combining lookalike banking URLs (`.xyz` / punycode), WhatsApp "Digital Arrest" intimidation, fraudulent UPI cashback/collect QR codes, spoofed emails, sideloaded Android APKs, and remote-access apps like AnyDesk. Most consumer tools either inspect only bare URLs, require users to visit risky links, upload sensitive OTPs/Aadhaar numbers without redaction, or return opaque "high risk" labels without actionable evidence.

---

## C. Proposed Solution

**TRUSTLENS AI** provides a single, privacy-first investigation workspace that pairs **deterministic security forensics** with **structured Gemini AI reasoning**:

1. Never visits or executes untrusted webpage HTML directly from user browsers or the server.
2. Detects and masks sensitive user PII (OTPs, payment cards, Aadhaar-format numbers, PINs) locally before backend submission.
3. Evaluates suspicious submissions through a layered pipeline: local pattern/UPI/email/URL rules + SSRF-safe DNS/TLS inspection + consent-gated threat intelligence + schema-constrained Gemini multimodal analysis.
4. Outputs transparent, evidence-attributed investigation reports exportable as PDF, JSON, or plain-text summaries, paired with multilingual Copilot guidance (`English`, `Tamil`, `Hindi`) and verified Indian cybercrime response steps (`1930`, `cybercrime.gov.in`).

---

## D. Key Innovations & Technical Highlights

- **Hybrid Deterministic + AI Scoring:** Local regex/lexical/header forensics run deterministically before and alongside `@google/genai` structured JSON output, preventing prompt injections inside `<untrusted_submission>` tags from overriding clear technical indicators (`spf=fail`, `hdfc-kyc-verify.xyz`, `upi://collect`).
- **Evidence Attribution & Honesty Guarantees:** Every red flag explicitly carries its source (`local_rule`, `ai_inference`, or `external_intel`), and unconfigured threat-intel keys are surfaced transparently as `unconfigured` rather than fabricated "clean" results.
- **SSRF & Upload Hardening:** Server-side DNS/TLS inspection blocks loopback, RFC1918 private subnets, CGNAT (`100.64.0.0/10`), link-local/cloud metadata (`169.254.169.254`), IPv4-mapped IPv6 (`::ffff:127.0.0.1`), and `.internal` hostnames. File uploads enforce paired extension/MIME checks plus binary magic-byte signature validation in memory (zero temp disk writes).
- **QR & UPI Anti-Trap Design:** Client-side `jsQR` decoding inspects payment URIs (`pa`, `pn`, `am`, `tn`) and phishing links safely without auto-opening URLs or invoking payment apps.

---

## E. Architecture Summary

- **Frontend (`/src`):** React 19 + TypeScript + Tailwind CSS v4 SPA featuring 15 workspace views, `Ctrl/Cmd+K` Command Palette, semantic Light & Precision Dark themes, custom SVG brand suite (`TrustLensLogo.tsx`), and local-first `localStorage` vault.
- **Shared Core Logic (`/src/utils`):** `scamRules.ts`, `emailParser.ts`, `piiDetector.ts`, `storage.ts`, and `reportExport.ts` decoupled for fast unit testing.
- **Backend (`/server.ts`, `/server/*`):** Dependency-injectable Express 4 server exposing 7 REST API routes (`/api/health`, `/api/analyze`, `/api/website/inspect`, `/api/email/analyze`, `/api/identity/check`, `/api/copilot`, `/api/intel/lookup`), rate limiting, security headers, and Vite/static SPA serving.

---

## F. Tech Stack

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Express 4 · Multer 2 · Zod 4 · `@google/genai` · `jsqr` · `jspdf` · Recharts · Motion · Lucide Icons · Node.js `node:test` + `tsx` · Docker · GitHub Actions.

---

## G. Real-World Impact & Target Users

Designed for everyday banking/UPI users, students, families, and first-time digital citizens—especially across India where regional language guidance (`Tamil`, `Hindi`, `English`) and immediate `1930` / `cybercrime.gov.in` escalation steps reduce reaction time during active scam attempts.

---

## H. Security & Privacy Architecture

- API keys (`GEMINI_API_KEY`, optional threat-intel keys) remain strictly server-side in environment variables.
- Auto-redaction strips OTPs, card numbers, and Aadhaar-format numbers client-side by default.
- Original submitted snippets are **not** stored in local scan history unless explicitly enabled by the user.
- URLScan.io submissions enforce `visibility: "private"` when enabled with consent.
- Copilot markdown rendering uses pure React JSX (`renderSafeText`) with zero `dangerouslySetInnerHTML`.

---

## I. Verification & Test Results

- `npm run lint` (`tsc --noEmit`): 0 TypeScript errors.
- `npm test`: **28/28 tests passing** (`src/utils/scamRules.test.ts`, `server/security.test.ts`, `server/api.test.ts`) without requiring paid external keys.
- `npm run build`: clean Vite production bundle output (`dist/`).
- Browser verification via headless Chromium (`playwright-cli`): verified Desktop (`1440x900`) and Mobile (`390x844`) layouts with 0 console errors and 0 horizontal overflow.

---

## J. Limitations & Honest Disclosures

- External threat-intel providers (`Google Web Risk`, `URLScan.io`, `PhishTank`, `VirusTotal`) require user-supplied API keys; without keys they report `unconfigured`.
- No private telecom caller registry or bank KYC API exists; standalone phone/UPI lookups without context return `insufficient_evidence`.
- Camera QR scanning requires a device camera and browser media permission; file upload and manual payload inspection work everywhere.

---

## K. Deployment Readiness

Includes multi-stage non-root `Dockerfile`, `.dockerignore`, `.github/workflows/ci.yml`, `NODE_ENV=production` start script, and `/api/health` readiness endpoint.

---

## L. Future Roadmap

1. Optional encrypted cloud sync / exportable signed forensic audit bundles.
2. Live WHOIS / domain registration age enrichment via RDAP with SSRF protections.
3. Browser extension companion for real-time link hover pre-screening.
4. Additional Indian regional languages (`Telugu`, `Kannada`, `Malayalam`, `Bengali`, `Marathi`).
