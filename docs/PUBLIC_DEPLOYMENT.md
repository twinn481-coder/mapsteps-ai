# Public deployment

## Vercel full-stack deployment (live)

- **Public URL:** <https://mapsteps-ai.vercel.app>
- **Frontend + API:** Vercel (Vite static build + Express serverless function in `api/index.js`, rewrites in `vercel.json`).
- **Database:** Neon PostgreSQL (free plan via Vercel Marketplace), migrations `schema.sql` + `001`–`013` applied.
- **Secrets:** `JWT_SECRET`, `AI_ENCRYPTION_KEY` generated and stored as Vercel Production secrets; `DATABASE_URL` is injected by Neon. None are committed to GitHub.
- **AI:** a shared server key (`AI_API_KEY`, stored as a Vercel secret, never exposed to browsers) powers analysis, workflows, chat and screenshot checks for every account. Each account is limited to 50,000 tokens/month and the whole service to 2,000,000 tokens/month (`AI_GLOBAL_MONTHLY_TOKEN_LIMIT`). Users may still save their own provider key in Settings to override the shared key.
- **Uploads:** `FILE_STORAGE_MODE=database` stores uploaded project/knowledge files in PostgreSQL (`documents.file_content` / `knowledge_documents.file_content`, migration `014_database_file_storage.sql`). PDF, DOC/DOCX, XLSX and TXT text is extracted; Vercel request size limit applies (set `MAX_UPLOAD_BYTES=4000000`).
- **Language:** interface and AI share one setting; switching language updates every page and all AI output.
- **Redeploy:** `npx vercel --prod` from the repository root after `vercel link`.

## GitHub Pages preview

The public, read-only frontend preview is deployed from `dist` by the GitHub Actions workflow:
<https://twinn481-coder.github.io/mapsteps-ai/>.

This preview does not have an API or database. It intentionally hides sign-in, project creation, upload, and AI actions rather than simulating them. Use it to view the interface only.

## Render Blueprint

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/twinn481-coder/mapsteps-ai)

`render.yaml` provisions a single public full-stack service, PostgreSQL, generated JWT/encryption secrets, and a persistent upload disk. The full-stack Docker image serves the React app and `/api` from the same origin; the API applies schema migrations before listening. The Blueprint starts with document and screenshot uploads disabled until malware scanning is configured; project text, Passport records and validated GeoJSON layers remain available.

The Blueprint uses paid compute and persistent storage so uploaded files and account data are not put on an ephemeral free filesystem. **Do not deploy it without reviewing Render's current charges.** Render's free web filesystem is ephemeral and its free PostgreSQL expires; that configuration is unsuitable for MAPSTEPS user data.

To deploy, sign in to Render, create a Blueprint from the public `twinn481-coder/mapsteps-ai` repository, select `render.yaml`, review the resources and costs, then explicitly confirm provisioning. The resulting `https://…onrender.com` address is the public application URL. A deployment has not been created from this repository yet.

## Before accepting real users

- Configure a private, durable backup and restore procedure for PostgreSQL and the uploads disk.
- Configure SMTP if users need password-reset email delivery.
- Add an AI provider key only in the authenticated app Settings or the server secret manager. The Blueprint intentionally contains no provider secret.
- Verify the hosted `/api/health`, registration, owner-scoped project routes, file upload persistence after redeploy, and PDF font rendering.
- Add malware scanning and retention controls for user uploads.
- Only then set `UPLOADS_DISABLED=0` (or remove it) in the Render service and redeploy to enable document and screenshot uploads.
- Set a custom domain and HTTPS only after confirming the service is healthy.

This deployment template is a starting point, not a production security certification.
