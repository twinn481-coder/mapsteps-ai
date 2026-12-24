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

### Password reset email (SMTP)

Password reset links can only be sent when the API has SMTP settings. Without them, `POST /api/auth/password-reset/request` now returns `503` with `code: "EMAIL_NOT_CONFIGURED"` and the interface explains that email delivery is not configured, instead of implying a message was sent. Required server variables: `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `APP_BASE_URL` (the public site URL, for example `https://mapsteps-ai.vercel.app`), and optionally `SMTP_PORT` (default `587`), `SMTP_SECURE` (`true` for port 465) and `SMTP_FROM`.

For Gmail delivery, enable 2-Step Verification on the Google Account, create a 16-character **App password** (Google Account → Security → App passwords), then add these Production variables in Vercel (or `backend/.env` locally) and redeploy:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-account@gmail.com
SMTP_PASSWORD=the-16-character-app-password-without-spaces
SMTP_FROM=your-account@gmail.com
APP_BASE_URL=https://mapsteps-ai.vercel.app
```

Do not use the normal Gmail login password and never place these values in frontend variables or commit them.

### Beginner user guides

Detailed illustrated-text guides for new users are available in three languages:

- Vietnamese: [`docs/USER_GUIDE_vi.md`](docs/USER_GUIDE_vi.md)
- Traditional Chinese: [`docs/USER_GUIDE_zh-TW.md`](docs/USER_GUIDE_zh-TW.md)
- English: [`docs/USER_GUIDE_en.md`](docs/USER_GUIDE_en.md)

The same content (`src/guide-content.ts`) is rendered inside the app as a readable modal: **Help & support → Read the full user guide** (`src/user-guide.tsx`). The app displays the guide in the currently selected interface language only.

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

## Learning studios and editorial redesign

The UI now uses a single editorial design system (`src/design-system.css`, `src/redesign.css`, `src/learning.css`): warm ivory paper, graphite ink, deep forest structure, restrained sienna accent, serif display headings paired with Be Vietnam Pro, square/low-radius surfaces, numbered index navigation, a full editorial homepage on Overview (`src/home-editorial.tsx`) and responsive mobile bottom navigation. Light theme is the default; the existing dark theme toggle switches to a graphite night palette. The interface and all AI output still share one language selection (English, Tiếng Việt, 中文繁體).

A later human-centered pass (`src/human-core.css`, `src/human-home.css`, `src/human-studios.css` and the rewritten `src/home-editorial.tsx`) moved the UI from a strict numbered/editorial rail to a warmer, softer design: main palette `#F4F0E8` / `#EAE5DB` / `#FBF9F5` with text `#343631`, `#77786F`, brand green `#344A3F` and sage `#8B9278`; bundled **Newsreader** serif (Latin + Vietnamese subsets, with italic) for select editorial headlines and quotes while most interface headings use Be Vietnam Pro; rounded soft surfaces, varied section backgrounds instead of uniform bordered cards, sentence-case labels, a pill-shaped mobile navigation dock, chat-style Q&A bubbles, and a warmer dark mode based on deep olive rather than near-black. Layout, typography, imagery framing and navigation were all restructured — it is not only a color change. All existing account, project, upload, AI, workspace and studio behavior remains intact.

### Studio 01 — AI Lecture Listener (`src/lecture-listener.tsx`)

- Recording uses browser MediaRecorder with live waveform, timer, pause/resume, stop & save. Every 40 seconds the client seals a standalone audio chunk and starts the next one, so long recordings are not capped by a short serverless request limit. Audio files are decoded and sliced on-device into 40-second 16 kHz mono WAV chunks before upload.
- Chunks are stored in IndexedDB first and tracked in `localStorage` as a pending queue. When the network fails or the browser is offline the queue stays on-device; it flushes automatically on the `online` event, when the studio is reopened, or via **Retry now**. Successfully transcribed chunks are stored with their audio bytes in PostgreSQL and can be replayed from any device.
- Endpoints: `GET/POST /api/lectures`, `GET/PATCH/DELETE /api/lectures/:id`, `POST /api/lectures/:id/chunks` (multipart `audio`, `chunkIndex`, `startMs`, `durationMs`), `GET /api/lectures/:id/chunks/:chunkId/audio`, `POST /api/lectures/:id/notes`, `POST /api/lectures/:id/chat`. All rows are owner-scoped.
- Speech-to-text calls the configured OpenAI-compatible provider at `/audio/transcriptions` with `AI_TRANSCRIBE_MODEL` (default `whisper-1`) and the lecture's spoken language: Tiếng Việt, 繁體中文 (`zh-TW`), 简体中文 (`zh-CN`) or English. The prompt asks the model to transcribe every speaker, preserve technical terms and mark unclear audio; empty completed chunks are displayed in the UI as `[Không nhận diện được]` / `[Unrecognized]` / `[無法辨識]`. Speaker diarization labels are not provided by this adapter; multi-speaker speech is transcribed without attributing who spoke.
- Study modes: Full transcript, Smart notes, Key points, Important terms, Formula & methods, Assignment detection and Exam preparation. Notes JSON is normalized defensively before rendering and tags items as explicit, teacher-emphasized or AI-inferred. Lecture Q&A answers only from the transcript and cites `[mm:ss]` timestamps.
- Cost controls: `AI_MONTHLY_TRANSCRIBE_MINUTES_PER_USER` (default `300` minutes per account per calendar month) is enforced before each transcription request in addition to the existing token budget. Recording/chunk upload routes rely on this minutes cap and the monthly token cap rather than the small hourly AI route limiter so a one-hour lecture (90 chunks) can finish.
- Language rule: notes and chat messages are stored with a language and hidden when it differs from the current interface language; the UI offers a regenerate action instead of mixing languages. Transcripts remain the source recording content.

