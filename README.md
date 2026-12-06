# TRUSTLENS AI

**See Through the Deception.**

TRUSTLENS AI is an AI-powered digital scam intelligence and consumer protection platform designed to analyze suspicious URLs, SMS/WhatsApp messages, email headers, payment QR codes, screenshots, PDFs, and phone/UPI identifiers before users interact with them or authorize transactions.

- **Repository:** https://github.com/4RIVX/TRUSTLENS-AI
- **Hackathon:** PromptWars x Sphoorthy Engineering College (Hack2Skill)
- **Participation:** Individual / Solo

---

## Screenshots

| Landing & Product Showcase | Security Overview Workspace |
| --- | --- |
| ![Landing Hero](docs/screenshots/01-landing-hero.png) | ![Security Overview](docs/screenshots/02-security-overview.png) |

| Forensic Investigation Report | Email Security Lab |
| --- | --- |
| ![Investigation Report](docs/screenshots/03-investigation-report.png) | ![Email Security Lab](docs/screenshots/04-email-security-lab.png) |

---

## Key Capabilities

1. **Universal Scam Scanner (`New Scan`)**: Multi-modal inspection for 18 categories (`url`, `sms`, `whatsapp`, `email`, `upi_payment`, `qr_code`, `screenshot`, `pdf`, `job_offer`, `investment`, `loan_offer`, and more) with drag-and-drop file upload (`PNG`, `JPG`, `WEBP`, `PDF`, `EML`, `TXT` up to 8 MB).
2. **Website & URL Inspector**: Lexical brand lookalike detection (`hdfc-kyc-verify.xyz`, `sbi`, `icici`, `paytm`, `amazon`, etc.), punycode/IDN homograph detection (`xn--`), shortener flagging, live DNS record lookup (`A`, `MX`, `TXT`, `_dmarc`), and isolated TLS certificate inspection—without executing target site HTML in the user's browser.
3. **Email Security Lab**: Raw RFC-822 / `.eml` header parser checking `SPF`, `DKIM`, `DMARC`, `Reply-To`, `Return-Path`, `From` display-name spoofing, `Received` hop traces, and attachment filenames.
4. **QR Code Scanner & UPI URI Parser**: Client-side image & camera QR decoding via `jsQR` (`Never auto-navigates`) plus `upi://` URI parsing (`pa`, `pn`, `am`, `tn`, collect/mandate cashback fraud warnings).
5. **Multilingual AI Security Copilot**: Interactive Q&A and screenshot inspection supporting **English**, **Tamil (`தமிழ்`)**, and **Hindi (`हिन्दी`)** with safe markdown rendering.
6. **Client-Side PII Protection**: Real-time detection and optional redaction of OTPs, payment card digits, Aadhaar-format numbers, and password/PIN values before sending text to the backend.
7. **Evidence-Backed Reports & Exports**: Structured risk index (`0–100`), verdict classification (`likely_scam`, `suspicious`, `likely_safe`, `insufficient_evidence`), red-flag attribution (`local_rule`, `ai_inference`, `external_intel`), PDF export (`jsPDF`), JSON export, and plain-text copy.
8. **Local-First Vault & Emergency Response**: Browser `localStorage` scan history with opt-in snippet retention, `Ctrl/Cmd+K` Command Palette, Security Academy quizzes, and India Cyber Fraud Helpline (`1930` / `cybercrime.gov.in` / RBI Sachet / Chakshu) guidance.

---

## System Architecture

```mermaid
flowchart TB
  User[Browser Client - React 19 + Tailwind CSS v4] --> PII[Client-Side PII Detector & Redactor]
  User --> QR[Client-Side jsQR Decoder & Canvas]
  PII --> API[Express API Server - server.ts]
  QR --> API

  API --> Upload[Multer Memory Storage + Magic-Byte Validator]
  API --> Rules[Deterministic Rule Engine - scamRules.ts & emailParser.ts]
  API --> DNS[SSRF-Guarded DNS & TLS Inspector - dnsInspector.ts]
  API --> Intel[Consent-Gated Threat Intel - threatIntel.ts]
  API --> Gemini[Gemini AI Pipeline - geminiService.ts]

  Intel -. Optional API Keys .-> Ext[(Google Web Risk / URLScan / PhishTank / VirusTotal)]
  Gemini --> GoogleAI[(Google Gemini API - @google/genai)]

  API --> Report[Normalized ScanReport JSON]
  Report --> Vault[(Browser localStorage Vault)]
  Report --> Export[jsPDF / JSON / Text Summary]
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion, Recharts, `jsqr`, `jspdf`
- **Backend:** Node.js 22, Express 4, Multer 2 (in-memory upload processing), Zod 4, `tsx`
- **AI Engine:** `@google/genai` (configurable via `GEMINI_MODEL`, default `gemini-4-hydrogen`)
- **Testing:** `node:test` + `node:assert/strict` executed via `tsx --test`

---

## Local Setup & Run Instructions

### Prerequisites

- **Node.js** `>= 20` (tested on Node `22`) or **Bun** `>= 1.1`
- A **Google Gemini API Key** (`GEMINI_API_KEY`) for live AI classification and Copilot responses

### 1. Install Dependencies

```bash
bun install
# or
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env`:

```env
GEMINI_API_KEY="your_gemini_api_key"
GEMINI_MODEL="gemini-4-hydrogen"
GEMINI_TIMEOUT_MS="25000"
PORT="3000"
```

Optional server-side external threat-intelligence keys (leave blank if unused; the UI reports unconfigured providers transparently):

- `GOOGLE_WEB_RISK_API_KEY`
- `URLSCAN_API_KEY` (always submitted with `visibility: "private"`)
- `PHISHTANK_API_KEY`
- `VIRUSTOTAL_API_KEY`

### 3. Run in Development Mode

```bash
npm run dev
```

Open `http://localhost:3000` (or `http://localhost:3000/?view=landing` for the product landing view).

### 4. Build & Run in Production Mode

```bash
npm run build
npm start
```

---

## Testing & Verification

Run TypeScript typechecking, unit tests, and backend HTTP integration tests (no paid API keys required):

```bash
npm run lint
npm test
npm run build
```

See [docs/TESTING.md](docs/TESTING.md) for the complete breakdown of all 28 automated tests.

---

## Documentation Index

- [Submission Summary](SUBMISSION.md) — Hackathon overview, problem statement, innovation, and verification summary
- [Architecture Guide](docs/ARCHITECTURE.md) — Request flow, scoring logic, and data privacy boundaries
- [Feature Inventory](docs/FEATURES.md) — Honest implementation status of all 17 platform modules
- [Security & Hardening](docs/SECURITY.md) — SSRF blocking, upload signature checks, PII redaction, and prompt-injection isolation
- [Testing Guide](docs/TESTING.md) — Automated unit and API integration test coverage
- [Demo Walkthrough Script](docs/DEMO_SCRIPT.md) — 2–3 minute live presentation script with safe demo inputs
- [Submission Checklist](docs/SUBMISSION_CHECKLIST.md) — Pre-submission verification checklist

---

## Honest Limitations & Disclaimer

- Risk scores (`0–100`) are estimated risk indices combining deterministic pattern matching and AI reasoning—never a mathematical certainty of fraud or safety.
- External threat-intelligence providers (`Google Web Risk`, `URLScan.io`, `PhishTank`, `VirusTotal`) require optional server API keys and explicit user consent; unconfigured adapters are reported honestly as `unconfigured` and never mocked as clean.
- Identity checks cannot query private telecom subscriber KYC databases or bank account holder registries; bare numbers without scam context are classified as `insufficient_evidence`.
