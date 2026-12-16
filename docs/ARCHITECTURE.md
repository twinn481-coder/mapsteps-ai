# Architecture decisions

## Current state

The project starts as a Vite/React/TypeScript frontend so the workspace experience can be iterated independently. No backend or database is present yet; the UI does not claim otherwise.

## Target boundaries

- Frontend: presentation, project workspace, upload client, localization.
- Backend (Node.js/Express): authentication, ownership checks, validation, project/document APIs, job status, usage accounting.
- AI engine (Python service): provider adapters, document extraction/OCR, structured assignment analysis, workflow/tutorial generation, retrieval.
- PostgreSQL + pgvector: users, projects, workflow state, messages, usage and knowledge chunks.
- Object storage: uploaded source files and generated exports, with private access and retention controls.
- Redis/job queue: asynchronous OCR and long-running AI tasks.

## Safety and product constraints

- Never expose provider secrets in browser code.
- Do not report an upload, analysis, verification, or persistence as successful unless the corresponding service confirms it.
- All project/document operations must enforce authenticated ownership server-side.
- Store provenance and uncertainty with extracted and inferred assignment details.
- AI generation is user-triggered and subject to configured usage limits.
- Avoid sending full documents in routine chat; retrieve relevant project passages.

## Initial UI notes

The dashboard loads project cards from the authenticated API after sign-in. New project submissions and file uploads call the API; generated AI responses are not hardcoded.

## Implemented API surface

- `GET /api/health`: reports database and AI configuration status.
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- Authenticated project list/create/read/update/delete routes.
- Authenticated private file upload with size/type allowlist and PDF/DOCX/TXT text extraction.
- Project-scoped PostgreSQL full-text document chunks; contextual chat retrieves a few matching passages instead of attaching every full document on every turn.
- `POST /api/projects/:id/analyze`: server-side provider call and saved structured analysis.
- `POST /api/projects/:id/workflow`: creates ordered workflow steps from saved analysis.
- `PATCH /api/projects/:id/steps/:stepId`: persists completion state.
- `POST /api/projects/:id/chat`: project-context chat with recent history, project analysis, workflow and extracted text.

All project endpoints scope lookups by both project ID and authenticated owner ID. The UI uses bearer tokens and communicates with the API through `src/api.ts`.
