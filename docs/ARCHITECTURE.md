# MAPSTEPS AI architecture

## Current implementation

- **Frontend:** React 18, TypeScript, Vite. `src/App.tsx` currently owns most navigation and workspace UI; reusable map and formula rendering live in `src/project-map.tsx` and `src/math-text.tsx`.
- **API:** Node.js, TypeScript, Express REST API in `backend/src/server.ts`. Authentication, authorization, file checks, document extraction, AI provider calls, PDF generation, and rate limits currently live in this API process.
- **Database:** PostgreSQL-compatible schema, pgvector extension, numbered idempotent migrations. Local development uses PGlite; production can use PostgreSQL. There is no PostGIS integration yet.
- **AI:** Server-side OpenAI-compatible chat-completions adapter. Provider credentials may be server-configured or encrypted per account with AES-256-GCM. This is not yet a multi-provider model router or multi-agent runtime.
- **Files and maps:** Private local upload storage; GeoJSON layers are stored in PostgreSQL and rendered with Leaflet/OpenStreetMap. Raster and shapefile ingestion are not implemented.
- **Tests and deployment:** Node API tests, Playwright desktop/mobile tests, and a Docker Compose single-host baseline. Public production hosting and operational hardening have not been verified.

## Data and security boundaries

- Project and document reads/writes must include the authenticated `user_id` in server-side queries.
- AI provider credentials never belong in frontend environment variables or browser storage.
- AI requests are user-triggered and have configured per-account and per-request limits.
- Uploaded data is private to the owning account; the current local/Docker storage model is not a substitute for malware scanning or managed object storage.
- Generated or user-entered provenance is never represented as independently verified without a corresponding validation record.

## Current API areas

- Authentication, session revocation, optional SMTP password reset, account deletion.
- Owner-scoped project CRUD, history and usage.
- Private document upload, extraction, search, OCR and project chat.
- AI analysis, workflow generation, screenshot verification, provider credentials and connection testing.
- Project GeoJSON layers, versioned Project Passport, recorded evidence events and server-generated PDF reports.

See `AUDIT_CURRENT_SYSTEM.md` for the dated feature inventory, gaps, and implementation sequence.

## Intended module boundaries

Keep the current React + TypeScript + Express + PostgreSQL stack. Avoid a rewrite. As features grow:

- Extract project/passport validation and persistence from the Express route file into small domain modules.
- Keep HTTP request/response formatting in route handlers and shared ownership checks on every project resource.
- Introduce background jobs only when a real long-running operation requires them; do not report queued work as completed.
- Add spatial database/GDAL capabilities only alongside verified formats, explicit CRS handling, bounded resource use, and reproducible tests.
- Keep AI provider adapters interchangeable and record actual model usage. Do not claim routing, fallback or agent orchestration until implemented and tested.
