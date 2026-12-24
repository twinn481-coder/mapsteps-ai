# MAPSTEPS AI — Beginner's guide

> A step-by-step walkthrough of the website for new users: accounts, projects, AI study tools, recording lectures, scanning finished maps and exporting files.

*Updated December 2026*

## 1. Start in five minutes

MAPSTEPS AI is a private learning workspace for GIS, cartography, remote sensing and technical coursework. The interface, AI answers and generated study content always use the single language you select (English, Tiếng Việt or 中文（繁體）).

**How to do it**

1. Open https://mapsteps-ai.vercel.app. On a computer, navigation is in the left sidebar. On a phone, use the bottom dock: AI assistant, Record, Scan, Overview and New project; swipe the dock sideways for more items.
2. Click Sign in (the + button in the top bar), choose Create account, enter your name, email and a password of at least 10 characters.
3. Choose your interface language in the sidebar (computer) or at the right end of the bottom dock (phone). The same language is used for AI answers. When you switch language later, old AI content in another language is hidden and a Regenerate button is shown.
4. Click New project, write a short project name, paste the assignment brief, choose the software (or keep AI auto-detect), attach reference files if you have them, and click Create project.
5. Open the project from My projects or AI assistant, click Analyze assignment, then Generate workflow, follow the steps, tick completed items and ask questions in Project assistant.


## 2. Know the main screen

- Workspace: Overview (home page), New project, My projects, History.
- Learn: AI assistant, Lecture listener (called Record on phones), Reverse engineering (Scan on phones), Canva PPT, Software library, Knowledge base.
- Top bar: workspace/API status, project search, notifications (background alerts are not enabled yet), light/dark theme switch and the account/Sign in button.
- Sidebar bottom: Settings and Help & support. Help & support contains both quick answers and this complete guide.
- All projects, files, notes and recordings belong only to the signed-in account. The public site uses a shared server AI key; you may optionally save your own provider key in Settings.


## 3. Create a project and upload files

**How to do it**

1. Click New project, enter a project name or attach a file, paste the assignment brief, select the software (ArcGIS Pro, QGIS, AutoCAD, Revit, Excel, Python or Other) and add files if needed.
2. Supported text extraction: PDF, DOC, DOCX, XLSX and TXT. PNG/JPG images are read only when you press Run OCR in the project's Assignment files section.
3. On the public Vercel site keep each file under 4 MB (up to 10 files at once). Scanned PDFs without a text layer are not OCR-processed; upload them as images or type the important text into the brief.
4. Open My projects → Open project workspace. Write notes or results in Project content and click Save content.
5. Add more documents later in Assignment files. Extracted text is indexed and used to answer questions in Project assistant.

> **Good to know:** Only upload files you are allowed to share. Avoid passwords, ID numbers and highly sensitive records. AI requests send the selected parts of your content to the configured AI provider.


## 4. Use the AI assistant on your assignment

**How to do it**

1. Open AI assistant or a saved project workspace and click Analyze assignment. The AI reads the brief and extracted documents and returns requirements, missing information, inputs, risks and method hints.
2. Click Generate workflow to create a detailed step-by-step plan with objectives, concrete actions, parameters, checks, common errors and official data download sources.
3. Follow the steps in your software, tick each completed step to save progress, and verify results yourself.
4. Use Project assistant chat to ask follow-up questions. It searches extracted project files, your private Knowledge base documents and saved lecture notes / reverse-engineering guides in the current language, and cites the supporting parts.

> **Good to know:** Download links in workflows come only from verified official portals (for example USGS, Copernicus, NASA Earthdata, OpenTopography, official GIS documentation and data.gov.tw). Always check dataset dates, licences and your teacher's requirements. AI output is study support, not guaranteed professional or survey-grade validation.


## 5. Record lectures and study them

**How to do it**

1. Open Lecture listener (Record on phones), click Create lecture, enter a title, choose the spoken language (Tiếng Việt, 繁體中文, 简体中文 or English), optionally link a project, and create the lecture.
2. Click Start recording and allow microphone access. Use Pause, Resume or Stop & save whenever needed. The timer and live waveform show the recording; audio is sealed automatically into 40-second chunks.
3. Or click Upload audio file. The browser slices a long audio file into 40-second WAV chunks on your device before uploading.
4. Completed chunks appear in the Full transcript tab with timestamps. Click a timestamp to replay that audio. A completed chunk with no recognizable speech is labelled [Unrecognized].
5. If the network fails or you are offline, chunks are kept on this device in IndexedDB and shown in the Upload queue. Click Retry now or reconnect; uploaded audio is stored with the lecture on the server.
6. Open Smart notes, Key points, Important terms, Formula & methods, Assignment detection or Exam preparation and click Generate notes. Notes are built only from the transcript and mark explicit items versus AI inference.
7. Use Ask the lecture on the right to ask questions. Answers rely only on the transcript and cite [mm:ss] timestamps.

- Multiple speakers are transcribed, but the provider does not label who said each sentence.
- Default monthly transcription limit: 300 minutes per account. AI notes and chat also share the monthly token allowance.
- Switching interface language hides saved notes and chat in another language until you regenerate them in the new language.


## 6. Scan finished images and reconstruct the method

**How to do it**

