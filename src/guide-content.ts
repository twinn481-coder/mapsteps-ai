export type GuideSection = {
  title: string;
  intro?: string;
  steps?: string[];
  bullets?: string[];
  note?: string;
};

export type GuideDoc = {
  title: string;
  subtitle: string;
  updated: string;
  sections: GuideSection[];
};

export const GUIDE: Record<"en" | "vi" | "zh-TW", GuideDoc> = {
  en: {
    title: "MAPSTEPS AI — Beginner's guide",
    subtitle:
      "A step-by-step walkthrough of the website for new users: accounts, projects, AI study tools, recording lectures, scanning finished maps and exporting files.",
    updated: "Updated December 2026",
    sections: [
      {
        title: "1. Start in five minutes",
        intro:
          "MAPSTEPS AI is a private learning workspace for GIS, cartography, remote sensing and technical coursework. The interface, AI answers and generated study content always use the single language you select (English, Tiếng Việt or 中文（繁體）).",
        steps: [
          "Open https://mapsteps-ai.vercel.app. On a computer, navigation is in the left sidebar. On a phone, use the bottom dock: AI assistant, Record, Scan, Overview and New project; swipe the dock sideways for more items.",
          "Click Sign in (the + button in the top bar), choose Create account, enter your name, email and a password of at least 10 characters.",
          "Choose your interface language in the sidebar (computer) or at the right end of the bottom dock (phone). The same language is used for AI answers. When you switch language later, old AI content in another language is hidden and a Regenerate button is shown.",
          "Click New project, write a short project name, paste the assignment brief, choose the software (or keep AI auto-detect), attach reference files if you have them, and click Create project.",
          "Open the project from My projects or AI assistant, click Analyze assignment, then Generate workflow, follow the steps, tick completed items and ask questions in Project assistant.",
        ],
      },
      {
        title: "2. Know the main screen",
        bullets: [
          "Workspace: Overview (home page), New project, My projects, History.",
          "Learn: AI assistant, Lecture listener (called Record on phones), Reverse engineering (Scan on phones), Canva PPT, Software library, Knowledge base.",
          "Top bar: workspace/API status, project search, notifications (background alerts are not enabled yet), light/dark theme switch and the account/Sign in button.",
          "Sidebar bottom: Settings and Help & support. Help & support contains both quick answers and this complete guide.",
          "All projects, files, notes and recordings belong only to the signed-in account. The public site uses a shared server AI key; you may optionally save your own provider key in Settings.",
        ],
      },
      {
        title: "3. Create a project and upload files",
        steps: [
          "Click New project, enter a project name or attach a file, paste the assignment brief, select the software (ArcGIS Pro, QGIS, AutoCAD, Revit, Excel, Python or Other) and add files if needed.",
          "Supported text extraction: PDF, DOC, DOCX, XLSX and TXT. PNG/JPG images are read only when you press Run OCR in the project's Assignment files section.",
          "On the public Vercel site keep each file under 4 MB (up to 10 files at once). Scanned PDFs without a text layer are not OCR-processed; upload them as images or type the important text into the brief.",
          "Open My projects → Open project workspace. Write notes or results in Project content and click Save content.",
          "Add more documents later in Assignment files. Extracted text is indexed and used to answer questions in Project assistant.",
        ],
        note: "Only upload files you are allowed to share. Avoid passwords, ID numbers and highly sensitive records. AI requests send the selected parts of your content to the configured AI provider.",
      },
      {
        title: "4. Use the AI assistant on your assignment",
        steps: [
          "Open AI assistant or a saved project workspace and click Analyze assignment. The AI reads the brief and extracted documents and returns requirements, missing information, inputs, risks and method hints.",
          "Click Generate workflow to create a detailed step-by-step plan with objectives, concrete actions, parameters, checks, common errors and official data download sources.",
          "Follow the steps in your software, tick each completed step to save progress, and verify results yourself.",
          "Use Project assistant chat to ask follow-up questions. It searches extracted project files, your private Knowledge base documents and saved lecture notes / reverse-engineering guides in the current language, and cites the supporting parts.",
        ],
        note: "Download links in workflows come only from verified official portals (for example USGS, Copernicus, NASA Earthdata, OpenTopography, official GIS documentation and data.gov.tw). Always check dataset dates, licences and your teacher's requirements. AI output is study support, not guaranteed professional or survey-grade validation.",
      },
      {
        title: "5. Record lectures and study them",
        steps: [
          "Open Lecture listener (Record on phones), click Create lecture, enter a title, choose the spoken language (Tiếng Việt, 繁體中文, 简体中文 or English), optionally link a project, and create the lecture.",
          "Click Start recording and allow microphone access. Use Pause, Resume or Stop & save whenever needed. The timer and live waveform show the recording; audio is sealed automatically into 40-second chunks.",
          "Or click Upload audio file. The browser slices a long audio file into 40-second WAV chunks on your device before uploading.",
          "Completed chunks appear in the Full transcript tab with timestamps. Click a timestamp to replay that audio. A completed chunk with no recognizable speech is labelled [Unrecognized].",
          "If the network fails or you are offline, chunks are kept on this device in IndexedDB and shown in the Upload queue. Click Retry now or reconnect; uploaded audio is stored with the lecture on the server.",
          "Open Smart notes, Key points, Important terms, Formula & methods, Assignment detection or Exam preparation and click Generate notes. Notes are built only from the transcript and mark explicit items versus AI inference.",
          "Use Ask the lecture on the right to ask questions. Answers rely only on the transcript and cite [mm:ss] timestamps.",
        ],
        bullets: [
          "Multiple speakers are transcribed, but the provider does not label who said each sentence.",
          "Default monthly transcription limit: 300 minutes per account. AI notes and chat also share the monthly token allowance.",
          "Switching interface language hides saved notes and chat in another language until you regenerate them in the new language.",
        ],
      },
      {
        title: "6. Scan finished images and reconstruct the method",
        steps: [
          "Open Reverse engineering (Scan on phones), click Create analysis, enter a title, optionally link a project, add initial requirements and create the session.",
          "Upload up to 6 images (PNG, JPG or WEBP, max 3 MB each) from files or camera. The first image is the reference plate for marked regions and AI visual guidance.",
          "Use the zoom buttons (100–300%). Select Mark region and drag a rectangle on the first image around a legend, colour ramp or detail; edit its label in Marked regions. You may add other images for extra context.",
          "Pick a learning mode: Beginner, Intermediate, Advanced, Academic or Practical. Add extra requirements if needed and click Analyze images.",
          "Read the result layers: 01 Direct observations (with confidence levels), 02 AI assumptions, 03 Limits of the image, 04 Preparation, 05 Three-phase procedure (Prepare → Execute → Finish), 06 Finishing & quality control, 07 Visual guidance on the image.",
          "Click an item in Visual guidance to highlight its dashed box on the reference image. If you change mode, requirements or marked regions, click Re-analyze to apply them.",
        ],
        note: "The AI separates what is visible from assumptions and limits, but it can still be wrong. It cannot know hidden software settings, source data, dates or exact measurements that are not visible in the pictures.",
      },
      {
        title: "7. Make a Canva presentation from screenshots (Canva PPT)",
        steps: [
          "Open Canva PPT and upload PNG/JPG/WEBP screenshots with Add files or drag & drop, or copy an image and press Ctrl+V directly on the page to paste it.",
          "Add an optional note for each step, then fill Presentation title, Software/tool, Slide theme and Assignment brief/context.",
          "Choose Instant 0-token PPT (No AI) for a quick local deck, or AI Analyze & build slides to order screenshots, write Traditional Chinese captions and how-to steps, and build the deck.",
          "Check the slide preview, then click Download .PPTX (for Canva). Import the .pptx file into Canva, or use Open Canva Import / copied outline.",
        ],
        note: "The .pptx is generated in your browser by PptxGenJS. AI slide generation sends the screenshots to the configured vision provider and may take several seconds per batch; review the text and order before submitting.",
      },
      {
        title: "8. Workspace, maps and PDF export",
        bullets: [
          "Project workspace includes Project content (free-form notes saved with Save content), Project map, Assignment files, Learning assets, Workflow and Project assistant.",
          "Learning assets lists lectures and reverse-engineering sessions linked to the project. Click one to open that lecture or analysis in its studio.",
          "Project map: click Add GeoJSON layer to upload a .geojson/.json file (up to 5,000 features and 7 MB). Validate GeoJSON checks coordinate ranges, geometry structure and polygon rings only; it does not reproject data or certify topology or analytical accuracy.",
          "Export PDF downloads a server-generated report containing the current assignment analysis, workflow and latest screenshot checks. Read it before sharing.",
          "Deleting a project removes its files and messages. Settings → Danger zone → Delete account (type DELETE) permanently removes the account and all project data.",
        ],
      },
      {
        title: "9. Settings, language, AI credentials and account",
        bullets: [
          "Settings shows interface language, service status, monthly AI usage, AI provider configuration and account options.",
          "On the public site the shared server provider is Google Gemini (server text model gemini-3.5-flash-lite, vision model gemini-3-flash-preview). A personal key saved in Settings overrides the server key only for your account.",
          "Personal AI settings: Base URL, Text model, Vision model and API key for any OpenAI-compatible provider. The key is encrypted on the server and never shown again. Test AI connection checks it with a tiny request; Remove saved key deletes it.",
          "Interface language and light/dark theme are stored in this browser. Changing language affects interface, generated notes, analysis, workflows, reverse-engineering results and chat; old AI content in another language is hidden until regenerated.",
          "Forgot password: enter your email in the sign-in form. A reset link is valid for 30 minutes. If the server does not have SMTP email delivery configured, the page now says so clearly; contact the site administrator for a reset link. Never share your reset link.",
          "Always sign out on shared devices. Account deletion revokes the account and stored project data.",
        ],
      },
      {
        title: "10. Limits, cost and safety",
        bullets: [
          "Public site upload limits: keep project files under 4 MB each, reverse-engineering images under 3 MB (max 6), and audio chunks are cut into 40 seconds.",
          "AI provider calls time out around 60–90 seconds. Long recordings depend on browser storage; clearing browser data can remove an unsent offline queue.",
          "AI allowance defaults to 50,000 tokens per account per month and 2,000,000 tokens across the whole public site. If you see Too many requests, wait a moment and retry. Personal provider keys are billed by your own provider.",
          "Text extraction supports PDF, DOC, DOCX, XLSX, TXT. Scanned-PDF OCR, Shapefile/GeoTIFF parsing and automatic malware scanning are not available.",
          "Always verify formulas, steps, download portals and generated claims against official documentation and your assignment. AI may be incomplete or wrong.",
        ],
      },
      {
        title: "11. Beginner troubleshooting",
        bullets: [
          "AI says it is not configured: ask the administrator to check server AI variables, or save your own provider key in Settings. Never paste API keys into project chat.",
          "Upload failed or file too large: compress images/PDFs and keep limits (4 MB project files, 3 MB reverse images). Split very large notes into smaller documents.",
          "Microphone does not record: use HTTPS and allow microphone permission in the browser; close apps using the microphone, or use Upload audio file instead.",
          "No transcript or notes: wait until a chunk shows completed; in the Upload queue press Retry now when online; Generate notes and Ask the lecture require at least one completed transcript.",
          "Mixed languages: regenerate the notes, analysis, workflow or reverse-engineering result in the current language. Raw uploaded documents/transcripts keep their original language.",
          "No password-reset email: check the email address and spam folder; if the site reports email delivery is not configured, request a reset link from the administrator.",
          "Where do exported files go? .pptx and .pdf downloads go to your browser's Downloads folder; recordings and notes stay in your account on the server.",
        ],
      },
    ],
  },
  vi: {
    title: "MAPSTEPS AI — Hướng dẫn sử dụng cho người mới",
    subtitle:
      "Bài hướng dẫn chi tiết từng bước cách dùng website: tài khoản, dự án, trợ lý AI, ghi âm bài giảng, quét ảnh thành phẩm, tạo PPT Canva và xuất file.",
    updated: "Cập nhật tháng 12/2026",
    sections: [
      {
        title: "1. Bắt đầu trong 5 phút",
        intro:
          "MAPSTEPS AI là không gian học tập riêng tư cho GIS, bản đồ, viễn thám và các môn kỹ thuật. Giao diện, câu trả lời AI và nội dung học tập luôn dùng duy nhất một ngôn ngữ đã chọn (English, Tiếng Việt hoặc 中文（繁體）).",
        steps: [
          "Mở https://mapsteps-ai.vercel.app. Trên máy tính, menu nằm ở thanh bên trái. Trên điện thoại, dùng thanh dưới cùng: Trợ lý AI, Ghi âm, Quét ảnh, Tổng quan và Dự án mới; vuốt ngang thanh này để thấy các mục khác.",
          "Bấm Đăng nhập (nút dấu + ở góc trên bên phải), chọn Tạo tài khoản, nhập tên, email và mật khẩu tối thiểu 10 ký tự.",
          "Chọn ngôn ngữ giao diện ở thanh bên (máy tính) hoặc ở cuối thanh dưới (điện thoại). AI cũng trả lời bằng ngôn ngữ này. Khi đổi ngôn ngữ, nội dung AI cũ ở ngôn ngữ khác sẽ bị ẩn và hiện nút tạo lại.",
          "Bấm Dự án mới, nhập tên dự án, dán đề bài, chọn phần mềm (hoặc để AI tự nhận diện), đính kèm tài liệu tham khảo nếu có rồi bấm Tạo dự án.",
          "Mở dự án trong Dự án của tôi hoặc Trợ lý AI, bấm Phân tích đề bài rồi Tạo quy trình; làm theo từng bước, tích ô đã xong và đặt câu hỏi ở Trợ lý dự án.",
        ],
      },
      {
        title: "2. Hiểu màn hình chính",
        bullets: [
          "Không gian làm việc: Tổng quan (trang chủ), Dự án mới, Dự án của tôi, Lịch sử.",
          "Học tập: Trợ lý AI, Nghe bài giảng (trên điện thoại ghi Ghi âm), Phân tích ảnh (ghi Quét ảnh), Canva PPT, Thư viện phần mềm, Cơ sở kiến thức.",
          "Thanh trên cùng: trạng thái máy chủ/API, tìm dự án, thông báo (cảnh báo nền chưa bật), đổi giao diện sáng/tối và nút tài khoản/Đăng nhập.",
          "Cuối thanh bên: Cài đặt và Trợ giúp. Trợ giúp có câu trả lời nhanh và nút mở toàn bộ hướng dẫn chi tiết này.",
          "Mọi dự án, tệp, ghi chú và bản ghi thuộc riêng tài khoản đang đăng nhập. Bản công khai dùng chung khóa AI trên máy chủ; bạn có thể tự lưu khóa riêng trong Cài đặt.",
        ],
      },
      {
        title: "3. Tạo dự án và tải tài liệu",
        steps: [
          "Bấm Dự án mới, nhập tên dự án (có thể để trống nếu đính kèm tệp), dán đề bài, chọn phần mềm (ArcGIS Pro, QGIS, AutoCAD, Revit, Excel, Python hoặc Khác) và thêm tệp nếu cần.",
          "Định dạng trích xuất văn bản: PDF, DOC, DOCX, XLSX và TXT. Ảnh PNG/JPG chỉ được đọc chữ khi bạn bấm Chạy OCR trong mục Tệp bài tập của dự án.",
          "Trên bản Vercel công khai, mỗi tệp dưới 4 MB (tối đa 10 tệp mỗi lần). PDF quét ảnh không có lớp chữ sẽ không được OCR; hãy tải ảnh hoặc gõ nội dung quan trọng vào đề bài.",
          "Vào Dự án của tôi → Mở không gian dự án. Ghi chú hoặc kết quả vào Nội dung dự án rồi bấm Lưu nội dung.",
          "Có thể thêm tài liệu sau ở Tệp bài tập. Văn bản trích xuất được lập chỉ mục để Trợ lý dự án dùng khi trả lời.",
        ],
        note: "Chỉ tải lên tệp bạn được phép chia sẻ. Tránh mật khẩu, số CCCD/hộ chiếu, hồ sơ riêng tư. Khi gọi AI, phần nội dung được chọn sẽ được gửi tới nhà cung cấp AI đã cấu hình.",
      },
      {
        title: "4. Dùng Trợ lý AI cho bài tập",
        steps: [
          "Mở Trợ lý AI hoặc không gian dự án và bấm Phân tích đề bài. AI đọc đề và tài liệu đã trích xuất rồi trả về yêu cầu, thông tin còn thiếu, dữ liệu đầu vào, rủi ro và gợi ý phương pháp.",
          "Bấm Tạo quy trình để nhận kế hoạch từng bước chi tiết gồm mục tiêu, thao tác cụ thể, thông số, bước kiểm tra, lỗi thường gặp và link tải dữ liệu chính thức.",
          "Làm theo trong phần mềm, tích từng bước đã xong để lưu tiến độ và tự kiểm tra kết quả.",
          "Dùng chat Trợ lý dự án để hỏi tiếp. Trợ lý tìm trong tài liệu dự án đã trích xuất, tài liệu Cơ sở kiến thức riêng của bạn và ghi chú bài giảng / hướng dẫn quét ảnh cùng ngôn ngữ, có dẫn nguồn hỗ trợ.",
        ],
        note: "Link tải trong quy trình chỉ lấy từ cổng chính thức đã kiểm chứng (ví dụ USGS, Copernicus, NASA Earthdata, OpenTopography, tài liệu GIS chính hãng và data.gov.tw). Luôn kiểm tra ngày dữ liệu, giấy phép và yêu cầu của giáo viên. Kết quả AI chỉ là hỗ trợ học tập, không phải kiểm định chuyên nghiệp hay đo đạc chuẩn xác.",
      },
      {
        title: "5. Ghi âm bài giảng và học lại",
        steps: [
          "Mở Nghe bài giảng (trên điện thoại là Ghi âm), bấm Tạo bài giảng, nhập tên, chọn ngôn ngữ nói (Tiếng Việt, 繁體中文, 简体中文 hoặc English), liên kết dự án nếu muốn rồi tạo.",
          "Bấm Bắt đầu ghi âm và cho phép dùng micro. Dùng Tạm dừng, Tiếp tục hoặc Dừng & lưu khi cần. Đồng hồ và biểu đồ sóng âm hiển thị trực tiếp; âm thanh tự chia thành từng đoạn 40 giây.",
          "Hoặc bấm Tải tệp âm thanh. Trình duyệt tự cắt tệp dài thành các đoạn WAV 40 giây ngay trên thiết bị trước khi tải lên.",
          "Đoạn đã xử lý hiện dần trong tab Toàn bộ transcript kèm mốc thời gian. Bấm mốc thời gian để nghe lại đoạn đó. Đoạn không nhận diện được sẽ ghi [Không nhận diện được].",
          "Khi mất mạng, các đoạn được lưu tạm trong trình duyệt (IndexedDB) và hiện ở Hàng đợi tải lên. Bấm Thử lại ngay hoặc chờ có mạng; đoạn tải thành công được lưu cùng bài giảng trên máy chủ.",
          "Mở các tab Ghi chú thông minh, Ý chính, Thuật ngữ quan trọng, Công thức & phương pháp, Bài tập được giao hoặc Ôn thi rồi bấm Tạo ghi chú. Ghi chú chỉ dựa trên transcript và ghi rõ nội dung trực tiếp hay do AI suy luận.",
          "Dùng ô Hỏi bài giảng bên phải để đặt câu hỏi; câu trả lời chỉ dựa trên transcript và dẫn mốc [mm:ss].",
        ],
        bullets: [
          "Nhiều người nói đều được nhận diện giọng nói, nhưng nhà cung cấp chưa gắn nhãn ai đang nói.",
          "Giới hạn mặc định: 300 phút nhận diện giọng nói mỗi tài khoản mỗi tháng. Ghi chú và hỏi đáp cũng dùng chung hạn mức token tháng.",
          "Đổi ngôn ngữ giao diện sẽ ẩn ghi chú và chat đã lưu ở ngôn ngữ khác cho tới khi bạn tạo lại bằng ngôn ngữ mới.",
        ],
      },
      {
        title: "6. Quét ảnh thành phẩm và hiểu cách tái tạo",
        steps: [
          "Mở Phân tích ảnh (trên điện thoại là Quét ảnh), bấm Tạo phiên phân tích, nhập tên, có thể liên kết dự án, thêm yêu cầu ban đầu rồi tạo.",
          "Tải lên tối đa 6 ảnh PNG, JPG hoặc WEBP (mỗi ảnh tối đa 3 MB) từ tệp hoặc camera. Ảnh đầu tiên là ảnh tham chiếu để đánh dấu vùng và xem chỉ dẫn thị giác của AI.",
          "Dùng nút thu/phóng 100–300%. Chọn Đánh dấu vùng rồi kéo chuột/ngón tay trên ảnh đầu tiên để khoanh chú giải, thang màu hoặc chi tiết cần chú ý; sửa nhãn ở mục Vùng đã đánh dấu. Có thể thêm ảnh khác để cung cấp thêm bối cảnh.",
          "Chọn chế độ học: Người mới, Trung cấp, Nâng cao, Học thuật hoặc Thực hành. Thêm yêu cầu nếu cần rồi bấm Phân tích ảnh.",
          "Đọc kết quả theo từng lớp: 01 Quan sát trực tiếp (kèm mức độ chắc chắn), 02 Giả định của AI, 03 Giới hạn từ ảnh, 04 Chuẩn bị nguồn lực, 05 Quy trình 3 giai đoạn (Chuẩn bị → Thực hiện → Hoàn thiện), 06 Hoàn thiện & kiểm soát chất lượng, 07 Chỉ dẫn thị giác trên ảnh.",
          "Bấm một mục trong Chỉ dẫn thị giác để làm nổi vùng nét đứt tương ứng trên ảnh tham chiếu. Nếu đổi chế độ, yêu cầu hoặc vùng đánh dấu, bấm Phân tích lại để áp dụng.",
        ],
        note: "AI tách rõ điều nhìn thấy với giả định và giới hạn, nhưng vẫn có thể sai. Ảnh không thể cho biết cài đặt phần mềm ẩn, nguồn dữ liệu, ngày chụp hay số đo chính xác nếu chúng không xuất hiện trong hình.",
      },
      {
        title: "7. Tạo bài thuyết trình Canva từ ảnh chụp (Canva PPT)",
        steps: [
          "Mở Canva PPT và tải ảnh chụp PNG/JPG/WEBP bằng Chọn tệp hoặc kéo thả, hoặc sao chép ảnh rồi bấm Ctrl+V ngay trên trang để dán.",
          "Ghi chú tùy chọn cho từng bước, sau đó điền Tiêu đề bài thuyết trình, Phần mềm / công cụ, Phong cách slide và Yêu cầu đề bài / bối cảnh.",
          "Chọn Tạo nhanh không tốn token (0 token) để tạo nhanh không gọi AI, hoặc AI phân tích ảnh & dựng slide để AI tự sắp xếp thứ tự ảnh, viết chú thích và các bước làm bằng tiếng Trung phồn thể và tạo dàn ý.",
          "Xem trước slide rồi bấm Tải file .PPTX (mở vào Canva). Có thể nhập file .pptx vào Canva để chỉnh sửa hoặc dùng nút Mở Canva Import / copy dàn ý.",
        ],
        note: "File .pptx được tạo ngay trong trình duyệt bằng PptxGenJS. Khi dùng AI, ảnh chụp sẽ được gửi tới nhà cung cấp AI thị giác đã cấu hình và có thể mất vài giây mỗi nhóm; hãy kiểm tra nội dung và thứ tự trước khi nộp bài.",
      },
      {
        title: "8. Workspace, bản đồ và xuất PDF",
        bullets: [
          "Không gian dự án gồm: Nội dung dự án (ghi chú tự do, lưu bằng Lưu nội dung), Bản đồ dự án, Tệp bài tập, Tài nguyên học tập, Quy trình và Trợ lý dự án.",
          "Tài nguyên học tập liệt kê các bài giảng và phiên phân tích ảnh đã liên kết với dự án; bấm một dòng để mở đúng bài giảng hoặc phiên phân tích đó.",
          "Bản đồ dự án: bấm Thêm lớp GeoJSON để tải tệp .geojson/.json (tối đa 5.000 đối tượng, 7 MB). Kiểm tra GeoJSON chỉ xét phạm vi tọa độ, cấu trúc hình học và vòng khép kín; không chuyển đổi hệ tọa độ hay chứng nhận độ chính xác/topology.",
          "Xuất PDF tải báo cáo do máy chủ tạo gồm phân tích đề bài hiện tại, quy trình và kết quả kiểm tra ảnh chụp mới nhất. Hãy đọc lại trước khi chia sẻ.",
          "Xóa dự án sẽ xóa tệp và tin nhắn của dự án. Cài đặt → Vùng nguy hiểm → Xóa tài khoản (gõ DELETE) sẽ xóa vĩnh viễn tài khoản và toàn bộ dữ liệu dự án.",
        ],
      },
      {
        title: "9. Cài đặt, ngôn ngữ, khóa AI và tài khoản",
        bullets: [
          "Cài đặt hiển thị ngôn ngữ giao diện, trạng thái dịch vụ, mức dùng AI trong tháng, cấu hình nhà cung cấp AI và tùy chọn tài khoản.",
          "Trên bản công khai, máy chủ đang dùng Google Gemini (model văn bản gemini-3.5-flash-lite, model thị giác gemini-3-flash-preview). Khóa cá nhân lưu trong Cài đặt sẽ ghi đè khóa máy chủ chỉ cho tài khoản của bạn.",
          "Khóa AI cá nhân: nhập Địa chỉ API, Model văn bản, Model hình ảnh và Khóa API của nhà cung cấp tương thích OpenAI. Khóa được mã hóa trên máy chủ và không hiển thị lại. Nút Kiểm tra kết nối AI gửi thử một yêu cầu nhỏ; nút Xóa khóa đã lưu sẽ xóa khóa đó.",
          "Ngôn ngữ giao diện và giao diện sáng/tối được lưu trong trình duyệt này. Đổi ngôn ngữ ảnh hưởng giao diện, ghi chú, phân tích, quy trình, kết quả phân tích ảnh và chat; nội dung AI cũ ở ngôn ngữ khác bị ẩn tới khi tạo lại.",
          "Quên mật khẩu: nhập email ở biểu mẫu đăng nhập. Liên kết đặt lại có hiệu lực 30 phút. Nếu máy chủ chưa cấu hình gửi email SMTP, trang sẽ báo rõ và bạn cần liên hệ quản trị viên để lấy liên kết. Không chia sẻ liên kết đặt lại cho ai khác.",
          "Luôn đăng xuất khi dùng máy chung. Xóa tài khoản sẽ thu hồi tài khoản và dữ liệu dự án đã lưu.",
        ],
      },
      {
        title: "10. Giới hạn, chi phí và an toàn",
        bullets: [
          "Giới hạn bản công khai: tệp dự án dưới 4 MB mỗi tệp, ảnh phân tích ngược dưới 3 MB (tối đa 6 ảnh), âm thanh chia đoạn 40 giây.",
          "Lệnh gọi AI có giới hạn thời gian khoảng 60–90 giây, vì vậy âm thanh được chia đoạn 40 giây. Ghi âm dài phụ thuộc bộ nhớ trình duyệt; xóa dữ liệu trình duyệt có thể làm mất hàng đợi chưa tải.",
          "Hạn mức AI mặc định: 50.000 token mỗi tài khoản mỗi tháng và 2.000.000 token cho toàn bộ trang công khai. Nếu gặp lỗi quá nhiều yêu cầu, hãy chờ một lúc rồi thử lại. Khóa AI cá nhân do nhà cung cấp của bạn tính phí.",
          "Trích xuất văn bản hỗ trợ PDF, DOC, DOCX, XLSX, TXT. Chưa hỗ trợ OCR PDF quét ảnh, đọc Shapefile/GeoTIFF và quét virus tự động.",
          "Luôn kiểm chứng công thức, thao tác, cổng tải dữ liệu và nội dung AI với tài liệu chính thức và yêu cầu bài tập. AI có thể thiếu hoặc sai sót.",
        ],
      },
      {
        title: "11. Xử lý lỗi thường gặp cho người mới",
        bullets: [
          "AI báo chưa cấu hình: báo quản trị viên kiểm tra cấu hình AI máy chủ, hoặc tự lưu khóa nhà cung cấp trong Cài đặt. Không dán khóa API vào chat dự án.",
          "Tải tệp thất bại hoặc quá lớn: nén ảnh/PDF và giữ đúng giới hạn (tệp dự án 4 MB, ảnh phân tích 3 MB). Chia ghi chú quá dài thành nhiều tệp nhỏ.",
          "Micro không ghi âm: dùng HTTPS và cấp quyền micro cho trình duyệt; đóng ứng dụng khác đang dùng micro, hoặc dùng Tải tệp âm thanh.",
          "Chưa có transcript hoặc ghi chú: chờ một đoạn báo hoàn tất; trong Hàng đợi tải lên bấm Thử lại ngay khi có mạng; Tạo ghi chú và Hỏi bài giảng cần ít nhất một đoạn transcript hoàn chỉnh.",
          "Thấy trộn ngôn ngữ: tạo lại ghi chú, phân tích, quy trình hoặc kết quả quét ảnh bằng ngôn ngữ hiện tại. Tài liệu gốc và transcript đã tải lên vẫn giữ ngôn ngữ gốc.",
          "Không nhận được email đặt lại mật khẩu: kiểm tra đúng email đã đăng ký và thư rác; nếu web báo chưa cấu hình gửi thư, hãy nhờ quản trị viên tạo liên kết đặt lại.",
          "File xuất nằm ở đâu? Tệp .pptx và .pdf được trình duyệt lưu vào thư mục Downloads; bản ghi và ghi chú vẫn nằm trong tài khoản của bạn trên máy chủ.",
        ],
      },
    ],
  },
  "zh-TW": {
    title: "MAPSTEPS AI — 新手使用指南",
    subtitle:
      "一步步帶你認識網站：帳號、專案、AI 助理、講座錄音、成品影像掃描、Canva 簡報與檔案匯出。",
    updated: "更新於 2026 年 12 月",
    sections: [
      {
        title: "1. 五分鐘快速上手",
        intro:
          "MAPSTEPS AI 是為 GIS、地圖製圖、遙測與工程課程打造的私人學習工作區。介面、AI 回答與學習內容一律使用你選擇的單一語言（English、Tiếng Việt 或 中文（繁體））。",
        steps: [
          "開啟 https://mapsteps-ai.vercel.app。電腦版使用左側選單；手機版使用下方工具列：AI 助理、錄音、影像掃描、總覽與新增專案，左右滑動可看更多項目。",
          "按右上角「＋」登入按鈕，選「建立帳號」，輸入姓名、Email 與至少 10 個字元的密碼。",
          "在左側（電腦）或下方工具列末端（手機）選擇介面語言。AI 也會用同一種語言回答。之後切換語言時，其他語言的舊 AI 內容會先隱藏並提供重新產生按鈕。",
          "按「新增專案」，輸入專案名稱、貼上作業說明、選擇軟體（或交由 AI 自動判斷）、附加參考檔案後建立專案。",
          "到「我的專案」或「AI 助理」開啟專案，按「分析作業」，再按「產生流程」；依照步驟操作、勾選完成，並可在「專案助理」提問。",
        ],
      },
      {
        title: "2. 認識主畫面",
        bullets: [
          "工作區：總覽（首頁）、新增專案、我的專案、歷史紀錄。",
          "學習區：AI 助理、講座聆聽（手機會顯示「錄音」）、影像逆向分析（手機會顯示「影像掃描」）、Canva 簡報、軟體資料庫、知識庫。",
          "上方列：伺服器／API 狀態、搜尋專案、通知（背景提醒尚未啟用）、深淺主題切換與帳號／登入按鈕。",
          "左側下方：設定與說明。說明中有快速問答，也可按按鈕開啟這份完整使用指南。",
          "所有專案、檔案、筆記與錄音都只屬於目前登入的帳號。公開網站預設共用伺服器端的 AI 金鑰；你也可以在設定中儲存自己的金鑰。",
        ],
      },
      {
        title: "3. 建立專案與上傳文件",
        steps: [
          "按「新增專案」，輸入專案名稱（若只上傳檔案可留空）、貼上作業說明、選擇軟體（ArcGIS Pro、QGIS、AutoCAD、Revit、Excel、Python 或其他），需要時附加檔案。",
          "可擷取文字的文件格式：PDF、DOC、DOCX、XLSX、TXT。PNG／JPG 圖片必須在專案的「作業檔案」按「執行 OCR」才會辨識文字。",
          "在公開版 Vercel 上，每個檔案請小於 4 MB（每次最多選 10 個檔案）。沒有文字層的掃描 PDF 不會被 OCR；可改上傳圖片或在作業說明中輸入重點文字。",
          "開啟「我的專案」→「開啟專案工作區」。在「專案內容」填寫筆記或結果，按「儲存內容」。",
          "之後可在「作業檔案」繼續加入文件；擷取出的文字會建立索引，供「專案助理」回答問題。",
        ],
        note: "只上傳你有權分享的檔案。避免上傳密碼、身分證號或高度隱私資料。呼叫 AI 時，相關內容會傳送給已設定的 AI 服務供應商。",
      },
      {
        title: "4. 用 AI 助理處理作業",
        steps: [
          "開啟「AI 助理」或已儲存專案的工作區，按「分析作業」。AI 會讀取作業說明與已擷取文件，回傳需求、缺少的資訊、輸入資料、風險與方法提示。",
          "按「產生流程」取得完整逐步計畫，包含目標、具體操作、參數、檢查點、常見錯誤與官方資料下載來源。",
          "在軟體中照著操作，完成一步就勾選一步以儲存進度，並自行檢查結果。",
          "在「專案助理」聊天室追問。助理會搜尋專案已擷取文件、你的私人知識庫文件，以及同語言的講座筆記與影像逆向指南，並標示支持內容的來源段落。",
        ],
        note: "流程中的下載連結只來自已驗證的官方入口（例如 USGS、Copernicus、NASA Earthdata、OpenTopography、官方 GIS 文件與 data.gov.tw）。務必檢查資料日期、授權與老師要求。AI 只是學習輔助，不保證具專業或測量級正確性。",
      },
      {
        title: "5. 錄製講座並複習",
        steps: [
          "開啟「講座聆聽」（手機顯示「錄音」），按「建立講座」，輸入名稱、選擇口說語言（Tiếng Việt、繁體中文、简体中文、English），可選擇連結專案後建立。",
          "按「開始錄音」並允許麥克風權限。需要時使用暫停、繼續或停止並儲存。計時器與即時波形會顯示狀態，音訊每 40 秒自動切成一段。",
          "也可按「上傳音訊檔」。瀏覽器會先在裝置上把長音訊切成 40 秒的 WAV 片段再上傳。",
          "完成的片段會逐步出現在「完整逐字稿」並附時間戳。點時間戳可重播該段音訊；無法辨識的片段會標示為 [無法辨識]。",
          "斷網時片段會暫存在瀏覽器（IndexedDB）並列於上傳佇列；恢復連線後按「立即重試」，成功上傳的音訊與講座一起存到伺服器。",
          "使用智慧筆記、重點、重要術語、公式與方法、作業偵測、考試準備等分頁，完成至少一段逐字稿後按「產生筆記」。筆記只依逐字稿產生，並區分直接提及與 AI 推論。",
          "右側「詢問講座」可提問；回答只依逐字稿並引用 [mm:ss] 時間戳。",
        ],
        bullets: [
          "可收錄多人對話，但目前不會標示哪一句是誰說的。",
          "語音轉錄預設每月每帳號 300 分鐘；筆記與問答也共用每月 Token 額度。",
          "切換介面語言後，其他語言的筆記與對話會隱藏，需用新語言重新產生。",
        ],
      },
      {
        title: "6. 掃描成品影像並理解製作方法",
        steps: [
          "開啟「影像逆向分析」（手機顯示「影像掃描」），按「建立分析」，輸入名稱、可連結專案、填寫初始需求後建立。",
          "上傳最多 6 張 PNG、JPG 或 WEBP（每張不超過 3 MB），可從檔案選擇或使用相機。第一張圖是標記區域與 AI 視覺指引的參考圖。",
          "使用 100–300% 縮放。選擇「標記區域」後在第一張圖上拖曳框選圖例、色帶或細節，可在「已標記區域」修改名稱；也可加入其他圖片補充背景。",
          "選擇學習模式：初學者、中級、進階、學術或實務。需要時補充要求，然後按「分析圖片」。",
          "閱讀各層結果：01 直接觀察（含信心程度）、02 AI 假設、03 圖片限制、04 準備資源、05 三階段流程（準備 → 執行 → 完成）、06 完成與品質檢查、07 圖片視覺指引。",
          "點選「視覺指引」中的項目，會在參考圖上突顯對應虛線框。若更改模式、要求或標記區域，按「重新分析」套用。",
        ],
        note: "AI 會區分圖片中可見的內容、假設與限制，但仍可能出錯。圖片看不出隱藏的軟體設定、資料來源、拍攝日期或精確量測值。",
      },
      {
        title: "7. 用截圖製作 Canva 簡報（Canva PPT）",
        steps: [
          "開啟「Canva PPT」，用「選擇檔案」或拖曳上傳 PNG／JPG／WEBP 截圖；也可複製圖片後直接在頁面按 Ctrl+V 貼上。",
          "可為每張圖填寫備註，再填寫簡報標題、軟體／工具、簡報配色與作業說明／背景。",
          "想快速製作可選「快速建立（0 Token、不呼叫 AI）」；要 AI 自動排序截圖、產生繁體中文圖片說明與操作步驟，選 AI 分析並建立簡報。",
          "檢查投影片預覽後，按「下載 .PPTX（匯入 Canva）」。可把 .pptx 匯入 Canva 編輯，或使用「開啟 Canva 匯入」與複製大綱。",
        ],
        note: ".pptx 由瀏覽器內的 PptxGenJS 產生。使用 AI 時會把截圖傳給已設定的視覺 AI 供應商，每批可能需要數秒；提交前請檢查文字與順序。",
      },
      {
        title: "8. 工作區、地圖與 PDF 匯出",
        bullets: [
          "專案工作區包含：專案內容（自由筆記，按「儲存內容」儲存）、專案地圖、作業檔案、學習資源、工作流程與專案助理。",
          "「學習資源」列出已連結到此專案的講座與影像分析；點一下即可在對應工作室開啟該項目。",
          "專案地圖：按「新增 GeoJSON 圖層」上傳 .geojson／.json（最多 5,000 個要素、7 MB）。「驗證 GeoJSON」只檢查座標範圍、幾何結構與多邊形閉合；不會重新投影，也不認證拓撲或分析正確性。",
          "「匯出 PDF」下載伺服器產生的報告，含目前的作業分析、流程與最新截圖檢查結果；分享前請先閱讀。",
          "刪除專案會移除其檔案與訊息。設定 → 危險區域 → 刪除帳號（輸入 DELETE）會永久刪除帳號與全部專案資料。",
        ],
      },
      {
        title: "9. 設定、語言、AI 金鑰與帳號",
        bullets: [
          "設定頁顯示介面語言、服務狀態、本月 AI 用量、AI 供應商設定與帳號選項。",
          "公開網站的伺服器共用供應商為 Google Gemini（文字模型 gemini-3.5-flash-lite、視覺模型 gemini-3-flash-preview）。在設定中儲存的個人金鑰只會覆蓋你自己帳號的伺服器金鑰。",
          "個人 AI 設定：任何相容 OpenAI 介面的 API 位址、文字模型、視覺模型與 API 金鑰。金鑰在伺服器加密儲存且不再顯示；「檢查 AI 連線」會用極小請求測試，「移除已儲存的金鑰」可刪除。",
          "介面語言與深淺主題儲存在目前瀏覽器。切換語言會影響介面、筆記、分析、流程、影像分析結果與對話；其他語言的舊 AI 內容會隱藏直到重新產生。",
          "忘記密碼：在登入表單輸入 Email。重設連結有效 30 分鐘。若伺服器尚未設定 SMTP 寄信，頁面會明確告知，請聯絡管理員取得重設連結。切勿把重設連結分享給他人。",
          "在共用電腦使用後請登出。刪除帳號會撤銷帳號與已儲存的專案資料。",
        ],
      },
      {
        title: "10. 使用限制、費用與安全",
        bullets: [
          "公開版限制：專案檔案每個 4 MB 以下、影像分析每張 3 MB 以下（最多 6 張）、音訊每 40 秒切成一段。",
          "AI 供應商呼叫約 60–90 秒逾時，因此音訊以 40 秒分段。長錄音依賴瀏覽器儲存空間；清除瀏覽器資料可能清掉尚未上傳的離線佇列。",
          "AI 預設額度：每帳號每月 50,000 Token，全站每月 2,000,000 Token。若出現「要求過多」請稍候再試。個人金鑰的費用由你自己的供應商計算。",
          "文字擷取支援 PDF、DOC、DOCX、XLSX、TXT；尚未支援掃描 PDF 的 OCR、Shapefile／GeoTIFF 解析與自動病毒掃描。",
          "請務必用官方文件與作業要求核對 AI 產生的公式、步驟、下載入口與結論；AI 可能不完整或錯誤。",
        ],
      },
      {
        title: "11. 新手常見問題排除",
        bullets: [
          "AI 顯示未設定：請管理員檢查伺服器 AI 設定，或在設定中儲存自己的供應商金鑰。不要把 API 金鑰貼到專案聊天室。",
          "上傳失敗或檔案太大：壓縮圖片／PDF 並遵守限制（專案檔 4 MB、影像分析 3 MB）。太長的筆記可拆成多個檔案。",
          "麥克風無法錄音：使用 HTTPS 並允許瀏覽器麥克風權限，關閉佔用麥克風的程式，或改用「上傳音訊檔」。",
          "沒有逐字稿或筆記：等片段狀態變成完成；離線佇列在有網路時按「立即重試」；「產生筆記」與「詢問講座」至少需要一段完成逐字稿。",
          "內容語言混在一起：用目前介面語言重新產生筆記、分析、流程或影像結果。原始上傳文件與逐字稿仍保留原語言。",
          "收不到密碼重設信：確認使用註冊的 Email 並查看垃圾郵件；若網站顯示尚未設定寄信，請向管理員索取重設連結。",
          "匯出的檔案在哪裡？.pptx 與 .pdf 由瀏覽器存到 Downloads 資料夾；錄音與筆記保存在你帳號的伺服器資料中。",
        ],
      },
    ],
  },
};
