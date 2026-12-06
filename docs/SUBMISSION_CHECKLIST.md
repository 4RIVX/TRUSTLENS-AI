# Hackathon Submission Checklist — TRUSTLENS AI

**Event:** PromptWars x Sphoorthy Engineering College (Hack2Skill)
**Track:** Individual / Solo
**Repository:** https://github.com/4RIVX/TRUSTLENS-AI

## Code & Engineering Readiness
- [x] Real full-stack React + Express + TypeScript application (zero fabricated threat-intel claims)
- [x] Gemini AI integration uses server-side `GEMINI_API_KEY` with timeout guard, retry handling, and prompt-injection tags
- [x] Client-side PII detection & redaction (`autoRedactPiiBeforeSend: true` default)
- [x] SSRF protections on DNS/TLS inspection and external threat-intel URLs
- [x] File upload extension/MIME pairing + binary magic-byte validation (`8 MB` limit, in-memory)
- [x] Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, disabled `X-Powered-By`)
- [x] Production `start` script (`NODE_ENV=production tsx server.ts`) and `/api/health` readiness endpoint

## Testing, CI & Containerization
- [x] `npm run lint` (`tsc --noEmit`) passes cleanly
- [x] `npm test` (`28/28` unit + backend HTTP integration tests) passes offline without paid keys
- [x] `npm run build` produces clean production `dist/` bundle
- [x] `Dockerfile` and `.dockerignore` verified
- [x] `.github/workflows/ci.yml` configured for push/PR to `main` using `bun.lock`

## Documentation & Submission Hygiene
- [x] `README.md` with Mermaid architecture diagram, setup guide, and verified screenshots (`docs/screenshots/*.png`)
- [x] `SUBMISSION.md` completed (Sections A–L)
- [x] `docs/ARCHITECTURE.md`, `docs/FEATURES.md`, `docs/TESTING.md`, `docs/SECURITY.md`, `docs/DEMO_SCRIPT.md`
- [x] `.env.example` contains placeholder names only (no secrets committed; `.env*` gitignored)
- [ ] Push code to `https://github.com/4RIVX/TRUSTLENS-AI` and verify Actions workflow turns green on GitHub
- [ ] Submit GitHub link, live demo / video link, and project abstract on Hack2Skill before deadline
