# Live Demo Script (2–3 Minutes) — TRUSTLENS AI

Use safe, clearly synthetic demo inputs during live presentations. Never enter real personal banking credentials or live victim PII.

---

## 0:00 – 0:30 | Hook & Overview (`/?view=landing` → Workspace)
- **Show:** Open `http://localhost:3000/?view=landing` (or click **Open Workspace** into Security Overview).
- **Say:** *"Digital scams have shifted from obvious typos to multi-channel deception—fake banking KYC links, WhatsApp 'Digital Arrest' calls, and UPI refund QR traps. TRUSTLENS AI combines deterministic security forensics with Gemini AI inside a privacy-first workspace so users inspect threats safely before clicking or paying."*

## 0:30 – 1:15 | Universal Scanner + Client-Side PII Redaction (`New Scan`)
- **Action:** Click **New Scan** → click **Bank KYC SMS** quick example (or paste a synthetic SMS containing an OTP like `Your OTP is 482910` to trigger the live **Sensitive Information Detected** warning banner).
- **Point Out:** Show that OTP/card/Aadhaar patterns are detected and masked locally before sending (`Redact PII Now`), then click **Analyse Now** (or open **Sample Report** if presenting offline).
- **Say:** *"Notice how TRUSTLENS masks sensitive digits on the client first, extracts the lookalike `.xyz` domain, runs SSRF-safe DNS and TLS checks on the server, and merges deterministic rules with Gemini AI reasoning into a structured report with PDF and JSON export."*

## 1:15 – 1:55 | QR & UPI Anti-Trap + Email Security Lab (`QR Scanner` & `Email Security`)
- **Action:**
  1. Open **QR Scanner** → click **Test UPI Refund QR Payload**. Point out that TRUSTLENS decodes `upi://pay?pa=reward-claim99@ybl&pn=Cashback%20Refund&am=4999` **without** opening any payment app and warns that entering a UPI PIN sends money rather than receiving cashback.
  2. Open **Email Security** → click **Load Phishing Sample** → **Run Email Forensic Analysis** to show `SPF`/`DKIM`/`DMARC` status and `Reply-To` domain mismatch detection.

## 1:55 – 2:30 | Multilingual Copilot & Emergency Response (`AI Copilot` & `Emergency Assistance`)
- **Action:**
  1. Open **AI Copilot** → switch language selector to **Tamil** or **Hindi** and ask *"Why would someone ask me to install AnyDesk during a KYC call?"*
  2. Open **Emergency Assistance** to highlight immediate **1930 Helpline**, **cybercrime.gov.in**, and RBI Sachet / bank freeze steps.
- **Close:** *"Everything runs locally in the browser vault by default, with full automated test coverage (`28/28` passing), Docker packaging, and transparent distinction between AI inference, local rules, and optional threat-intelligence APIs."*