1. Open Reverse engineering (Scan on phones), click Create analysis, enter a title, optionally link a project, add initial requirements and create the session.
2. Upload up to 6 images (PNG, JPG or WEBP, max 3 MB each) from files or camera. The first image is the reference plate for marked regions and AI visual guidance.
3. Use the zoom buttons (100–300%). Select Mark region and drag a rectangle on the first image around a legend, colour ramp or detail; edit its label in Marked regions. You may add other images for extra context.
4. Pick a learning mode: Beginner, Intermediate, Advanced, Academic or Practical. Add extra requirements if needed and click Analyze images.
5. Read the result layers: 01 Direct observations (with confidence levels), 02 AI assumptions, 03 Limits of the image, 04 Preparation, 05 Three-phase procedure (Prepare → Execute → Finish), 06 Finishing & quality control, 07 Visual guidance on the image.
6. Click an item in Visual guidance to highlight its dashed box on the reference image. If you change mode, requirements or marked regions, click Re-analyze to apply them.

> **Good to know:** The AI separates what is visible from assumptions and limits, but it can still be wrong. It cannot know hidden software settings, source data, dates or exact measurements that are not visible in the pictures.


## 7. Make a Canva presentation from screenshots (Canva PPT)

**How to do it**

1. Open Canva PPT and upload PNG/JPG/WEBP screenshots with Add files or drag & drop, or copy an image and press Ctrl+V directly on the page to paste it.
2. Add an optional note for each step, then fill Presentation title, Software/tool, Slide theme and Assignment brief/context.
3. Choose Instant 0-token PPT (No AI) for a quick local deck, or AI Analyze & build slides to order screenshots, write Traditional Chinese captions and how-to steps, and build the deck.
4. Check the slide preview, then click Download .PPTX (for Canva). Import the .pptx file into Canva, or use Open Canva Import / copied outline.

> **Good to know:** The .pptx is generated in your browser by PptxGenJS. AI slide generation sends the screenshots to the configured vision provider and may take several seconds per batch; review the text and order before submitting.


## 8. Workspace, maps and PDF export

- Project workspace includes Project content (free-form notes saved with Save content), Project map, Assignment files, Learning assets, Workflow and Project assistant.
- Learning assets lists lectures and reverse-engineering sessions linked to the project. Click one to open that lecture or analysis in its studio.
- Project map: click Add GeoJSON layer to upload a .geojson/.json file (up to 5,000 features and 7 MB). Validate GeoJSON checks coordinate ranges, geometry structure and polygon rings only; it does not reproject data or certify topology or analytical accuracy.
- Export PDF downloads a server-generated report containing the current assignment analysis, workflow and latest screenshot checks. Read it before sharing.
- Deleting a project removes its files and messages. Settings → Danger zone → Delete account (type DELETE) permanently removes the account and all project data.


## 9. Settings, language, AI credentials and account

- Settings shows interface language, service status, monthly AI usage, AI provider configuration and account options.
- On the public site the shared server provider is Google Gemini (server text model gemini-3.5-flash-lite, vision model gemini-3-flash-preview). A personal key saved in Settings overrides the server key only for your account.
- Personal AI settings: Base URL, Text model, Vision model and API key for any OpenAI-compatible provider. The key is encrypted on the server and never shown again. Test AI connection checks it with a tiny request; Remove saved key deletes it.
- Interface language and light/dark theme are stored in this browser. Changing language affects interface, generated notes, analysis, workflows, reverse-engineering results and chat; old AI content in another language is hidden until regenerated.
- Forgot password: enter your email in the sign-in form. A reset link is valid for 30 minutes. If the server does not have SMTP email delivery configured, the page now says so clearly; contact the site administrator for a reset link. Never share your reset link.
- Always sign out on shared devices. Account deletion revokes the account and stored project data.


## 10. Limits, cost and safety

- Public site upload limits: keep project files under 4 MB each, reverse-engineering images under 3 MB (max 6), and audio chunks are cut into 40 seconds.
- AI provider calls time out around 60–90 seconds. Long recordings depend on browser storage; clearing browser data can remove an unsent offline queue.
- AI allowance defaults to 50,000 tokens per account per month and 2,000,000 tokens across the whole public site. If you see Too many requests, wait a moment and retry. Personal provider keys are billed by your own provider.
- Text extraction supports PDF, DOC, DOCX, XLSX, TXT. Scanned-PDF OCR, Shapefile/GeoTIFF parsing and automatic malware scanning are not available.
- Always verify formulas, steps, download portals and generated claims against official documentation and your assignment. AI may be incomplete or wrong.


## 11. Beginner troubleshooting

- AI says it is not configured: ask the administrator to check server AI variables, or save your own provider key in Settings. Never paste API keys into project chat.
- Upload failed or file too large: compress images/PDFs and keep limits (4 MB project files, 3 MB reverse images). Split very large notes into smaller documents.
- Microphone does not record: use HTTPS and allow microphone permission in the browser; close apps using the microphone, or use Upload audio file instead.
- No transcript or notes: wait until a chunk shows completed; in the Upload queue press Retry now when online; Generate notes and Ask the lecture require at least one completed transcript.
- Mixed languages: regenerate the notes, analysis, workflow or reverse-engineering result in the current language. Raw uploaded documents/transcripts keep their original language.
- No password-reset email: check the email address and spam folder; if the site reports email delivery is not configured, request a reset link from the administrator.
- Where do exported files go? .pptx and .pdf downloads go to your browser's Downloads folder; recordings and notes stay in your account on the server.
