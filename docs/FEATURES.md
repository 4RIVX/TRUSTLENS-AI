# TRUSTLENS AI — Feature Inventory

Every module listed below exists in the repository and has been inspected during submission preparation.

| # | Feature / Route | Implementation Status | Key Notes |
| --- | --- | --- | --- |
| 1 | **Product Landing Page** (`/?view=landing`) | Implemented & Verified | Hero showcase, pipeline walkthrough, capabilities matrix, privacy guarantees, and theme switch. |
| 2 | **Security Overview** (`overview`) | Implemented & Verified | Quick-scan launcher, local-vault metrics, Recharts activity/severity charts, catalog preview, and recent reports. |
| 3 | **Universal Scam Scanner** (`scanner`) | Implemented & Verified | 18 scam categories, quick sample loaders, live PII warning & redaction, 8 MB drag-and-drop file upload, consent toggle, progress sequence. |
| 4 | **Website & URL Inspector** (`website`) | Implemented & Verified | Lexical analysis (shorteners, IP URLs, punycode, lookalike brands), SSRF-safe DNS (`A`/`MX`/`TXT`/`_dmarc`), and TLS certificate inspection. |
| 5 | **Message Scam Analyzer** (`messages`) | Implemented & Verified | Dedicated triage for SMS, WhatsApp, Telegram, Instagram/Facebook ads, job/investment/loan offers, and UPI alerts. |
| 6 | **Email Security Lab** (`email`) | Implemented & Verified | `.eml` upload or raw header paste; extracts `From`, `Reply-To`, `Return-Path`, `SPF`/`DKIM`/`DMARC`, hops, and attachments. |
| 7 | **QR Code Scanner** (`qr`) | Implemented & Verified | Real `jsQR` decoding from uploaded images or device camera (`getUserMedia`); parses `upi://` URIs and website links without auto-navigating. |
| 8 | **Screenshot & PDF Inspection** | Implemented & Verified | Multimodal base64 attachment pipeline sent to Gemini (`PNG`, `JPG`, `WEBP`, `PDF`) with server magic-byte validation. |
| 9 | **AI Security Copilot** (`copilot`) | Implemented & Verified | Multi-turn conversation with optional screenshot attachment and English / Tamil / Hindi language support; safe JSX rendering. |
| 10 | **Identity Checker** (`identity`) | Implemented & Verified | Contextual risk check for phone numbers, UPI IDs, emails, and social handles; explicitly notes no telecom/KYC database access. |
| 11 | **Threat Intelligence Hub** (`intel`) | Implemented & Verified | Live adapter readiness display + on-demand indicator lookup + curated India & global scam catalog. |
| 12 | **Investigation Report View** (`report`) | Implemented & Verified | Risk ring, severity badge, evidence attribution tags, extracted indicators, technical DNS/TLS/email cards, and action/avoidance checklists. |
| 13 | **PDF, JSON & Text Export** | Implemented & Verified | `jsPDF` multi-page report generation, JSON file download, and clipboard summary copy. |
| 14 | **Scan History Vault** (`history`) | Implemented & Verified | Search, severity filtering, delete individual record, clear vault, and inspect past reports in `localStorage`. |
| 15 | **Security Academy** (`awareness`) | Implemented & Verified | Interactive scam awareness modules, self-assessment quiz, and daily security hygiene checklist. |
| 16 | **Emergency Assistance** (`emergency`) | Implemented & Verified | Verified India response steps (`1930` helpline, `cybercrime.gov.in`, RBI Sachet, TRAI/DoT Chakshu, bank freeze checklist). |
| 17 | **Settings, Privacy & Brand Suite** (`settings`) | Implemented & Verified | PII auto-redaction toggle, snippet retention toggle, threat-intel default consent, language selector, theme switch, server diagnostics, SVG logo suite. |
