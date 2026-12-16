# Current-system audit

**Audit date:** 2026-12-16
**Repository:** MAPSTEPS AI
**Purpose:** Record the real baseline before implementing the Spatial Intelligence Platform roadmap. This is a source-code audit, not a production security certification.

## Stack and architecture

| Area | Observed implementation | Assessment |
|---|---|---|
| Frontend | React, TypeScript, Vite; most application state, routing and UI currently in `src/App.tsx` | Works for current scope; the large component is a maintainability risk. |
| API | TypeScript + Express, mostly in `backend/src/server.ts` | REST API and ownership filters exist; route/domain logic is concentrated in one file. |
| Database | PostgreSQL-compatible SQL, pgvector, PGlite local development, numbered SQL migrations | A useful relational foundation. PostGIS is not installed or used. |
| AI | OpenAI-compatible chat-completions adapter, account/server credentials, encrypted per-user keys | Real AI plumbing exists; no model router, task queue, multi-agent orchestration, or project memory service. |
| Files | Local private upload directory, text extraction and account-scoped knowledge search | No managed object storage or malware scanning; scanned-PDF OCR is absent. |
| Maps | Leaflet + OpenStreetMap tiles; owner-scoped GeoJSON persistence | Vector GeoJSON only; no shapefile, raster, reprojection, topology, or analytical engine. |
| Deployment | Docker Compose single-host baseline and Windows local setup | No verified public HTTPS hosting, backup/restore drill, or production observability. |

## Implemented and source-observed

- Account registration/login, bearer sessions with revocation, password-reset endpoints (SMTP delivery is optional), account deletion.
- Owner-scoped project CRUD, recent history and AI usage accounting.
- Private uploads with format checks; PDF, DOC/DOCX and TXT text extraction; explicit image OCR when a vision provider is configured.
- Project-scoped document search, workflow persistence, chat, screenshot assessment, PDF report export.
- Per-account encrypted AI credentials and a connection-test endpoint; OpenAI-compatible provider interface.
- Project GeoJSON layer upload/read/delete, with size and feature-count limits.
- English, Vietnamese and Traditional Chinese interface dictionaries.
- Unit/integration/E2E test suites are present. The last recorded complete E2E run was 22 passing tests; a local `npm run build:all` also passed during this audit session. The frontend build emits a bundle-size advisory.

## Missing or incomplete against the product specification

- **Mission Control:** no persistent mission entity/state machine, pause/resume/cancel, or live progress stream.
- **Multi-agent / router / memory:** no orchestrator, task-based model selection, cost-aware fallback, or project memory summarization.
- **Project Passport / Spatial Evidence:** Project Passport is implemented as a versioned per-project record with separate owner-entered fields and system-observed evidence. An owner-scoped event timeline records project creation, uploads, AI analysis/workflow, step changes, screenshot assessments, and Passport revisions; pre-migration records are explicitly marked as system-observed baselines. SHA-256 fingerprints are now stored for new uploaded files and accepted GeoJSON payloads. Hash chaining, full processing parameters from actual GIS tools, and independent validation are still incomplete.
- **Professional GIS tools:** a limited RFC 7946 GeoJSON structural check is implemented and persists per-layer validation results; no benchmark runner, print-layout editor, full OGC/ISO validator, CRS transform, or weighted scenario engine.
- **Ecosystem:** no portfolio publishing, peer review, or source-attributed intelligence feed.
- **Operations/security:** no malware scanning, durable object storage, distributed rate limiting, verified public hosting, or documented restore test.
- **GIS formats/validation:** no shapefile/GeoTIFF ingestion, PostGIS, CRS transformation, topology validation, or raster processing.

## Architecture risks and near-term actions

1. `src/App.tsx` and `backend/src/server.ts` are large monoliths. Extract new Passport/evidence logic into focused modules rather than expanding both indefinitely.
2. Keep all project APIs owner-scoped and test cross-account 404/denial behavior for each new resource.
3. Keep user-supplied provenance visibly distinct from facts observed in the database; never silently upgrade either to “verified”.
4. Put every schema change in an idempotent migration and test both fresh-schema and upgrade paths.
5. Add each feature end-to-end (database, API, UI, errors, tests, documentation) before exposing navigation.
6. Do not label the current Docker baseline or map preview as production-ready.

## Roadmap baseline

- **Phase 0 — Audit:** complete for the current stack and source inventory; findings recorded here.
- **Phase 1 — Product foundation:** partially implemented. Responsive workspace, projects, account settings and GIS visual system exist; cockpit coverage, component boundaries and complete navigation remain in progress.
- **Phase 2 — Project Passport:** first usable vertical slice implemented; see `010_project_passports.sql`, `src/project-passport.tsx`, owner-scoped API and PDF export. API, UI, revision, authorization and PDF tests pass. Public sharing and final-output artifact versioning remain unimplemented.
- **Phase 3 — Spatial Evidence:** event-history slice implemented in migration `011_spatial_evidence_events.sql` and `GET /api/projects/:id/evidence`; migration `012_spatial_content_hashes.sql` adds SHA-256 fingerprints for new files and GeoJSON payloads. Events capture metadata, not source-file contents. Formal GIS validation records, hash chaining, artifact versioning and reproducibility capture remain future work.
- **Phase 4 — Professional GIS tools:** first Standards Center capability exists as an explicit GeoJSON structural check (coordinate range, supported geometry structure and polygon ring closure). It does not test topology/self-intersections or transform CRS. Benchmark, cartography and scenario modules remain unimplemented.
- **Phases 5–6:** not started as complete modules. Implement only after each earlier module is tested.