### Studio 02 — AI Project Reverse Engineering (`src/reverse-engineering.tsx`)

- Upload up to 6 PNG/JPG/WEBP images (≤ 3 MB each) from files or the device camera. The first image is the reference plate used for marked regions and AI visual guidance; other images can be viewed and zoomed. Images are stored as `bytea` in PostgreSQL (`reverse_images`) and served only to their owner.
- The technical image studio supports zoom 100–300%, pointer/touch region drawing with editable labels (up to 12 marks, normalized coordinates), separate toggles for user marks and AI guidance, and a two-panel Before analysis → After analysis layout with a sticky source panel on desktop.
- Five learning modes: Beginner, Intermediate, Advanced, Academic and Practical. `POST /api/reverse-analyses/:id/analyze` accepts optional `mode`, `prompt`, `language` and `regions` overrides, persists them, and sends the marked regions to the vision model. Results are rendered in seven layers: direct observations (with confidence levels), AI assumptions, image limits, preparation, a three-phase procedure (Prepare → Execute → Finish), finishing/quality checks with common errors and export formats, and visual guidance regions overlaid on the reference image.
- Other endpoints: `GET/POST /api/reverse-analyses`, `GET/PATCH/DELETE /api/reverse-analyses/:id`, `POST /api/reverse-analyses/:id/images`, `GET/DELETE /api/reverse-analyses/:id/images/:imageId(/content)`. Results in another language are hidden with a re-analyze action rather than shown beside the current interface language.

### Workspace integration and database

- Migration `017_learning_modules.sql` creates `lectures`, `lecture_chunks` (including stored `audio_data`, `audio_mime`, `audio_size`), `lecture_messages`, `reverse_analyses` (including `regions`) and `reverse_images`. Apply it with `npm run db:migrate` before deploying the API.
- Lectures and reverse-engineering sessions can be linked to a project when created or later in the studio. `GET /api/projects/:id` now also returns `lectures` and `reverse_analyses`; the project workspace sheet shows a **Learning assets** section whose rows open the corresponding studio on that saved item. Project chat also includes saved lecture notes and reverse-engineering guides that match the requested language, so returning to a project lets the AI answer on that saved learning data in addition to project files.
- Technical limits: Vercel serverless requests are bounded in body size and duration, which is why chunks are 40 seconds and uploads are sliced client-side; the pending queue lives in the browser (IndexedDB/localStorage), not in a server-side Redis worker. Audio bytes consume PostgreSQL storage (roughly 1.3 MB per 40-second WAV chunk), so very large archives should be pruned or moved to object storage. Transcription/vision/notes calls still hit provider timeouts at 60 seconds.

### Verification notes

- Backend unit tests (`npm --prefix backend test`), frontend/API builds (`npm run build:all`) and the 18 desktop+mobile workspace Playwright checks were run locally.
- The lecture and reverse-engineering flows were verified end-to-end in a browser against a local OpenAI-compatible mock provider: WAV upload → chunk transcription → timestamped transcript → audio playback → all note tabs → lecture Q&A; image upload → region drag/label → analysis → 7 result layers → AI region overlay; language-guard hiding; workspace asset linking; and a MediaRecorder test with a fake microphone covering pause stability, forced upload failure, persisted pending queue and retry. Real provider output quality still depends on the configured account/model.
- The outdated Project Passport UI test that expected the removed multi-field form was updated to cover the current simplified **Project content** editor, saved revision and PDF report download.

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
