# MAPSTEPS AI

MAPSTEPS AI is an AI workspace for GIS, BIM, engineering, and technical learning.

## Current milestone

The responsive workspace shell is in place. The frontend has persistent English, Vietnamese and Traditional Chinese interface language preferences; AI response language remains separate. It connects to PostgreSQL-backed account registration/login, SMTP-configurable password reset, project CRUD, private file upload, assignment analysis, detailed workflow generation, progress updates, screenshot verification and project-scoped chat. Backend text extraction currently supports text PDF, DOC/DOCX and TXT. Project files and separately uploaded private knowledge-base documents are split into owner-scoped PostgreSQL full-text search chunks; project chat retrieves relevant passages from both sources rather than resending all document text. Explicit, user-triggered vision OCR is available for PNG/JPEG when `AI_VISION_MODEL` is configured; scanned-PDF OCR is not implemented. Screenshot verification returns a saved assessment but never auto-completes the step. A project report can be printed or saved as PDF from the browser using the current project analysis and workflow. AI routes have per-IP throttling, per-account monthly token ceilings and per-request context/output caps. AI features require a configured provider.

## Run on Windows

1. Install Node.js 20+.
2. From PowerShell in this folder run `.\scripts\setup-and-run-windows.ps1`. The script installs project dependencies, creates a random local JWT secret, starts persistent embedded PostgreSQL with pgvector, initializes the development schema and launches the app.
3. Open the Vite local URL. The API health check is at `http://localhost:4000/api/health`.

The development PostgreSQL server stores its data in `backend/.data`. AI remains disabled until a provider is configured in `backend/.env`. PGlite is a real embedded PostgreSQL engine for local development, but is not suitable for production; use managed PostgreSQL with pgvector or the included Docker Compose service for deployment.

If you prefer a regular PostgreSQL server, change `DATABASE_URL` in `backend/.env`, set `DEV_AUTO_MIGRATE=false`, and apply `database/schema.sql` plus numbered migrations using `psql`.

Use `npm.cmd` in PowerShell if script execution policy blocks `npm.ps1`.

## Docker deployment baseline

1. Copy `.env.production.example` to `.env`; set long random database and JWT secrets.
2. Run `docker compose up --build -d` and open `http://localhost:8080` (or your configured `MAPSTEPS_PORT`).
3. Check `docker compose ps` and `http://localhost:8080/api/health`. Back up both the PostgreSQL volume and uploads volume.

This is a single-host deployment baseline, not a complete public production launch: put it behind HTTPS, keep `.env` private, restrict host access, test backups/restores, and arrange durable private file storage and malware scanning before accepting sensitive uploads. The schema is initialized on the first creation of the database volume; future schema changes must be applied with the numbered SQL migrations. Use a URL-safe database password (letters, numbers, hyphens and underscores) for the Compose-generated connection URL.

## Planned architecture

- `src/`: React + TypeScript frontend
- `backend/`: REST API, authentication, project/document persistence
- `ai-engine/`: provider adapter, extraction/OCR and workflow services
- `database/`: PostgreSQL schema and migrations
- `docs/`: architecture and operational guides

Private provider credentials belong on the server, never in frontend environment variables.

### Connecting a real AI provider (OpenAI or compatible)

The API speaks the OpenAI chat-completions protocol, so OpenAI, Azure OpenAI gateways, DeepSeek, Groq or a local server all work. There are two places to put credentials:

**Option A - in the app (recommended).** Sign in, open **Settings**, and fill **AI provider**: base URL, text model, vision model and API key. The key is encrypted with AES-256-GCM before it is stored per account, is never returned to the browser, and can be removed again with one click. `PUT /api/ai/credentials` validates the values; `GET` returns only `hasKey`/`source`; `DELETE` removes the stored row. Per-account credentials take precedence over `backend/.env`.

**Option B - in `backend/.env`** for a single shared server-wide key. Restart the API after editing.

```env
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=sk-...            # server-only, never exposed to the browser
AI_MODEL=gpt-4.1-mini        # text analysis, workflow and chat
AI_VISION_MODEL=gpt-4.1-mini # screenshot verification and image OCR
```

