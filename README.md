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

The API applies the base schema and numbered migrations before accepting requests. This remains a single-host deployment baseline, not a complete public production launch: put it behind HTTPS, keep `.env` private, restrict host access, test backups/restores, and arrange durable private file storage and malware scanning before accepting sensitive uploads. Use a URL-safe database password (letters, numbers, hyphens and underscores) for the Compose-generated connection URL.

## Public website

The full-stack public site is deployed on Vercel at <https://mapsteps-ai.vercel.app>. It serves the React app and the Express API (`/api/*`) from serverless functions in `api/index.js`, backed by a free Neon PostgreSQL database provisioned through the Vercel Marketplace. `vercel.json` contains the build and rewrite configuration; the Vercel project holds the server secrets (`JWT_SECRET`, `AI_ENCRYPTION_KEY`, `AI_API_KEY`) and runs with `FILE_STORAGE_MODE=database` so uploaded files are stored durably in PostgreSQL instead of the ephemeral serverless filesystem. Sign-in, projects, project content, PDF/DOC/DOCX/XLSX/TXT uploads, GeoJSON map layers with structural validation, PDF export and AI (analysis, workflow, chat, screenshot checks) are available. The shared server AI key is used by all accounts automatically; users can still override it with their own key in Settings. Per-account AI usage is capped at 50,000 tokens/month and the whole service is capped at 2,000,000 tokens/month (`AI_GLOBAL_MONTHLY_TOKEN_LIMIT`) to control spend. The interface and AI share one language setting (English, Vietnamese, Traditional Chinese); AI responses follow the selected interface language. Project Passport is simplified to a single project content field; files are managed in the Assignment files section. To redeploy, run `npx vercel --prod`.

GitHub Pages hosts a **read-only interface preview** at <https://twinn481-coder.github.io/mapsteps-ai/>. It has no API/database, and sign-in, project creation, file upload, and AI actions are intentionally unavailable. The Render blueprint remains an alternative single-host deployment option.

## Repository layout

- `src/`: React + TypeScript frontend
- `backend/`: REST API, authentication, document extraction, AI provider adapter and PDF exports
- `database/`: PostgreSQL schema and migrations
- `docs/`: architecture, audit and operational guides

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
9. Server-generated project PDF and desktop/mobile/API/database tests implemented; PDF/passport export paths have E2E coverage.
10. Docker single-host deployment baseline — added; API now applies schema migrations before startup.
11. Project Passport — owner-scoped fields, observed evidence, versioned revision snapshots and PDF export implemented; public sharing and independent GIS validation remain future work.

## Production status

Each project has a real map: upload GeoJSON layers (`POST /api/projects/:id/layers`, up to 5,000 features and 7 MB) and view them on OpenStreetMap base tiles, which need internet access. A per-layer RFC 7946 structural check reports coordinate ranges, supported geometry structure and polygon ring closure, and saves each result. It does not reproject data, test topology/self-intersections or certify analytical accuracy. Shapefile and GeoTIFF are not supported yet. AI-generated LaTeX formulas (`\[...\]`, `$$...$$`, `\(...\)`) are rendered with KaTeX.

### Project Passport

Projects receive a Passport record when created. It stores an owner-entered objective, data-source details, CRS, processing methods and parameters, technical notes, limitations, and reproducibility notes. Edits are versioned in `project_passport_revisions`; uploaded files and accepted GeoJSON payloads receive SHA-256 fingerprints. The workspace shows project files, layers, workflow completion marks, screenshot assessments and an event timeline as **records observed in MAPSTEPS**, not independent GIS validation.

Authenticated endpoints:

- `GET /api/projects/:id/passport` — saved Passport plus observed project records.
- `PUT /api/projects/:id/passport` — validate and save a new revision.
- `GET /api/projects/:id/passport/revisions` — latest 50 owner-scoped revisions.
- `GET /api/projects/:id/passport.pdf` — downloadable Passport PDF.
- `GET /api/projects/:id/evidence` — owner-scoped event history (maximum 500).
- `POST /api/projects/:id/layers/:layerId/validate` — run and persist a limited RFC 7946 structural check.
- `GET /api/projects/:id/layers/:layerId/validations` — list owner-scoped validation results.

Migrations `010_project_passports.sql` and `011_spatial_evidence_events.sql` create the Passport/history records and seed clearly labeled baselines for existing projects. Migration `012_spatial_content_hashes.sql` adds file and GeoJSON payload fingerprints; older records without a stored hash remain un-hashed rather than being presented as verified. Migration `013_geojson_validations.sql` stores the structural checks described above. Docker Compose applies migrations before API startup; for a manually managed database run `npm run db:migrate`. A user-entered source URL, CRS, algorithm or parameter is never marked independently verified by the system.

Not production-ready. Virus scanning, scanned-PDF OCR/background jobs, built-in trusted-source ingestion and admin controls remain incomplete. A Render deployment blueprint exists, but no public application service has been provisioned; the app is not yet available at a public production URL. Public hosting requires a reviewed hosting account and paid persistent storage—free ephemeral hosting risks losing user uploads/data. The Render blueprint disables document and screenshot uploads until malware scanning is configured; validated GeoJSON layers and project text remain available. The private knowledge base supports account-scoped upload, full-text search and retrieval in that user's project chat; uploaded knowledge documents must be text-extractable for indexing. Password reset is implemented but requires SMTP settings to deliver links. Session revocation is implemented on logout and password reset. OCR calls a configured vision provider only after an explicit button press and only for PNG/JPEG. PDF export is generated on the server (`GET /api/projects/:id/report.pdf`) with the assignment brief, analysis, workflow steps and latest screenshot-check results; it needs a Unicode TTF font for Vietnamese or Chinese text (`PDF_FONT_PATH`, defaults to Windows Arial). Live AI calls were verified on the owner's OpenAI account (chat, analysis, workflow and screenshot check); public HTTPS deployment has not been verified.