`GET /api/health` reports `"ai":"configured"` for the server-wide key. Either way, press **Test AI connection** in Settings: it calls the provider with a tiny prompt and shows the model, latency, credential source and reply, or the provider's exact error (for example `invalid_api_key` or `insufficient_quota`) without spending meaningful tokens.

Apply the credential table with `npm run db:migrate` (it runs `database/schema.sql` plus every file in `database/migrations` in order, and must be run once after pulling this change).

Stored keys are encrypted with AES-256-GCM using a key derived from `AI_ENCRYPTION_KEY` (falling back to `JWT_SECRET`). Set a long random `AI_ENCRYPTION_KEY` in production; rotating it invalidates every stored key and users simply re-enter theirs.

`npm run key:check` prints whether `backend/.env` holds a key and which accounts have stored one (never the key itself), so you can confirm the provider is wired up without reading secrets.

To verify the plumbing without a key or cost, run the bundled mock provider:

```powershell
node backend/tests/mock-openai-server.js            # listens on 127.0.0.1:4599
# start the API on a spare port, then:
$env:MAPSTEPS_AI_TEST_API="http://127.0.0.1:4100"
node --test backend/tests/ai-provider.integration.js
```

That test registers an account, saves encrypted per-account credentials for the mock, runs analysis, workflow, chat and the provider diagnostic, checks that the key is never returned, and confirms removal stops the provider path. The mock only returns fixed fixtures, so it proves request/response handling and never stands in for real model output.

### Rate limits

The API limits sign-in traffic (`30` requests per `15` minutes per IP) and general API traffic (`120` requests per minute per IP). Both are configurable for local testing and load runs: `AUTH_RATE_LIMIT`, `AUTH_RATE_WINDOW_MS`, `API_RATE_LIMIT`, `API_RATE_WINDOW_MS`, and `DISABLE_RATE_LIMIT=1` to turn both off on a trusted machine. Repeated end-to-end suites can exhaust the sign-in limit and produce `429` responses that look like test failures; restart the API or raise `AUTH_RATE_LIMIT` when running the suite many times in a row.

## Milestones

1. Repository and architecture analysis — complete; isolated project created.
2. Workspace and dashboard — first responsive implementation complete.
3. Backend and database — auth, owner-scoped CRUD, PostgreSQL schema, local PGlite and usage accounting implemented.
4. Upload and document intelligence — private upload, file signature checks, PDF/DOCX/TXT extraction, explicit PNG/JPEG vision OCR implemented; scanned-PDF OCR remains.
5–8. Analysis, detailed workflow, progress persistence and contextual chat implemented behind an OpenAI-compatible server-side provider adapter; live AI calls are not verified until provider credentials are configured.
9. Browser print-to-PDF and desktop/mobile/API/database tests implemented; broader integration and export validation remain.
10. Docker single-host deployment baseline — added; public production hardening and live deployment remain pending.

## Production status

Each project has a real map: upload GeoJSON layers (`POST /api/projects/:id/layers`, up to 5,000 features and 7 MB) and view them on OpenStreetMap base tiles, which need internet access. Shapefile and GeoTIFF are not supported yet. AI-generated LaTeX formulas (`\[...\]`, `$$...$$`, `\(...\)`) are rendered with KaTeX.

Not production-ready. Virus scanning, scanned-PDF OCR/background jobs, built-in trusted-source ingestion and admin controls remain incomplete. The private knowledge base supports account-scoped upload, full-text search and retrieval in that user's project chat; uploaded knowledge documents must be text-extractable for indexing. Password reset is implemented but requires SMTP settings to deliver links. Session revocation is implemented on logout and password reset. OCR calls a configured vision provider only after an explicit button press and only for PNG/JPEG. PDF export is generated on the server (`GET /api/projects/:id/report.pdf`) with the assignment brief, analysis, workflow steps and latest screenshot-check results; it needs a Unicode TTF font for Vietnamese or Chinese text (`PDF_FONT_PATH`, defaults to Windows Arial). Uploaded files use a persistent local Docker volume; configure private durable storage and malware scanning before accepting sensitive data. Live AI calls were verified on the owner's OpenAI account (chat, analysis, workflow and screenshot check); public HTTPS deployment has not been verified.
