import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Activity, ArrowDown, ArrowRight, Bell, BookOpen, Camera, Check, CheckCircle2, ChevronDown,
  CircleHelp, Clock3, Command, Compass, FileText, FolderKanban, GraduationCap,
  ExternalLink, History, Layers3, LayoutDashboard, Menu, Mic, Moon, MoreHorizontal, Plus, Presentation, Search, Settings2,
  Printer, Send, Sparkles, Upload, User, X,
} from "lucide-react";
import { api, apiUrl, clearToken, isStaticPreview, token } from "./api";
import type { MapLayer } from "./project-map";

const ProjectMap = lazy(() => import("./project-map").then((module) => ({ default: module.ProjectMap })));
const ProjectPassport = lazy(() => import("./project-passport").then((module) => ({ default: module.ProjectPassport })));
const HomeEditorial = lazy(() => import("./home-editorial").then((module) => ({ default: module.HomeEditorial })));
const LectureListener = lazy(() => import("./lecture-listener").then((module) => ({ default: module.LectureListener })));
const ReverseEngineering = lazy(() => import("./reverse-engineering").then((module) => ({ default: module.ReverseEngineering })));
const CanvaPptStudio = lazy(() => import("./canva-ppt-studio").then((module) => ({ default: module.CanvaPptStudio })));
const UserGuideModal = lazy(() => import("./user-guide").then((module) => ({ default: module.UserGuideModal })));
const LazyMathText = lazy(() => import("./math-text").then((module) => ({ default: module.MathText })));
function MathText({ text }: { text: string }) {
  return <Suspense fallback={text}><LazyMathText text={text}/></Suspense>;
}

type Project = { id: string; title: string; app: string; updatedAt: string; progress: number; color: string };
const nav = [
  { label: "WORKSPACE", items: [{ name: "Overview", icon: LayoutDashboard }, { name: "New project", icon: Plus }, { name: "My projects", icon: FolderKanban }, { name:"History",icon:History }] },
  { label: "LEARN", items: [{ name: "AI assistant", icon: Sparkles }, { name: "Lecture listener", icon: Mic }, { name: "Reverse engineering", icon: Camera }, { name: "Canva PPT", icon: Presentation }, { name: "Software library", icon: Layers3 }, { name: "Knowledge base", icon: BookOpen }] },
];
type UiLanguage="en"|"vi"|"zh-TW";
function storedUiLanguage():UiLanguage {
  const value=localStorage.getItem("mapsteps_ui_language");
  return value==="vi"||value==="zh-TW"?value:"en";
}
const uiCopy:Record<UiLanguage,Record<string,string>>={
  en:{},
  vi:{
    "Overview":"Tổng quan","New project":"Dự án mới","My projects":"Dự án của tôi","History":"Lịch sử",
    "AI assistant":"Trợ lý AI","Lecture listener":"Nghe bài giảng","Reverse engineering":"Phân tích ảnh","Canva PPT":"Tạo PPT Canva","Software library":"Thư viện phần mềm","Knowledge base":"Cơ sở kiến thức",
    "Learning assets":"Tài nguyên học tập","No learning assets linked yet. Link a lecture or image analysis to this project from its studio.":"Chưa liên kết tài nguyên học tập. Hãy liên kết bài giảng hoặc phân tích ảnh với dự án này từ phòng studio tương ứng.",
    "Hello, {name}":"Xin chào, {name}","MAP CANVAS":"KHUNG BẢN ĐỒ","Project map":"Bản đồ dự án","features":"đối tượng","Add GeoJSON layer":"Thêm lớp GeoJSON","Map layer added.":"Đã thêm lớp bản đồ.","The file is not valid GeoJSON.":"Tệp không phải GeoJSON hợp lệ.","Could not add the map layer.":"Không thêm được lớp bản đồ.","Could not remove the map layer.":"Không xóa được lớp bản đồ.","ILLUSTRATIVE · NOT PROJECT DATA":"MINH HỌA · KHÔNG PHẢI DỮ LIỆU DỰ ÁN","LAYERS ON":"ĐANG BẬT LỚP","Desktop GIS, geoprocessing, raster analysis and map layouts.":"GIS máy tính, xử lý không gian, phân tích raster và bố cục bản đồ.","Open-source GIS user manual, processing tools and project workflows.":"Tài liệu người dùng GIS mã nguồn mở, công cụ xử lý và quy trình dự án.","Web maps, hosted layers, analysis and organization workflows.":"Bản đồ web, lớp dữ liệu lưu trữ, phân tích và quy trình tổ chức.","Earth Engine guides, data catalog and JavaScript/Python APIs.":"Hướng dẫn Earth Engine, danh mục dữ liệu và API JavaScript/Python.","Official Autodesk product help, commands, layers and plotting.":"Trợ giúp chính thức của Autodesk về lệnh, lớp và in bản vẽ.","Autodesk Revit help for modeling, views, families and schedules.":"Trợ giúp Revit về mô hình hóa, khung nhìn, họ đối tượng và bảng thống kê.","Civil engineering design, surfaces, corridors and documentation.":"Thiết kế kỹ thuật dân dụng, bề mặt, tuyến đường và hồ sơ.","Official SketchUp learning materials, modeling and LayOut help.":"Tài liệu học SketchUp chính thức, mô hình hóa và trợ giúp LayOut.","Microsoft support for formulas, tables, charts and data analysis.":"Hướng dẫn Microsoft về công thức, bảng, biểu đồ và phân tích dữ liệu.","Official Python tutorial and language reference.":"Hướng dẫn Python chính thức và tài liệu ngôn ngữ.","Spatial analysis, from brief to map":"Phân tích không gian, từ đề bài đến bản đồ","Continue your GIS projects.":"Tiếp tục các dự án GIS của bạn.","Sign in to save projects and use the AI assistant.":"Đăng nhập để lưu dự án và dùng trợ lý AI.",
    "Your projects":"Dự án của bạn","All projects":"Tất cả dự án","Pick up where you left off.":"Tiếp tục công việc còn dang dở.",
    "Recent activity":"Hoạt động gần đây","Your workspace at a glance":"Tổng quan hoạt động trong không gian làm việc",
    "View history":"Xem lịch sử","No projects yet":"Chưa có dự án","Sign in to load your projects":"Đăng nhập để tải dự án","Create project":"Tạo dự án",
    "Start with your assignment":"Bắt đầu với bài tập của bạn","PROJECT NAME":"TÊN DỰ ÁN","ASSIGNMENT BRIEF":"MÔ TẢ BÀI TẬP",
    "SOFTWARE":"PHẦN MỀM","REFERENCE FILES":"TỆP THAM KHẢO","Choose files":"Chọn tệp",
    "Cancel":"Hủy","Sign in":"Đăng nhập","Create account":"Tạo tài khoản","Welcome back":"Chào mừng bạn quay lại",
    "Settings":"Cài đặt","AI RESPONSE LANGUAGE":"NGÔN NGỮ PHẢN HỒI AI","INTERFACE LANGUAGE":"NGÔN NGỮ GIAO DIỆN",
    "APPEARANCE":"GIAO DIỆN","SERVICE STATUS":"TRẠNG THÁI DỊCH VỤ","Done":"Xong","Sign out":"Đăng xuất",
    "Vietnamese":"Tiếng Việt","Traditional Chinese":"中文（繁體）","English":"English","Simplified Chinese":"Tiếng Trung giản thể",
    "View all projects":"Xem tất cả dự án","Project updated":"Dự án đã cập nhật",
    "YOUR MAPSTEPS ACCOUNT":"TÀI KHOẢN MAPSTEPS","Reset your password":"Đặt lại mật khẩu",
    "Choose a new password":"Tạo mật khẩu mới",
    "Create your account":"Tạo tài khoản","EMAIL":"EMAIL","NAME":"HỌ TÊN","PASSWORD":"MẬT KHẨU",
    "Forgot password?":"Quên mật khẩu?","Back to sign in":"Quay lại đăng nhập",
    "Send reset link":"Gửi liên kết đặt lại","Update password":"Cập nhật mật khẩu",
    "New workspace":"Không gian dự án mới","Assignment files":"Tệp bài tập",
    "Workflow":"Quy trình","Project assistant":"Trợ lý dự án","Analyze assignment":"Phân tích bài tập",
    "Generate workflow":"Tạo quy trình","Export PDF":"Xuất PDF","Verify screenshot":"Kiểm tra ảnh chụp",
    "Ask about this assignment...":"Hỏi về bài tập này...",
    "DATABASE":"CƠ SỞ DỮ LIỆU","AI chat":"Trò chuyện AI","Vision":"Thị giác AI",
    "TRUSTED REFERENCES":"TÀI LIỆU THAM KHẢO ĐÁNG TIN CẬY","SOFTWARE DIRECTORY":"DANH MỤC PHẦN MỀM",
    "Open official manuals and version-specific technical references. Project AI currently retrieves from documents uploaded to that project; these links are not yet indexed into AI answers.":"Mở hướng dẫn chính thức và tài liệu kỹ thuật theo phiên bản. AI hiện chỉ tìm trong tài liệu tải lên từng dự án; các liên kết này chưa được lập chỉ mục.",
    "Find official product documentation for supported GIS, CAD/BIM and data tools.":"Tìm tài liệu chính thức cho các công cụ GIS, CAD/BIM và dữ liệu.",
    "Open official documentation":"Mở tài liệu chính thức","No matching resources":"Không tìm thấy tài liệu phù hợp",
    "Try a different software name.":"Hãy thử tên phần mềm khác.","PROJECT ACTIVITY":"HOẠT ĐỘNG DỰ ÁN",
    "Recent project updates and project-scoped conversation messages.":"Cập nhật dự án và tin nhắn trao đổi gần đây.",
    "No project history yet":"Chưa có lịch sử dự án","Activity appears here after you create projects and use the project assistant.":"Hoạt động sẽ xuất hiện tại đây sau khi bạn tạo dự án và dùng trợ lý.",
    "No notifications yet. Background job alerts are not enabled.":"Chưa có thông báo. Cảnh báo tác vụ nền chưa được bật.",
    "Choose a project to continue":"Chọn dự án để tiếp tục","Open project assistant":"Mở trợ lý dự án",
    "No saved projects to assist with":"Chưa có dự án để hỗ trợ","Create a project and add its assignment first.":"Hãy tạo dự án và thêm nội dung bài tập trước.",
    "Your activity at a glance":"Hoạt động không gian làm việc","Open project workspace":"Mở không gian dự án",
    "New to technical workflows?":"Mới làm quen với quy trình kỹ thuật?","Explore the software library and build confidence one tool at a time.":"Khám phá thư viện phần mềm và làm quen từng công cụ.","Explore library":"Khám phá thư viện",
    "Your activity will show up here":"Hoạt động sẽ hiển thị tại đây","Project updates and assistant messages will appear here.":"Cập nhật dự án và tin nhắn trợ lý sẽ xuất hiện tại đây.",
    "Progress":"Tiến độ","steps":"bước","characters extracted":"ký tự đã trích xuất","Text extraction pending":"Đang chờ trích xuất văn bản",
    "No files attached to this project.":"Dự án chưa có tệp đính kèm.","Run OCR":"Chạy OCR","Objective:":"Mục tiêu:","Prepare:":"Chuẩn bị:","Expected result:":"Kết quả mong đợi:","Common issue:":"Lỗi thường gặp:",
    "File uploads are disabled on this deployment until malware scanning is configured.":"Tải tệp đang tắt trên bản triển khai này cho đến khi cấu hình quét mã độc.","Uploads disabled":"Đã tắt tải tệp",
    "Public read-only preview":"Bản xem trước công khai (chỉ đọc)","Public preview only":"Chỉ là bản xem trước công khai","This public GitHub Pages site is a read-only preview. Accounts, projects, file uploads, and AI actions are unavailable until a backend is deployed.":"Trang GitHub Pages này chỉ để xem. Tài khoản, dự án, tải tệp và AI chưa hoạt động vì chưa triển khai máy chủ.",
    "Validate GeoJSON":"Kiểm tra GeoJSON","passed":"Đạt","failed":"Không đạt","needs_review":"Cần xem xét","validation issues":"vấn đề cấu trúc","Could not validate this GeoJSON layer.":"Không kiểm tra được lớp GeoJSON này.","Issue list truncated after 200 findings.":"Danh sách bị rút gọn sau 200 phát hiện.","Structural checks only; no CRS transformation or analytical accuracy verification.":"Chỉ kiểm tra cấu trúc; không chuyển đổi CRS hoặc xác minh độ chính xác phân tích.",
    "No workflow has been generated yet.":"Chưa tạo quy trình làm việc.",
    "NEW WORKSPACE":"KHÔNG GIAN DỰ ÁN MỚI","OPTIONAL":"KHÔNG BẮT BUỘC","Other":"Khác",
    "Share what you need to do. You can fill in the rest later.":"Mô tả việc bạn cần làm. Có thể bổ sung thông tin sau.",
    "Paste your assignment or describe what you need to accomplish...":"Dán đề bài hoặc mô tả mục tiêu bạn cần hoàn thành...",
    "Sign in to access your saved projects.":"Đăng nhập để truy cập các dự án đã lưu.","Create a secure account to save project data.":"Tạo tài khoản an toàn để lưu dữ liệu dự án.",
    "Password reset links expire after 30 minutes.":"Liên kết đặt lại mật khẩu hết hạn sau 30 phút.","New password":"Mật khẩu mới",
    "At least 10 characters":"Ít nhất 10 ký tự","Your name":"Tên của bạn","Password":"Mật khẩu",
    "This report contains project information provided or generated in MAPSTEPS AI. Confirm outputs against the original assignment and software results.":"Báo cáo gồm thông tin do bạn cung cấp hoặc MAPSTEPS AI tạo. Hãy đối chiếu kết quả với đề bài gốc và phần mềm."
    ,"Help & support":"Trợ giúp","How do I get started?":"Bắt đầu như thế nào?","Create a project, add your assignment and files, then open it to analyze or generate a workflow.":"Tạo dự án, thêm đề bài và tệp, sau đó mở dự án để phân tích hoặc tạo quy trình.",
    "Why are AI actions unavailable?":"Vì sao tính năng AI chưa hoạt động?","The server needs an AI provider URL, API key and model configured. No AI output is simulated.":"Máy chủ cần cấu hình URL, API key và model của nhà cung cấp AI. Hệ thống không giả lập kết quả AI.","Open Settings, choose AI provider, then paste the provider URL, models and API key. Credentials can also be set in backend/.env on the server. No AI output is simulated.":"Mở Cài đặt, chọn nhà cung cấp AI, rồi dán địa chỉ, tên model và khóa API. Cũng có thể đặt trong backend/.env trên máy chủ. Hệ thống không giả lập kết quả AI.",
    "Which files can be searched?":"Có thể tìm kiếm trong tệp nào?","Text extraction supports PDF, DOC, DOCX and TXT. Scanned PDFs need OCR support that is not available yet.":"Có thể trích xuất PDF, DOC, DOCX và TXT. PDF scan cần OCR, hiện chưa được hỗ trợ.",
    "How is project access protected?":"Dữ liệu dự án được bảo vệ thế nào?","Project and document APIs are scoped to the signed-in account. Use sign out on shared devices.":"API dự án và tài liệu chỉ truy cập theo tài khoản đã đăng nhập. Hãy đăng xuất trên thiết bị dùng chung.",
    "Delete account and all project data":"Xóa tài khoản và toàn bộ dữ liệu dự án","Delete your account?":"Xóa tài khoản của bạn?","This permanently removes your account, projects, messages and uploaded files. This cannot be undone.":"Thao tác này xóa vĩnh viễn tài khoản, dự án, tin nhắn và tệp đã tải lên. Không thể hoàn tác.",
    "TYPE DELETE TO CONFIRM":"NHẬP DELETE ĐỂ XÁC NHẬN","Permanently delete account":"Xóa tài khoản vĩnh viễn","Deleting...":"Đang xóa...","Account and stored project data were deleted.":"Tài khoản và dữ liệu dự án đã được xóa.",
    "These preferences are saved in this browser.":"Các tùy chọn được lưu trong trình duyệt này.","AI-generated analysis, workflows and chat use this language.":"Phân tích, quy trình và trò chuyện do AI tạo sẽ dùng ngôn ngữ này.","Light mode":"Sáng","Dark mode":"Tối","click to switch":"nhấn để đổi",
    "You":"Bạn","messages":"tin nhắn","Checklist:":"Danh sách kiểm tra:","Needs attention:":"Cần chú ý:","Image reviewed:":"Ảnh đã kiểm tra:","Step not auto-completed":"Bước chưa được tự động hoàn thành",
    "YOUR GIS WORKSPACE":"KHÔNG GIAN LÀM VIỆC GIS","GIS WORKFLOW STUDIO":"XƯỞNG QUY TRÌNH GIS","Turn spatial data":"Biến dữ liệu không gian","into clear decisions.":"thành quyết định rõ ràng.","Build a practical GIS workflow from your assignment, maps and reference files — one verified step at a time.":"Tạo quy trình GIS từ đề bài, bản đồ và tài liệu tham khảo — từng bước có thể kiểm tra.","Start a GIS project":"Bắt đầu dự án GIS","ILLUSTRATIVE MAP PREVIEW":"BẢN ĐỒ MINH HỌA","RASTER LAYERS":"LỚP RASTER","SATELLITE IMAGE":"ẢNH VỆ TINH","ELEVATION":"ĐỘ CAO","VECTOR FEATURES":"ĐỐI TƯỢNG VECTOR","GIS · REMOTE SENSING · SPATIAL DATA":"GIS · VIỄN THÁM · DỮ LIỆU KHÔNG GIAN",
    "My workspace":"Không gian của tôi","Personal plan":"Gói cá nhân","Your AI workspace":"Không gian AI của bạn",
    "Connect an AI provider to unlock assignment analysis and workflows.":"Kết nối nhà cung cấp AI để mở khoá phân tích đề bài và quy trình.","Explore setup":"Xem cách thiết lập","Could not create the PDF report.":"Không tạo được báo cáo PDF.","Sign in first, then open Settings and add your AI provider credentials.":"Hãy đăng nhập trước, rồi mở Cài đặt để thêm thông tin nhà cung cấp AI.","Manage AI provider":"Quản lý nhà cung cấp AI","AI provider connected for":"Đã kết nối nhà cung cấp AI cho","this account":"tài khoản này","the server":"máy chủ",
    "Account":"Tài khoản","Click to sign out":"Nhấn để đăng xuất","Connect your workspace":"Kết nối không gian làm việc",
    "Workspace":"Không gian","Workspace online":"Đã kết nối","API available":"API sẵn sàng","Service unavailable":"Dịch vụ không khả dụng","File uploads":"Tải tệp","Enabled":"Đã bật","Disabled":"Đã tắt",
    "AI usage this month":"Mức dùng AI tháng này","requests":"yêu cầu","FROM ASSIGNMENT TO COMPLETION":"TỪ ĐỀ BÀI ĐẾN HOÀN THÀNH",
    "AI SETUP REQUIRED":"CẦN THIẾT LẬP AI","AI CHAT READY":"AI SẴN SÀNG","CHECKING SERVICES":"ĐANG KIỂM TRA DỊCH VỤ","PUBLIC PREVIEW":"BẢN XEM TRƯỚC CÔNG KHAI",
    "The assistant uses that project's assignment, extracted documents, workflow and conversation history.":"Trợ lý dùng đề bài, tài liệu đã trích xuất, quy trình và lịch sử trò chuyện của dự án đó.",
    "WORKSPACE PREFERENCES":"TÙY CHỌN KHÔNG GIAN","PROJECT WORKSPACE":"KHÔNG GIAN DỰ ÁN","DANGER ZONE":"VÙNG NGUY HIỂM","PROJECT COPILOT":"TRỢ LÝ DỰ ÁN","MIN. 10 CHARACTERS":"TỐI THIỂU 10 KÝ TỰ","Database":"Cơ sở dữ liệu","Connected":"Đã kết nối","Configured":"Đã cấu hình","Not configured":"Chưa cấu hình","Unavailable":"Không khả dụng","Checking...":"Đang kiểm tra...","Provider credentials are saved on the server in backend/.env and are never sent to this browser.":"Thông tin đăng nhập AI chỉ lưu trên máy chủ trong backend/.env, không bao giờ gửi xuống trình duyệt.","Server AI key":"Khóa AI trên máy chủ","Account AI key":"Khóa AI của tài khoản","Language and appearance are saved in this browser. AI credentials are stored on the server.":"Ngôn ngữ và giao diện lưu trong trình duyệt này. Thông tin AI lưu trên máy chủ.","AI PROVIDER":"NHÀ CUNG CẤP AI","saved for this account":"đã lưu cho tài khoản này","from server .env":"từ .env của máy chủ","not configured":"chưa cấu hình","Base URL":"Địa chỉ API","Text model":"Model văn bản","Vision model":"Model hình ảnh","API key":"Khóa API","Key already saved. Leave blank to keep it.":"Khóa đã lưu. Để trống nếu muốn giữ nguyên.","Paste your API key":"Dán khóa API của bạn","Saving...":"Đang lưu...","Save AI credentials":"Lưu thông tin AI","Remove saved key":"Xóa khóa đã lưu","The key is encrypted on the server and is never stored in this browser.":"Khóa được mã hóa trên máy chủ và không bao giờ lưu trong trình duyệt này.","Enter a model name first.":"Hãy nhập tên model trước.","AI credentials saved. Press Test AI connection to verify them.":"Đã lưu thông tin AI. Bấm Kiểm tra kết nối AI để xác nhận.","Could not save AI credentials.":"Không lưu được thông tin AI.","Could not remove the saved key.":"Không xóa được khóa đã lưu.",
    "Working...":"Đang xử lý...","Connecting...":"Đang kết nối...",
    "I already have an account":"Tôi đã có tài khoản",
    "Search projects":"Tìm dự án","Notifications":"Thông báo","Toggle theme":"Đổi giao diện","Updated":"Cập nhật","GIS WORKFLOW LEARNING":"HỌC QUY TRÌNH GIS",
    "Test AI connection":"Kiểm tra kết nối AI","Testing...":"Đang kiểm tra...","Provider replied":"Nhà cung cấp trả lời",
    "Could not open project.":"Không mở được dự án.","Assignment analysis saved to this project.":"Đã lưu phân tích đề bài vào dự án này.","Analysis failed.":"Phân tích thất bại.","Workflow generated and saved.":"Đã tạo và lưu quy trình.","Workflow generation failed.":"Tạo quy trình thất bại.","Image OCR completed and saved.":"Đã trích xuất chữ từ ảnh và lưu.","OCR failed.":"OCR thất bại.","Screenshot check:":"Kết quả kiểm tra ảnh:","Review the result; the step was not auto-completed.":"Hãy xem kết quả; bước này chưa được tự động hoàn thành.","Verification failed.":"Kiểm tra thất bại.","Chat request failed.":"Gửi tin nhắn thất bại.","Signed in. Projects are now loading from your account.":"Đã đăng nhập. Đang tải dự án từ tài khoản của bạn.","Sign in failed.":"Đăng nhập thất bại.","Signed out. This account's active sessions were revoked.":"Đã đăng xuất. Các phiên đăng nhập đang hoạt động của tài khoản đã bị thu hồi.","Signed out on this device. Server session revocation could not be confirmed while offline.":"Đã đăng xuất trên thiết bị này. Không thể xác nhận thu hồi phiên trên máy chủ khi ngoại tuyến.","Account deletion failed.":"Xóa tài khoản thất bại.","Password reset failed.":"Đặt lại mật khẩu thất bại.","Email delivery is not configured on this server yet. Password reset links cannot be sent.":"Máy chủ chưa cấu hình gửi email nên chưa thể gửi liên kết đặt lại mật khẩu.","Add an assignment title, description, or a file to create a project.":"Hãy nhập tên đề bài, mô tả hoặc thêm tệp để tạo dự án.","Sign in or create an account to save a project.":"Hãy đăng nhập hoặc tạo tài khoản để lưu dự án.","Project and files saved. Text extraction runs for supported formats; scanned-PDF OCR needs additional setup.":"Đã lưu dự án và tệp. Hệ thống trích xuất văn bản với định dạng hỗ trợ; PDF scan cần cấu hình OCR bổ sung.","File upload failed and the empty project could not be removed automatically. Please review your project list.":"Tải tệp thất bại và không thể tự xóa dự án trống. Hãy kiểm tra lại danh sách dự án.","Could not save project.":"Không lưu được dự án.","Delete project {name} and its files? This cannot be undone.":"Xóa dự án {name} và các tệp của nó? Không thể hoàn tác.","Project deleted.":"Đã xóa dự án.","Delete failed.":"Xóa thất bại.","Loading project...":"Đang tải dự án...","Loading Project Passport...":"Đang tải Hộ chiếu dự án...","Loading map...":"Đang tải bản đồ...","Requirements:":"Yêu cầu:","Missing information:":"Thông tin còn thiếu:","Files are uploaded privately. Text extraction supports PDF, DOC/DOCX and TXT; OCR for images is user-triggered and provider-dependent.":"Tệp được tải lên riêng tư. Hệ thống trích xuất văn bản từ PDF, DOC/DOCX và TXT; OCR ảnh do người dùng chủ động và phụ thuộc nhà cung cấp AI.","Sign in is required to save projects and upload files.":"Cần đăng nhập để lưu dự án và tải tệp lên.","Data & office":"Dữ liệu & văn phòng","Delete project":"Xóa dự án","No analysis yet.":"Chưa có phân tích.","AI analysis":"Phân tích bằng AI",
    "AI responses use the interface language selected above.":"AI sẽ trả lời bằng ngôn ngữ giao diện đã chọn ở trên.",    "This analysis is in another language.":"Phân tích này đang ở ngôn ngữ khác.","Regenerate the analysis to match the current interface language.":"Tạo lại phân tích để khớp ngôn ngữ giao diện hiện tại.","Regenerate analysis":"Tạo lại phân tích","This workflow is in another language.":"Quy trình này đang ở ngôn ngữ khác.","Regenerate the workflow to match the current interface language.":"Tạo lại quy trình để khớp ngôn ngữ giao diện hiện tại.","Regenerate the workflow":"Tạo lại quy trình","Regenerate the analysis first, then create the workflow again.":"Hãy tạo lại phân tích trước, sau đó tạo lại quy trình.",
"Generating workflow...":"Đang tạo quy trình...","Download links:":"Link tải dữ liệu:","NEW":"MỚI","Assignment analysis":"Phân tích đề bài","RFC 7946 structural subset":"Cấu trúc GeoJSON theo RFC 7946","Add files":"Thêm tệp","Files uploaded and processed.":"Đã tải tệp lên và xử lý.","Could not upload files.":"Không tải được tệp lên.","Files are uploaded privately. Text extraction supports PDF, DOC/DOCX, XLSX and TXT; OCR for images is user-triggered and provider-dependent.":"Tệp được tải lên riêng tư. Hệ thống trích xuất văn bản từ PDF, DOC/DOCX, XLSX và TXT; OCR ảnh do người dùng chủ động và phụ thuộc nhà cung cấp AI."
  },
  "zh-TW":{
    "Overview":"總覽","New project":"新增專案","My projects":"我的專案","History":"歷史紀錄",
    "AI assistant":"AI 助理","Lecture listener":"講座聆聽","Reverse engineering":"影像逆向分析","Canva PPT":"Canva 簡報","Software library":"軟體資料庫","Knowledge base":"知識庫",
    "Learning assets":"學習資源","No learning assets linked yet. Link a lecture or image analysis to this project from its studio.":"尚未連結學習資源。請在對應工作室中將講座或影像分析連結到此專案。",
    "Hello, {name}":"您好，{name}","MAP CANVAS":"地圖畫布","Project map":"專案地圖","features":"個要素","Add GeoJSON layer":"新增 GeoJSON 圖層","Map layer added.":"已新增地圖圖層。","The file is not valid GeoJSON.":"檔案不是有效的 GeoJSON。","Could not add the map layer.":"無法新增地圖圖層。","Could not remove the map layer.":"無法移除地圖圖層。","Simplified Chinese":"簡體中文","ILLUSTRATIVE · NOT PROJECT DATA":"示意圖 · 非專案資料","LAYERS ON":"圖層已開啟","Desktop GIS, geoprocessing, raster analysis and map layouts.":"桌面 GIS、地理處理、網格分析與地圖排版。","Open-source GIS user manual, processing tools and project workflows.":"開源 GIS 使用手冊、處理工具與專案流程。","Web maps, hosted layers, analysis and organization workflows.":"網路地圖、託管圖層、分析與組織流程。","Earth Engine guides, data catalog and JavaScript/Python APIs.":"Earth Engine 指南、資料目錄與 JavaScript/Python API。","Official Autodesk product help, commands, layers and plotting.":"Autodesk 官方產品說明，涵蓋指令、圖層與出圖。","Autodesk Revit help for modeling, views, families and schedules.":"Revit 說明，涵蓋建模、視圖、族群與明細表。","Civil engineering design, surfaces, corridors and documentation.":"土木工程設計、曲面、路廊與文件。","Official SketchUp learning materials, modeling and LayOut help.":"SketchUp 官方學習資料、建模與 LayOut 說明。","Microsoft support for formulas, tables, charts and data analysis.":"Microsoft 公式、表格、圖表與資料分析說明。","Official Python tutorial and language reference.":"Python 官方教學與語言參考。","Spatial analysis, from brief to map":"從作業到地圖的空間分析","Continue your GIS projects.":"繼續您的 GIS 專案。","Sign in to save projects and use the AI assistant.":"登入以儲存專案並使用 AI 助理。",
    "Your projects":"你的專案","All projects":"所有專案","Pick up where you left off.":"繼續尚未完成的工作。",
    "Recent activity":"最近活動","Your workspace at a glance":"快速查看工作區近況",
    "View history":"查看歷史","No projects yet":"尚無專案","Sign in to load your projects":"登入以載入專案","Create project":"建立專案",
    "Start with your assignment":"從作業開始","PROJECT NAME":"專案名稱","ASSIGNMENT BRIEF":"作業說明",
    "SOFTWARE":"軟體","REFERENCE FILES":"參考檔案","Choose files":"選擇檔案",
    "Cancel":"取消","Sign in":"登入","Create account":"建立帳戶","Welcome back":"歡迎回來",
    "Settings":"設定","AI RESPONSE LANGUAGE":"AI 回覆語言","INTERFACE LANGUAGE":"介面語言",
    "APPEARANCE":"外觀","SERVICE STATUS":"服務狀態","Done":"完成","Sign out":"登出",
    "Vietnamese":"越南語","Traditional Chinese":"繁體中文","English":"英文",
    "View all projects":"查看所有專案",
    "Project updated":"專案已更新","YOUR MAPSTEPS ACCOUNT":"MAPSTEPS 帳戶",
    "Reset your password":"重設密碼","Choose a new password":"設定新密碼",
    "Create your account":"建立帳戶","EMAIL":"電子郵件",
    "NAME":"姓名","PASSWORD":"密碼","Forgot password?":"忘記密碼？",
    "Back to sign in":"返回登入","Send reset link":"寄送重設連結","Update password":"更新密碼",
    "New workspace":"新增專案工作區","Assignment files":"作業檔案",
    "Workflow":"工作流程","Project assistant":"專案助理","Analyze assignment":"分析作業",
    "Generate workflow":"產生工作流程","Export PDF":"匯出 PDF","Verify screenshot":"驗證截圖",
    "Ask about this assignment...":"詢問此作業...",
    "AI chat":"AI 對話","Vision":"影像辨識",
    "TRUSTED REFERENCES":"可信參考資料","SOFTWARE DIRECTORY":"軟體目錄",
    "Open official manuals and version-specific technical references. Project AI currently retrieves from documents uploaded to that project; these links are not yet indexed into AI answers.":"瀏覽官方手冊與版本技術資料。目前專案 AI 僅搜尋該專案上傳的文件；這些連結尚未納入索引。",
    "Find official product documentation for supported GIS, CAD/BIM and data tools.":"尋找 GIS、CAD/BIM 與資料工具的官方文件。",
    "Open official documentation":"開啟官方文件","No matching resources":"找不到符合的資料",
    "Try a different software name.":"請嘗試其他軟體名稱。","PROJECT ACTIVITY":"專案活動",
    "Recent project updates and project-scoped conversation messages.":"最近的專案更新與專案對話訊息。",
    "No project history yet":"尚無專案歷史","Activity appears here after you create projects and use the project assistant.":"建立專案並使用專案助理後，活動會顯示於此。",
    "No notifications yet. Background job alerts are not enabled.":"目前沒有通知。背景工作提醒尚未啟用。",
    "Choose a project to continue":"選擇專案以繼續","Open project assistant":"開啟專案助理",
    "No saved projects to assist with":"目前沒有可供協助的專案","Create a project and add its assignment first.":"請先建立專案並新增作業內容。",
    "Your activity at a glance":"工作區活動概覽","Open project workspace":"開啟專案工作區",
    "New to technical workflows?":"剛開始接觸技術流程嗎？","Explore the software library and build confidence one tool at a time.":"探索軟體資料庫，逐步熟悉各項工具。","Explore library":"探索資料庫",
    "Your activity will show up here":"活動將顯示於此","Project updates and assistant messages will appear here.":"專案更新與助理訊息將顯示於此。",
    "Progress":"進度","steps":"個步驟","characters extracted":"個字元已擷取","Text extraction pending":"等待文字擷取中",
    "No files attached to this project.":"此專案尚未附加檔案。","Run OCR":"執行 OCR","Objective:":"目標：","Prepare:":"準備：","Expected result:":"預期結果：","Common issue:":"常見問題：",
    "File uploads are disabled on this deployment until malware scanning is configured.":"此部署尚未設定惡意程式掃描，因此已停用檔案上傳。","Uploads disabled":"已停用上傳",
    "Public read-only preview":"公開唯讀預覽","Public preview only":"僅供公開預覽","This public GitHub Pages site is a read-only preview. Accounts, projects, file uploads, and AI actions are unavailable until a backend is deployed.":"此 GitHub Pages 網站僅供瀏覽。後端尚未部署，因此帳戶、專案、檔案上傳與 AI 功能尚不可用。",
    "Validate GeoJSON":"檢查 GeoJSON","passed":"通過","failed":"未通過","needs_review":"需要檢查","validation issues":"個結構問題","Could not validate this GeoJSON layer.":"無法檢查此 GeoJSON 圖層。","Issue list truncated after 200 findings.":"問題清單已截斷，最多顯示 200 項。","Structural checks only; no CRS transformation or analytical accuracy verification.":"僅檢查結構；不進行 CRS 轉換或分析精度驗證。",
     "No workflow has been generated yet.":"尚未產生工作流程。",
    "NEW WORKSPACE":"新增工作區","OPTIONAL":"選填","Other":"其他",
    "Share what you need to do. You can fill in the rest later.":"描述你需要完成的事項，其他資料之後再補充。",
    "Paste your assignment or describe what you need to accomplish...":"貼上作業內容或描述你要完成的目標...",
    "Sign in to access your saved projects.":"登入以存取已儲存的專案。","Create a secure account to save project data.":"建立安全帳戶以儲存專案資料。",
    "Password reset links expire after 30 minutes.":"密碼重設連結將於 30 分鐘後失效。","New password":"新密碼",
    "At least 10 characters":"至少 10 個字元","Your name":"你的姓名","Password":"密碼",
    "This report contains project information provided or generated in MAPSTEPS AI. Confirm outputs against the original assignment and software results.":"此報告包含你提供或 MAPSTEPS AI 產生的內容。請依原始作業與軟體結果核對。"
    ,"Help & support":"說明與支援","How do I get started?":"如何開始使用？","Create a project, add your assignment and files, then open it to analyze or generate a workflow.":"建立專案、加入作業與檔案，再開啟專案進行分析或產生工作流程。",
    "Why are AI actions unavailable?":"為什麼 AI 功能無法使用？","The server needs an AI provider URL, API key and model configured. No AI output is simulated.":"伺服器需設定 AI 服務網址、API 金鑰與模型。本系統不會模擬 AI 結果。","Open Settings, choose AI provider, then paste the provider URL, models and API key. Credentials can also be set in backend/.env on the server. No AI output is simulated.":"開啟設定，選擇 AI 供應商，貼上服務網址、模型與 API 金鑰。也可在伺服器的 backend/.env 設定。本系統不會模擬 AI 結果。",
    "Which files can be searched?":"哪些檔案可以搜尋？","Text extraction supports PDF, DOC, DOCX and TXT. Scanned PDFs need OCR support that is not available yet.":"支援擷取 PDF、DOC、DOCX 與 TXT 文字。掃描 PDF 需要尚未提供的 OCR 支援。",
    "How is project access protected?":"如何保護專案存取權？","Project and document APIs are scoped to the signed-in account. Use sign out on shared devices.":"專案與文件 API 僅限登入帳戶存取。請在共用裝置上登出。",
    "Delete account and all project data":"刪除帳戶與所有專案資料","Delete your account?":"確定要刪除帳戶嗎？","This permanently removes your account, projects, messages and uploaded files. This cannot be undone.":"此操作會永久刪除帳戶、專案、訊息與上傳檔案，且無法復原。",
    "TYPE DELETE TO CONFIRM":"輸入 DELETE 以確認","Permanently delete account":"永久刪除帳戶","Deleting...":"正在刪除...","Account and stored project data were deleted.":"帳戶與儲存的專案資料已刪除。",
    "These preferences are saved in this browser.":"這些偏好設定會儲存在此瀏覽器。","AI-generated analysis, workflows and chat use this language.":"AI 產生的分析、流程與對話將使用此語言。","Light mode":"淺色模式","Dark mode":"深色模式","click to switch":"點擊切換",
    "You":"你","messages":"則訊息","Checklist:":"檢查清單：","Needs attention:":"需要注意：","Image reviewed:":"已檢查圖片：","Step not auto-completed":"步驟不會自動完成",
    "YOUR GIS WORKSPACE":"你的 GIS 工作區","GIS WORKFLOW STUDIO":"GIS 工作流程工作室","Turn spatial data":"將空間資料","into clear decisions.":"轉化為明確決策。","Build a practical GIS workflow from your assignment, maps and reference files — one verified step at a time.":"根據作業、地圖與參考檔案建立實用的 GIS 流程，逐步檢核每個步驟。","Start a GIS project":"開始 GIS 專案","ILLUSTRATIVE MAP PREVIEW":"示意地圖預覽","RASTER LAYERS":"網格圖層","SATELLITE IMAGE":"衛星影像","ELEVATION":"高程","VECTOR FEATURES":"向量圖徵","GIS · REMOTE SENSING · SPATIAL DATA":"GIS · 遙測 · 空間資料",
    "My workspace":"我的工作區","Personal plan":"個人方案","Your AI workspace":"你的 AI 工作區",
    "Connect an AI provider to unlock assignment analysis and workflows.":"連接 AI 服務以啟用作業分析與工作流程。","Explore setup":"查看設定方式","Could not create the PDF report.":"無法建立 PDF 報告。","Sign in first, then open Settings and add your AI provider credentials.":"請先登入，然後開啟設定並新增 AI 供應商資訊。","Manage AI provider":"管理 AI 供應商","AI provider connected for":"已連接 AI 供應商：","this account":"此帳號","the server":"伺服器",
    "Account":"帳戶","Click to sign out":"點擊登出","Connect your workspace":"連接你的工作區",
     "Workspace":"工作區","Workspace online":"已連線","API available":"API 可用","Service unavailable":"服務無法使用","File uploads":"檔案上傳","Enabled":"已啟用","Disabled":"已停用",
    "AI usage this month":"本月 AI 用量","requests":"次請求","FROM ASSIGNMENT TO COMPLETION":"從作業到完成",
     "AI SETUP REQUIRED":"需要設定 AI","AI CHAT READY":"AI 已就緒","CHECKING SERVICES":"正在檢查服務","PUBLIC PREVIEW":"公開預覽",
    "The assistant uses that project's assignment, extracted documents, workflow and conversation history.":"助理會使用該專案的作業、已擷取文件、工作流程與對話紀錄。",
    "WORKSPACE PREFERENCES":"工作區偏好設定","PROJECT WORKSPACE":"專案工作區","DANGER ZONE":"危險區域","PROJECT COPILOT":"專案助理","MIN. 10 CHARACTERS":"至少 10 個字元","Database":"資料庫","Connected":"已連線","Configured":"已設定","Not configured":"未設定","Unavailable":"無法使用","Checking...":"檢查中...","Provider credentials are saved on the server in backend/.env and are never sent to this browser.":"AI 憑證只儲存在伺服器的 backend/.env，不會傳送到瀏覽器。","Server AI key":"伺服器 AI 金鑰","Account AI key":"帳號 AI 金鑰","Language and appearance are saved in this browser. AI credentials are stored on the server.":"語言與外觀儲存在瀏覽器，AI 憑證儲存在伺服器。","AI PROVIDER":"AI 供應商","saved for this account":"已儲存在此帳號","from server .env":"來自伺服器 .env","not configured":"尚未設定","Base URL":"API 位址","Text model":"文字模型","Vision model":"視覺模型","API key":"API 金鑰","Key already saved. Leave blank to keep it.":"金鑰已儲存，留空即保留原金鑰。","Paste your API key":"貼上 API 金鑰","Saving...":"儲存中...","Save AI credentials":"儲存 AI 設定","Remove saved key":"移除已儲存的金鑰","The key is encrypted on the server and is never stored in this browser.":"金鑰在伺服器上加密保存，不會存到瀏覽器。","Enter a model name first.":"請先輸入模型名稱。","AI credentials saved. Press Test AI connection to verify them.":"AI 設定已儲存，請按「檢查 AI 連線」確認。","Could not save AI credentials.":"無法儲存 AI 設定。","Could not remove the saved key.":"無法移除已儲存的金鑰。",
    "Working...":"處理中...","Connecting...":"連線中...",
    "I already have an account":"我已有帳戶",
    "Search projects":"搜尋專案","Notifications":"通知","Toggle theme":"切換主題","Updated":"更新","GIS WORKFLOW LEARNING":"GIS 工作流程學習",
    "Test AI connection":"檢查 AI 連線","Testing...":"檢查中...","Provider replied":"服務回應",
    "Could not open project.":"無法開啟專案。","Assignment analysis saved to this project.":"已將作業分析儲存到此專案。","Analysis failed.":"分析失敗。","Workflow generated and saved.":"已產生並儲存工作流程。","Workflow generation failed.":"產生工作流程失敗。","Image OCR completed and saved.":"已完成影像文字辨識並儲存。","OCR failed.":"OCR 失敗。","Screenshot check:":"截圖檢查：","Review the result; the step was not auto-completed.":"請檢視結果；此步驟不會自動標記完成。","Verification failed.":"驗證失敗。","Chat request failed.":"聊天請求失敗。","Signed in. Projects are now loading from your account.":"已登入。正在從你的帳戶載入專案。","Sign in failed.":"登入失敗。","Signed out. This account's active sessions were revoked.":"已登出。此帳戶的使用中工作階段已撤銷。","Signed out on this device. Server session revocation could not be confirmed while offline.":"已在此裝置登出。離線時無法確認伺服器是否已撤銷工作階段。","Account deletion failed.":"刪除帳戶失敗。","Password reset failed.":"重設密碼失敗。","Email delivery is not configured on this server yet. Password reset links cannot be sent.":"伺服器尚未設定郵件寄送，暫時無法寄出密碼重設連結。","Add an assignment title, description, or a file to create a project.":"請輸入作業標題、描述或新增檔案以建立專案。","Sign in or create an account to save a project.":"請登入或建立帳戶以儲存專案。","Project and files saved. Text extraction runs for supported formats; scanned-PDF OCR needs additional setup.":"已儲存專案與檔案。支援的格式會自動擷取文字；掃描 PDF 需另外設定 OCR。","File upload failed and the empty project could not be removed automatically. Please review your project list.":"檔案上傳失敗，且無法自動移除空白專案。請檢查你的專案清單。","Could not save project.":"無法儲存專案。","Delete project {name} and its files? This cannot be undone.":"要刪除專案 {name} 及其檔案嗎？此操作無法復原。","Project deleted.":"已刪除專案。","Delete failed.":"刪除失敗。","Loading project...":"正在載入專案...","Loading Project Passport...":"正在載入專案護照...","Loading map...":"正在載入地圖...","Requirements:":"需求：","Missing information:":"缺少資訊：","Files are uploaded privately. Text extraction supports PDF, DOC/DOCX and TXT; OCR for images is user-triggered and provider-dependent.":"檔案會私下上傳。系統支援擷取 PDF、DOC/DOCX 與 TXT 文字；影像 OCR 由使用者主動觸發，且取決於 AI 供應商。","Sign in is required to save projects and upload files.":"需要登入才能儲存專案與上傳檔案。","Data & office":"資料與辦公","Delete project":"刪除專案","No analysis yet.":"尚無分析。","AI analysis":"AI 分析",
    "AI responses use the interface language selected above.":"AI 會使用上方選取的介面語言回覆。",    "This analysis is in another language.":"此分析使用其他語言。","Regenerate the analysis to match the current interface language.":"請重新產生分析，以符合目前的介面語言。","Regenerate analysis":"重新產生分析","This workflow is in another language.":"此工作流程使用其他語言。","Regenerate the workflow to match the current interface language.":"請重新產生工作流程，以符合目前的介面語言。","Regenerate the workflow":"重新產生工作流程","Regenerate the analysis first, then create the workflow again.":"請先重新產生分析，再重新建立工作流程。",
"Generating workflow...":"正在產生工作流程...","Download links:":"下載連結：","NEW":"新","Assignment analysis":"作業分析","RFC 7946 structural subset":"依 RFC 7946 的 GeoJSON 結構","Add files":"新增檔案","Files uploaded and processed.":"已上傳並處理檔案。","Could not upload files.":"無法上傳檔案。","Files are uploaded privately. Text extraction supports PDF, DOC/DOCX, XLSX and TXT; OCR for images is user-triggered and provider-dependent.":"檔案會私下上傳。系統支援擷取 PDF、DOC/DOCX、XLSX 與 TXT 文字；影像 OCR 由使用者主動觸發，且取決於 AI 供應商。"
  }
};
function localized(language:UiLanguage,text:string){return uiCopy[language][text]||text;}
const softwareResources=[
  {name:"ArcGIS Pro",group:"GIS",description:"Desktop GIS, geoprocessing, raster analysis and map layouts.",url:"https://pro.arcgis.com/en/pro-app/latest/help/main/welcome-to-the-arcgis-pro-app-help.htm"},
  {name:"QGIS",group:"GIS",description:"Open-source GIS user manual, processing tools and project workflows.",url:"https://docs.qgis.org/latest/en/docs/user_manual/"},
  {name:"ArcGIS Online",group:"GIS",description:"Web maps, hosted layers, analysis and organization workflows.",url:"https://doc.arcgis.com/en/arcgis-online/"},
  {name:"Google Earth Engine",group:"GIS",description:"Earth Engine guides, data catalog and JavaScript/Python APIs.",url:"https://developers.google.com/earth-engine/guides"},
  {name:"AutoCAD",group:"CAD / BIM",description:"Official Autodesk product help, commands, layers and plotting.",url:"https://help.autodesk.com/view/ACD/2025/ENU/"},
  {name:"Revit",group:"CAD / BIM",description:"Autodesk Revit help for modeling, views, families and schedules.",url:"https://help.autodesk.com/view/RVT/2025/ENU/"},
  {name:"Civil 3D",group:"CAD / BIM",description:"Civil engineering design, surfaces, corridors and documentation.",url:"https://help.autodesk.com/view/CIV3D/2025/ENU/"},
  {name:"SketchUp",group:"CAD / BIM",description:"Official SketchUp learning materials, modeling and LayOut help.",url:"https://help.sketchup.com/en"},
  {name:"Microsoft Excel",group:"Data & office",description:"Microsoft support for formulas, tables, charts and data analysis.",url:"https://support.microsoft.com/excel"},
  {name:"Python",group:"Data & office",description:"Official Python tutorial and language reference.",url:"https://docs.python.org/3/tutorial/"},
];

function ResourcesPage({knowledge=false,language="en"}:{knowledge?:boolean;language?:UiLanguage}) {
  const [search,setSearch]=useState("");
  const matches=softwareResources.filter(item=>`${item.name} ${item.group} ${item.description}`.toLowerCase().includes(search.toLowerCase()));
  return <section className="library-page">
    <div className="eyebrow"><span className="eyebrow-line"/> {localized(language,knowledge?"TRUSTED REFERENCES":"SOFTWARE DIRECTORY")}</div>
    <h1>{localized(language,knowledge?"Knowledge base":"Software library")}</h1>
    <p className="subtitle">{localized(language,knowledge?"Open official manuals and version-specific technical references. Project AI currently retrieves from documents uploaded to that project; these links are not yet indexed into AI answers.":"Find official product documentation for supported GIS, CAD/BIM and data tools.")}</p>
    <div className="library-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={language==="vi"?"Tìm phần mềm và tài liệu":language==="zh-TW"?"搜尋軟體與文件":"Search software documentation"}/></div>
    {["GIS","CAD / BIM","Data & office"].map(group=>{
      const items=matches.filter(item=>item.group===group);
       return items.length>0&&<div className="library-group" key={group}><h2>{localized(language,group)}</h2><div className="library-grid">{items.map(item=><article className="library-card" key={item.name}><div className="project-icon lime"><BookOpen size={17}/></div><div className="library-group-tag">{item.group}</div><h3>{item.name}</h3><p>{localized(language,item.description)}</p><a href={item.url} target="_blank" rel="noreferrer">{localized(language,"Open official documentation")} <ArrowRight size={13}/></a></article>)}</div></div>;
    })}
     {matches.length===0&&<div className="empty-projects"><div><b>{localized(language,"No matching resources")}</b><p>{localized(language,"Try a different software name.")}</p></div></div>}
     <div className="library-disclaimer"><CircleHelp size={14}/>{language==="vi"?"Liên kết mở trên trang chính thức của nhà phát hành. Danh mục này chưa được AI lập chỉ mục.":language==="zh-TW"?"連結會在官方網站開啟。本目錄尚未納入 AI 索引。":"External resources open on their official publisher site. This directory is not an indexed or AI-retrieved knowledge base."}</div>
  </section>;
}
function KnowledgeBasePage({language,signedIn,onSignIn,uploadsEnabled}:{language:UiLanguage;signedIn:boolean;onSignIn:()=>void;uploadsEnabled:boolean}) {
  const [documents,setDocuments]=useState<any[]>([]);
  const [query,setQuery]=useState("");
  const [searched,setSearched]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const fileRef=useRef<HTMLInputElement>(null);
  const copy=(en:string,vi:string,zh:string)=>language==="vi"?vi:language==="zh-TW"?zh:en;
  async function load(search=""){
    setBusy(true);setMessage("");
    try{
      const result=await api<{documents:any[]}>("/knowledge-base"+(search?`?q=${encodeURIComponent(search)}`:""));
      setDocuments(result.documents);setSearched(Boolean(search));
    }catch(error){setMessage(error instanceof Error?error.message:copy("Could not load knowledge base.","Không thể tải cơ sở kiến thức.","無法載入知識庫。"));}
    finally{setBusy(false);}
  }
  useEffect(()=>{if(signedIn)void load();else setDocuments([]);},[signedIn]);
  async function uploadFiles(files:FileList|null){
    if(!files?.length)return;
    const form=new FormData();Array.from(files).forEach(file=>form.append("files",file));
    setBusy(true);setMessage("");
    try{
      const result=await api<{message:string}>("/knowledge-base/documents",{method:"POST",body:form});
      setMessage(copy("Files uploaded and indexed.","Đã tải tệp lên và lập chỉ mục.","已上傳檔案並建立索引。"));setQuery("");await load();
    }catch(error){setMessage(error instanceof Error?error.message:copy("Upload failed.","Tải tệp lên thất bại.","上傳失敗。"));}
    finally{setBusy(false);if(fileRef.current)fileRef.current.value="";}
  }
  async function removeDocument(id:string){
    setBusy(true);
    try{await api(`/knowledge-base/documents/${id}`,{method:"DELETE"});await load(query);}
    catch(error){setMessage(error instanceof Error?error.message:copy("Could not delete document.","Không thể xóa tài liệu.","無法刪除文件。"));}
    finally{setBusy(false);}
  }
  return <section className="library-page">
    <div className="eyebrow"><span className="eyebrow-line"/> {copy("PRIVATE LIBRARY","THƯ VIỆN RIÊNG TƯ","私人資料庫")}</div>
    <h1>{localized(language,"Knowledge base")}</h1>
    <p className="subtitle">{copy("Upload reference documents for private full-text search. Your project assistant can retrieve relevant passages from these files.","Tải tài liệu tham khảo để tìm kiếm toàn văn riêng tư. Trợ lý dự án có thể truy xuất đoạn liên quan từ các tệp này.","上傳參考文件以進行私人全文搜尋。專案助理可從這些檔案擷取相關內容。")}</p>
     {signedIn?<><div className="knowledge-toolbar"><form className="library-search" onSubmit={e=>{e.preventDefault();void load(query.trim());}}><Search size={16}/><input aria-label={copy("Search your files","Tìm trong tài liệu","搜尋你的文件")} value={query} onChange={e=>setQuery(e.target.value)} placeholder={copy("Search indexed documents","Tìm tài liệu đã lập chỉ mục","搜尋已建立索引的文件")}/><button type="submit" disabled={busy}>{copy("Search","Tìm","搜尋")}</button></form><button className="primary-button" disabled={busy||!uploadsEnabled} onClick={()=>fileRef.current?.click()}><Upload size={15}/>{uploadsEnabled?copy("Upload files","Tải tài liệu","上傳文件"):localized(language,"Uploads disabled")}</button><input ref={fileRef} type="file" hidden disabled={!uploadsEnabled} multiple accept=".pdf,.doc,.docx,.txt" onChange={e=>void uploadFiles(e.target.files)}/></div>
       {!uploadsEnabled&&<div className="library-disclaimer" role="note"><CircleHelp size={14}/>{localized(language,"File uploads are disabled on this deployment until malware scanning is configured.")}</div>}
      {message&&<div className="library-disclaimer" role="status"><CircleHelp size={14}/>{message}</div>}
      {busy&&!documents.length?<p className="subtitle">{copy("Loading...","Đang tải...","載入中...")}</p>:documents.length?<div className="knowledge-results">{documents.map((doc:any,i)=><article className="knowledge-row" key={`${doc.id}-${doc.chunk_index??"file"}-${i}`}><div className="project-icon lime"><FileText size={16}/></div><div className="knowledge-copy"><b>{doc.original_name}</b><small>{doc.chunk_index!==undefined?copy(`Match in section ${doc.chunk_index+1}`,`Khớp tại đoạn ${doc.chunk_index+1}`,`符合第 ${doc.chunk_index+1} 段`):`${doc.processing_status==="completed"?copy("Indexed","Đã lập chỉ mục","已建立索引"):copy("Text not available for indexing","Chưa trích xuất được văn bản","尚未擷取文字")} · ${doc.indexed_chunks??0} ${copy("chunks","đoạn","個片段")}`}</small>{doc.content&&<p>{doc.content}</p>}</div>{doc.chunk_index===undefined&&<button className="danger-link" disabled={busy} onClick={()=>void removeDocument(doc.id)}>{copy("Remove","Xóa","移除")}</button>}</article>)}</div>:<div className="empty-projects"><div><b>{searched?copy("No matching passages","Không tìm thấy đoạn phù hợp","找不到符合的段落"):copy("No private reference files yet","Chưa có tài liệu tham khảo riêng","尚無私人參考文件")}</b><p>{copy("Upload PDF, DOC, DOCX or TXT files. Extractable text is indexed; scanned PDFs require OCR and will not be searchable yet.","Tải lên tệp PDF, DOC, DOCX hoặc TXT. Văn bản trích xuất được sẽ lập chỉ mục; PDF scan cần OCR nên hiện chưa tìm kiếm được.","可上傳 PDF、DOC、DOCX 或 TXT。可擷取的文字會建立索引；掃描 PDF 需要 OCR，目前無法搜尋。")}</p></div></div>}
      <div className="library-disclaimer"><CircleHelp size={14}/>{copy("Files are private to your account. Matching passages may be included as context when you chat with a project assistant.","Tài liệu chỉ thuộc tài khoản của bạn. Các đoạn khớp có thể được dùng làm ngữ cảnh khi trò chuyện với trợ lý dự án.","文件僅供你的帳戶存取。與專案助理對話時，符合的段落可能會作為上下文。")}</div>
    </>:<div className="empty-projects"><div><b>{copy("Sign in to manage your private knowledge base","Đăng nhập để quản lý cơ sở kiến thức riêng","登入以管理私人知識庫")}</b><p>{copy("Your files and search results are scoped to your account.","Tài liệu và kết quả tìm kiếm chỉ thuộc tài khoản của bạn.","你的文件與搜尋結果僅限帳戶使用。")}</p></div><button onClick={onSignIn}>{localized(language,"Sign in")} <ArrowRight size={13}/></button></div>}
  </section>;
}
function HistoryPage({events,onOpen,language="en"}:{events:Array<{project_id:string;title:string;kind:string;detail:string;occurred_at:string}>;onOpen:(id:string)=>void;language?:UiLanguage}) {
  return <section className="library-page"><div className="eyebrow"><span className="eyebrow-line"/> {localized(language,"PROJECT ACTIVITY")}</div><h1>{localized(language,"History")}</h1><p className="subtitle">{localized(language,"Recent project updates and project-scoped conversation messages.")}</p>{events.length?<div className="history-list">{events.map((event,i)=><button className="history-row" key={`${event.project_id}-${event.kind}-${event.occurred_at}-${i}`} onClick={()=>onOpen(event.project_id)}><span className="history-dot">{event.kind==="project"?<FolderKanban size={14}/>:<Sparkles size={14}/>}</span><span className="history-copy"><b>{event.title}</b><small>{event.kind==="project"?localized(language,"Project updated"):`${event.kind==="user"?(language==="vi"?"Bạn":language==="zh-TW"?"你":"You"):"MAPSTEPS AI"} | ${event.detail}`}</small></span><time>{new Date(event.occurred_at).toLocaleString()}</time><ArrowRight size={14}/></button>)}</div>:<div className="empty-projects"><div><b>{localized(language,"No project history yet")}</b><p>{localized(language,"Activity appears here after you create projects and use the project assistant.")}</p></div></div>}</section>;
}
function HelpModal({language,onClose,onOpenGuide}:{language:UiLanguage;onClose:()=>void;onOpenGuide:()=>void}) {
  const items=[
    ["How do I get started?","Create a project, add your assignment and files, then open it to analyze or generate a workflow."],
    ["Why are AI actions unavailable?","Open Settings, choose AI provider, then paste the provider URL, models and API key. Credentials can also be set in backend/.env on the server. No AI output is simulated."],
    ["Which files can be searched?","Text extraction supports PDF, DOC, DOCX and TXT. Scanned PDFs need OCR support that is not available yet."],
    ["How is project access protected?","Project and document APIs are scoped to the signed-in account. Use sign out on shared devices."],
  ];
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="modal help-modal"><div className="modal-head"><div><div className="modal-kicker"><CircleHelp size={14}/> MAPSTEPS AI</div><h2>{localized(language,"Help & support")}</h2><p>{language==="vi"?"Hướng dẫn nhanh và giới hạn hiện tại.":language==="zh-TW"?"快速指南與目前限制。":"Quick guidance and current limitations."}</p></div><button className="icon-button" aria-label="Close help" onClick={onClose}><X size={18}/></button></div>{items.map(([question,answer])=><article className="help-item" key={question}><h3>{localized(language,question)}</h3><p>{localized(language,answer)}</p></article>)}<div className="modal-actions help-guide-actions"><button className="primary-button" onClick={onOpenGuide}><BookOpen size={15}/> {language==="vi"?"Đọc hướng dẫn sử dụng chi tiết":language==="zh-TW"?"閱讀完整使用指南":"Read the full user guide"}</button></div></section></div>;
}

function escapeHtml(value:unknown):string {
  return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [history, setHistory] = useState<Array<{project_id:string;title:string;kind:string;detail:string;occurred_at:string}>>([]);
  const [signedIn, setSignedIn] = useState(Boolean(token()));
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [passwordResetMode,setPasswordResetMode]=useState<"request"|"confirm"|null>(null);
  const [resetToken,setResetToken]=useState(()=>new URLSearchParams(location.search).get("token")||"");
  const [resetPassword,setResetPassword]=useState("");
  const [busy, setBusy] = useState(false);
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspace, setWorkspace] = useState<any>(null);
  const [chatMessage, setChatMessage] = useState("");
  const [usage, setUsage] = useState<{tokensUsed:number;tokenLimit:number;percent:number;requests:number}|null>(null);
  const [showSettings,setShowSettings]=useState(false);
  const [aiTest,setAiTest]=useState<{state:"idle"|"busy"|"ok"|"error";message:string}>({state:"idle",message:""});
  const [aiCredentials,setAiCredentials]=useState<{configured:boolean;source:"user"|"server"|"none";baseUrl:string;model:string;visionModel:string;hasKey:boolean}|null>(null);
  const [aiBaseUrl,setAiBaseUrl]=useState("https://api.openai.com/v1");
  const [aiModel,setAiModel]=useState("gpt-4o-mini");
  const [aiVisionModel,setAiVisionModel]=useState("gpt-4o-mini");
  const [aiKey,setAiKey]=useState("");
  const [showHelp,setShowHelp]=useState(false);
  const [showGuide,setShowGuide]=useState(false);
  const [showDeleteAccount,setShowDeleteAccount]=useState(false);
  const [deleteConfirmation,setDeleteConfirmation]=useState("");
  const [uiLanguage,setUiLanguage]=useState<UiLanguage>(storedUiLanguage);
  const aiLanguage=uiLanguage;
   const [serviceStatus,setServiceStatus]=useState<{status:string;database:string;ai:string;vision?:string;uploads?:string}|null>(null);
  const [userName,setUserName]=useState("");
  const [projectSearch,setProjectSearch]=useState("");
  const [active, setActive] = useState("Overview");
  const [focusLectureId, setFocusLectureId] = useState("");
  const [focusAnalysisId, setFocusAnalysisId] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState("");
  const [dark, setDark] = useState(()=>localStorage.getItem("mapsteps_theme")==="dark");
  const [collapsed, setCollapsed] = useState(false);
  const [title, setTitle] = useState("");
  const [software, setSoftware] = useState("AI auto-detect");
  const [assignment, setAssignment] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const verifyFileRef=useRef<Record<string,HTMLInputElement|null>>({});
  const layerFileRef=useRef<HTMLInputElement>(null);
  const docFileRef=useRef<HTMLInputElement>(null);
  const [mapLayers,setMapLayers]=useState<MapLayer[]>([]);
  const tr=(text:string)=>uiCopy[uiLanguage][text]||text;
   const aiServerReady=serviceStatus?.ai==="configured";
   const aiReady=aiServerReady||aiCredentials?.source==="user";
   const fileUploadsDisabled=serviceStatus?.uploads==="disabled";
   const analysisMatchesLanguage=Boolean(workspace?.project?.analysis)&&workspace.project.analysis_language===uiLanguage;
   const workflowMatchesLanguage=Boolean(workspace?.steps?.length)&&workspace.project.workflow_language===uiLanguage;
   const visibleSteps=workflowMatchesLanguage?workspace.steps:[];
   const workspaceProgress=visibleSteps.length?Math.round(100*visibleSteps.filter((step:any)=>step.completed).length/visibleSteps.length):0;
   const visibleNav=isStaticPreview
     ? [{label:"WORKSPACE",items:[nav[0].items[0]]},{label:"LEARN",items:[nav[1].items.find(item=>item.name==="Software library")!]}]
     : nav;
  const mobileNavLabel=(name:string)=>{
    if(name==="AI assistant") return uiLanguage==="vi"?"Trợ lý AI":uiLanguage==="zh-TW"?"AI 助理":"AI assistant";
    if(name==="Lecture listener") return uiLanguage==="vi"?"Ghi âm":uiLanguage==="zh-TW"?"錄音":"Record";
    if(name==="Reverse engineering") return uiLanguage==="vi"?"Quét ảnh":uiLanguage==="zh-TW"?"影像掃描":"Scan";
    if(name==="Canva PPT") return uiLanguage==="vi"?"Canva PPT":uiLanguage==="zh-TW"?"Canva 簡報":"Canva PPT";
    return "";
  };
  const aiSourceLabel=aiCredentials?.source==="user"?tr("this account"):aiServerReady?tr("the server"):"";
  const dateLocale=uiLanguage==="vi"?"vi-VN":uiLanguage==="zh-TW"?"zh-TW":"en-GB";
  const formatUpdated=(iso:string)=>`${tr("Updated")} ${new Date(iso).toLocaleDateString(dateLocale)}`;
  useEffect(()=>{document.documentElement.lang=uiLanguage==="zh-TW"?"zh-Hant":uiLanguage;},[uiLanguage]);

  async function loadMapLayers(id:string) {
    try { const result=await api<{layers:MapLayer[]}>(`/projects/${id}/layers`); setMapLayers(result.layers); }
    catch { setMapLayers([]); }
  }
  async function uploadMapLayer(file:File) {
    setBusy(true);
    try {
      const geojson=JSON.parse(await file.text());
      const name=file.name.replace(/\.(geojson|json)$/i,"");
      await api(`/projects/${workspaceId}/layers`,{method:"POST",body:JSON.stringify({name,geojson})});
      await loadMapLayers(workspaceId);
      setNotice(tr("Map layer added."));
    } catch (error) {
      setNotice(error instanceof SyntaxError ? tr("The file is not valid GeoJSON.") : error instanceof Error ? error.message : tr("Could not add the map layer."));
    } finally { setBusy(false); }
  }
  async function removeMapLayer(layerId:string) {
    try { await api(`/projects/${workspaceId}/layers/${layerId}`,{method:"DELETE"}); await loadMapLayers(workspaceId); }
    catch (error) { setNotice(error instanceof Error ? error.message : tr("Could not remove the map layer.")); }
  }
  async function uploadProjectDocuments(fileList:FileList|null) {
    if(!fileList?.length)return;
    const form=new FormData();Array.from(fileList).forEach(file=>form.append("files",file));
    setBusy(true);
    try {
      await api(`/projects/${workspaceId}/documents`,{method:"POST",body:form});
      await refreshWorkspace();
      setNotice(tr("Files uploaded and processed."));
    }catch(error){setNotice(error instanceof Error?error.message:tr("Could not upload files."));}
    finally{setBusy(false);if(docFileRef.current)docFileRef.current.value="";}
  }
  async function validateMapLayer(layerId:string) {
    setBusy(true);
    try {
      const {validation}=await api<{validation:{result:{status:string;issues:Array<{severity:string;message:string}>}}}>(`/projects/${workspaceId}/layers/${layerId}/validate`,{method:"POST"});
      await loadMapLayers(workspaceId);
      setNotice(`GeoJSON ${tr(validation.result.status)} · ${validation.result.issues.length} ${tr("validation issues")}`);
    }catch(error){setNotice(error instanceof Error?error.message:tr("Could not validate this GeoJSON layer."));}
    finally{setBusy(false);}
  }

  async function openWorkspace(id:string) {
    setWorkspaceId(id); setWorkspace(null); void loadMapLayers(id);
    try { const data=await api<any>(`/projects/${id}`);setWorkspace(data); }
    catch(error){setNotice(error instanceof Error?error.message:tr("Could not open project."));setWorkspaceId("");}
  }
  async function refreshWorkspace() {
    if(workspaceId){
      const [data,listing]=await Promise.all([
        api<any>(`/projects/${workspaceId}`),
        api<{projects:Array<{id:string;title:string;software:string;updated_at:string;completed_steps:number;total_steps:number}>}>("/projects"),
      ]);
      setWorkspace(data);
      setProjects(listing.projects.map(p=>({id:p.id,title:p.title,app:p.software,updatedAt:p.updated_at,progress:p.total_steps?Math.round(100*p.completed_steps/p.total_steps):0,color:"lime"})));
    }
  }
  async function loadHistory(){
    try{const result=await api<{events:Array<{project_id:string;title:string;kind:string;detail:string;occurred_at:string}>}>("/history");setHistory(result.events);}
    catch{setHistory([]);}
  }
  async function analyzeProject() {
    setBusy(true);
    try { await api(`/projects/${workspaceId}/analyze`,{method:"POST",body:JSON.stringify({language:aiLanguage})}); await refreshWorkspace();setNotice(tr("Assignment analysis saved to this project.")); }
    catch(error){setNotice(error instanceof Error?error.message:tr("Analysis failed."));}
    finally{setBusy(false);}
  }
  async function generateWorkflow() {
    setBusy(true);
    try { await api(`/projects/${workspaceId}/workflow`,{method:"POST",body:JSON.stringify({language:aiLanguage})});await refreshWorkspace();setNotice(tr("Workflow generated and saved.")); }
    catch(error){setNotice(error instanceof Error?error.message:tr("Workflow generation failed."));}
    finally{setBusy(false);}
  }
  async function ocrDocument(documentId:string) {
    setBusy(true);
    try { await api(`/projects/${workspaceId}/documents/${documentId}/ocr`,{method:"POST"});await refreshWorkspace();setNotice(tr("Image OCR completed and saved.")); }
    catch(error){setNotice(error instanceof Error?error.message:tr("OCR failed."));}
    finally{setBusy(false);}
  }
  async function verifyStep(stepId:string,file:File) {
    const form=new FormData();form.append("screenshot",file);
    setBusy(true);
    try{
      const {verification}=await api<{verification:{status:string}}>(`/projects/${workspaceId}/steps/${stepId}/verify`,{method:"POST",body:form});
      await refreshWorkspace();
      setNotice(`${tr("Screenshot check:")} ${tr(verification.status)}. ${tr("Review the result; the step was not auto-completed.")}`);
    }catch(error){setNotice(error instanceof Error?error.message:tr("Verification failed."));}
    finally{setBusy(false);}
  }
  async function exportProjectPdf() {
    if(!workspace)return;
    setBusy(true);
    try{
      const response=await fetch(apiUrl(`/projects/${workspace.project.id}/report.pdf`),{headers:{authorization:`Bearer ${token()}`}});
      if(!response.ok)throw new Error(tr("Could not create the PDF report."));
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement("a");
      link.href=url;link.download=`mapsteps-${workspace.project.id.slice(0,8)}.pdf`;
      document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
    }catch(error){setNotice(error instanceof Error?error.message:tr("Could not create the PDF report."));}
    finally{setBusy(false);}
  }

  async function sendChat() {
    if(!chatMessage.trim())return;
    const message=chatMessage;setChatMessage("");setBusy(true);
    try { await api(`/projects/${workspaceId}/chat`,{method:"POST",body:JSON.stringify({message,language:aiLanguage})});await refreshWorkspace();await loadHistory(); }
    catch(error){setNotice(error instanceof Error?error.message:tr("Chat request failed."));setChatMessage(message);}
    finally{setBusy(false);}
  }

  useEffect(() => {
    if (!signedIn) { setProjects([]);setHistory([]);setUsage(null);setAiCredentials(null);setUserName(""); return; }
    api<{user:{name:string}}>("/auth/me").then(({user}) => setUserName(user.name||"")).catch(()=>setUserName(""));
    api<{projects: Array<{id:string;title:string;software:string;updated_at:string;completed_steps:number;total_steps:number}>}>("/projects")
      .then(({projects: rows}) => setProjects(rows.map(p => ({id:p.id,title:p.title,app:p.software,updatedAt:p.updated_at,progress:p.total_steps ? Math.round(100*p.completed_steps/p.total_steps) : 0,color:"lime"}))))
      .catch(error => { setProjects([]); setNotice(error.message); });
    api<{tokensUsed:number;tokenLimit:number;percent:number;requests:number}>("/usage").then(setUsage).catch(()=>setUsage(null));
    loadHistory();
    void loadAiCredentials();
  }, [signedIn]);
  useEffect(()=>{
    if(isStaticPreview){
      setServiceStatus({status:"preview",database:"not_configured",ai:"not_configured",vision:"not_configured",uploads:"disabled"});
      return;
    }
    api<{status:string;database:string;ai:string;vision?:string;uploads?:string}>("/health").then(setServiceStatus).catch(()=>setServiceStatus({status:"unavailable",database:"unavailable",ai:"unavailable",vision:"unavailable",uploads:"unavailable"}));
  },[]);
  useEffect(()=>{
    if(location.pathname==="/reset-password"&&resetToken){setPasswordResetMode("confirm");setShowAuth(true);}
  },[]);

  async function authenticate() {
    setBusy(true);
    try {
      const result = await api<{token:string;user:{name:string}}>("/auth/" + (authMode === "register" ? "register" : "login"), {method:"POST",body:JSON.stringify(authMode === "register" ? {email:authEmail,password:authPassword,name:authName} : {email:authEmail,password:authPassword})});
      localStorage.setItem("mapsteps_token", result.token);
      setSignedIn(true); setShowAuth(false); setNotice(tr("Signed in. Projects are now loading from your account."));
    } catch(error) { setNotice(error instanceof Error ? error.message : tr("Sign in failed.")); }
    finally { setBusy(false); }
  }
  async function signOut(){
    let revoked=false;
    try{await api("/auth/logout",{method:"POST"});revoked=true;}catch{/* Local sign-out still proceeds when offline. */}
    clearToken();setSignedIn(false);setShowSettings(false);
    setNotice(revoked?tr("Signed out. This account's active sessions were revoked."):tr("Signed out on this device. Server session revocation could not be confirmed while offline."));
  }
  async function deleteAccount(){
    if(deleteConfirmation!=="DELETE")return;
    setBusy(true);
    try{
      await api("/auth/me",{method:"DELETE"});
      clearToken();setSignedIn(false);setProjects([]);setHistory([]);setUsage(null);
      setWorkspaceId("");setWorkspace(null);setShowDeleteAccount(false);setShowSettings(false);
      setNotice(tr("Account and stored project data were deleted."));
    }catch(error){setNotice(error instanceof Error?error.message:tr("Account deletion failed."));}
    finally{setBusy(false);setDeleteConfirmation("");}
  }
  async function submitPasswordReset(){
    setBusy(true);
    try{
      if(passwordResetMode==="request"){
        const result=await api<{message:string}>("/auth/password-reset/request",{method:"POST",body:JSON.stringify({email:authEmail})});
        setNotice(result.message);
      }else{
        const result=await api<{message:string}>("/auth/password-reset/confirm",{method:"POST",body:JSON.stringify({token:resetToken,password:resetPassword})});
        setNotice(result.message);
      }
      setPasswordResetMode(null);setShowAuth(false);window.history.replaceState(null,"",location.pathname);
    }catch(error){
      const message=error instanceof Error?error.message:"";
      if(/Email delivery is not configured/i.test(message))setNotice(tr("Email delivery is not configured on this server yet. Password reset links cannot be sent."));
      else setNotice(message||tr("Password reset failed."));
    }
    finally{setBusy(false);}
  }

  function openSettings(){
    setShowSettings(true);
    loadAiCredentials();
    api<{status:string;database:string;ai:string;vision?:string;uploads?:string}>("/health").then(setServiceStatus).catch(()=>setServiceStatus({status:"unavailable",database:"unavailable",ai:"unavailable",vision:"unavailable",uploads:"unavailable"}));
  }
  function toggleTheme(){setDark(current=>{localStorage.setItem("mapsteps_theme",current?"light":"dark");return !current;});}
  function statusLabel(value?:string){
    if(!value)return tr("Checking...");
    if(value==="connected"||value==="ok")return tr("Connected");
    if(value==="configured")return tr("Configured");
    if(value==="not_configured")return tr("Not configured");
    if(value==="enabled")return tr("Enabled");
    if(value==="disabled")return tr("Disabled");
    if(value==="unavailable")return tr("Unavailable");
    return value;
  }
  async function loadAiCredentials(){
    try{
      const result=await api<{configured:boolean;source:"user"|"server"|"none";baseUrl:string;model:string;visionModel:string;hasKey:boolean}>("/ai/credentials");
      setAiCredentials(result);
      if(result.baseUrl)setAiBaseUrl(result.baseUrl);
      if(result.model)setAiModel(result.model);
      if(result.visionModel)setAiVisionModel(result.visionModel);
    }catch{setAiCredentials(null);}
  }
  async function saveAiCredentials(){
    if(!aiModel.trim()){setAiTest({state:"error",message:tr("Enter a model name first.")});return;}
    setBusy(true);
    try{
      const result=await api<{configured:boolean;source:"user"|"server"|"none";baseUrl:string;model:string;visionModel:string;hasKey:boolean}>("/ai/credentials",{method:"PUT",body:JSON.stringify({baseUrl:aiBaseUrl.trim()||"https://api.openai.com/v1",model:aiModel.trim(),visionModel:aiVisionModel.trim()||aiModel.trim(),...(aiKey.trim()?{apiKey:aiKey.trim()}:{})})});
      setAiCredentials(result);setAiKey("");
      setAiTest({state:"idle",message:""});
      await testAiProvider();
    }catch(error){setAiTest({state:"error",message:error instanceof Error?error.message:tr("Could not save AI credentials.")});}
    finally{setBusy(false);}
  }
  async function removeAiCredentials(){
    setBusy(true);
    try{
      const result=await api<{configured:boolean;source:"user"|"server"|"none";baseUrl:string;model:string;visionModel:string;hasKey:boolean}>("/ai/credentials",{method:"DELETE"});
      setAiCredentials(result);setAiKey("");setAiTest({state:"idle",message:""});
    }catch(error){setAiTest({state:"error",message:error instanceof Error?error.message:tr("Could not remove the saved key.")});}
    finally{setBusy(false);}
  }
  async function testAiProvider(){
    setAiTest({state:"busy",message:""});
    try{
      const result=await api<{ok:boolean;model:string;latencyMs:number;reply:string}>("/ai/test",{method:"POST"});
      setAiTest({state:"ok",message:`${tr("Provider replied")} "${result.reply||"-"}" - ${result.model} - ${result.latencyMs} ms`});
    }catch(error){
      setAiTest({state:"error",message:error instanceof Error?error.message:"AI test failed."});
    }
  }

  async function createProject() {
    if(fileUploadsDisabled&&files.length){setNotice(tr("File uploads are disabled on this deployment until malware scanning is configured."));return;}
    if (!title.trim() && !assignment.trim() && files.length === 0) {
      setNotice(tr("Add an assignment title, description, or a file to create a project."));
      return;
    }
    if (!signedIn) { setShowAuth(true); setNotice(tr("Sign in or create an account to save a project.")); return; }
    const name = title.trim() || files[0]?.name.replace(/\.[^.]+$/, "") || "Untitled assignment";
    setBusy(true);
    let createdProjectId="";
    try {
      const {project} = await api<{project:{id:string;title:string;software:string;updated_at:string}}>("/projects", {method:"POST",body:JSON.stringify({title:name,description:assignment,software})});
      createdProjectId=project.id;
      if (files.length) {
        const form = new FormData(); files.forEach(f => form.append("files",f));
        await api(`/projects/${project.id}/documents`, {method:"POST",body:form});
      }
      const {projects:rows} = await api<{projects:Array<{id:string;title:string;software:string;updated_at:string;completed_steps:number;total_steps:number}>}>("/projects");
      setProjects(rows.map(p=>({id:p.id,title:p.title,app:p.software,updatedAt:p.updated_at,progress:p.total_steps?Math.round(100*p.completed_steps/p.total_steps):0,color:"lime"})));
      await loadHistory();
      setShowCreate(false); setNotice(tr("Project and files saved. Text extraction runs for supported formats; scanned-PDF OCR needs additional setup."));
      setTitle(""); setAssignment(""); setFiles([]);
    } catch(error) {
      if(createdProjectId){
        try{await api(`/projects/${createdProjectId}`,{method:"DELETE"});}
        catch{setNotice(tr("File upload failed and the empty project could not be removed automatically. Please review your project list."));setBusy(false);return;}
      }
      setNotice(error instanceof Error ? error.message : tr("Could not save project."));
    }
    finally { setBusy(false); }
  }

  return <div className={`app ${dark ? "dark" : "light"}`}>
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="brand"><div className="brand-mark"><Compass size={19} /></div>{!collapsed && <><span>MAPSTEPS<span className="brand-ai"> AI</span></span><span className="brand-version">Beta</span></>}</div>
      {!collapsed&&<select className="interface-language" aria-label="Interface language" value={uiLanguage} onChange={e=>{const value=e.target.value as UiLanguage;setUiLanguage(value);localStorage.setItem("mapsteps_ui_language",value)}}><option value="en">English</option><option value="vi">Tiếng Việt</option><option value="zh-TW">中文（繁體）</option></select>}
      <button className="workspace-switch" onClick={()=>setActive("Overview")} title="Go to overview"><div className="avatar">{signedIn&&userName?userName.charAt(0).toUpperCase():<User size={15}/>}</div>{!collapsed && <><span className="switch-label"><b>{tr("My workspace")}</b><small>{tr("Personal plan")}</small></span><ChevronDown size={15} /></>}</button>
       <div className="nav-groups">{visibleNav.map(group => <div className="nav-group" key={group.label}>{!collapsed && <div className="nav-label">{group.label==="WORKSPACE"?(uiLanguage==="vi"?"Không gian làm việc":uiLanguage==="zh-TW"?"工作區":"Workspace"):(uiLanguage==="vi"?"Học tập":uiLanguage==="zh-TW"?"學習":"Learn")}</div>}{group.items.map(item => <button key={item.name} data-nav={item.name} data-mobile-label={mobileNavLabel(item.name) || undefined} aria-label={tr(item.name)} onClick={() => { if(item.name === "New project"){ setShowCreate(true); return; } if(item.name === "Lecture listener") setFocusLectureId(""); if(item.name === "Reverse engineering") setFocusAnalysisId(""); setActive(item.name); }} className={`nav-item ${active === item.name ? "selected" : ""}`} title={collapsed ? tr(item.name) : undefined}><item.icon size={17}/>{!collapsed && <span>{tr(item.name)}</span>}{item.name === "AI assistant" && !collapsed && <span className="new-pill">{tr("NEW")}</span>}</button>)}</div>)}</div>
      {!isStaticPreview&&!collapsed && <div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16}/></div><b>{tr("Your AI workspace")}</b>{aiReady?<><p>{tr("AI provider connected for")} {aiSourceLabel} · {aiCredentials?.model||"gpt-4o-mini"}</p><button onClick={openSettings}>{tr("Manage AI provider")} <ArrowRight size={13}/></button></>:<><p>{tr("Connect an AI provider to unlock assignment analysis and workflows.")}</p><button onClick={() => { if (signedIn) openSettings(); else setNotice(tr("Sign in first, then open Settings and add your AI provider credentials.")); }}>{tr("Explore setup")} <ArrowRight size={13}/></button></>}</div>}
      <div className="sidebar-bottom"><button className="nav-item" onClick={openSettings}><Settings2 size={17}/>{!collapsed && <span>{tr("Settings")}</span>}</button><button className="nav-item" onClick={()=>setShowHelp(true)}><CircleHelp size={17}/>{!collapsed && <span>{tr("Help & support")}</span>}</button><button className="profile profile-button" onClick={() => isStaticPreview ? setNotice(tr("Public read-only preview")) : signedIn ? signOut() : setShowAuth(true)}><div className="profile-pic">{signedIn&&userName?userName.charAt(0).toUpperCase():<User size={15}/>}</div>{!collapsed && <><div className="profile-copy"><b>{isStaticPreview?tr("Public read-only preview"):signedIn ? tr("Account") : tr("Sign in")}</b><small>{isStaticPreview?tr("Public preview only"):signedIn ? tr("Click to sign out") : tr("Connect your workspace")}</small></div><MoreHorizontal size={17}/></>}</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-button menu-button" onClick={() => setCollapsed(!collapsed)}><Menu size={18}/></button><div className="crumb"><span>{tr("Workspace")}</span><span className="slash">/</span><b>{tr(active)}</b></div><div className="top-actions"><div className="ai-status"><span className="status-dot"/><span>{isStaticPreview?tr("Public read-only preview"):serviceStatus?.database==="connected"?(signedIn?tr("Workspace online"):tr("API available")):tr("Service unavailable")}</span></div>{!isStaticPreview&&<button className="icon-button" aria-label={tr("Search projects")} onClick={()=>setActive("My projects")}><Search size={17}/></button>}{!isStaticPreview&&<button className="icon-button notification" onClick={() => setNotice(tr("No notifications yet. Background job alerts are not enabled."))} aria-label={tr("Notifications")}><Bell size={17}/><i/></button>}<button className="icon-button" onClick={toggleTheme} aria-label={tr("Toggle theme")}><Moon size={17}/></button>{!isStaticPreview&&<button className="top-avatar top-account" onClick={() => signedIn ? signOut() : setShowAuth(true)}>{signedIn ? (userName?userName.charAt(0).toUpperCase():"U") : "+"}</button>}</div></header>
      <div className={`content page-${active.toLowerCase().replace(/[^a-z0-9]+/g,"-")}`}>{isStaticPreview&&<div className="static-preview-banner" role="status"><b>{tr("Public read-only preview")}</b><span>{tr("This public GitHub Pages site is a read-only preview. Accounts, projects, file uploads, and AI actions are unavailable until a backend is deployed.")}</span></div>}
        {active==="Overview"?<Suspense fallback={<div className="studio-loading">{tr("Loading...")}</div>}><HomeEditorial language={uiLanguage} signedIn={signedIn} userName={userName} projects={projects} isStaticPreview={isStaticPreview} onNewProject={()=>setShowCreate(true)} onOpenProject={openWorkspace} onNavigate={(name)=>{ if(name==="Lecture listener") setFocusLectureId(""); if(name==="Reverse engineering") setFocusAnalysisId(""); setActive(name); }}/></Suspense>:active==="Lecture listener"?<Suspense fallback={<div className="studio-loading">{tr("Loading...")}</div>}><LectureListener language={uiLanguage} signedIn={signedIn} onSignIn={()=>setShowAuth(true)} projects={projects} initialLectureId={focusLectureId}/></Suspense>:active==="Reverse engineering"?<Suspense fallback={<div className="studio-loading">{tr("Loading...")}</div>}><ReverseEngineering language={uiLanguage} signedIn={signedIn} onSignIn={()=>setShowAuth(true)} projects={projects} initialAnalysisId={focusAnalysisId}/></Suspense>:active==="Canva PPT"?<Suspense fallback={<div className="studio-loading">{tr("Loading...")}</div>}><CanvaPptStudio language={uiLanguage} signedIn={signedIn} onSignIn={()=>setShowAuth(true)}/></Suspense>:active==="Software library"?<ResourcesPage language={uiLanguage}/>:active==="Knowledge base"?<KnowledgeBasePage language={uiLanguage} signedIn={signedIn} uploadsEnabled={!fileUploadsDisabled} onSignIn={()=>setShowAuth(true)}/>:active==="History"?<HistoryPage events={history} onOpen={openWorkspace} language={uiLanguage}/>:active==="AI assistant"?<section className="library-page"><div className="eyebrow"><span className="eyebrow-line"/> {tr("PROJECT COPILOT")}</div><h1>{tr("Choose a project to continue")}</h1><p className="subtitle">{tr("The assistant uses that project's assignment, extracted documents, workflow and conversation history.")}</p>{projects.length?<div className="library-grid">{projects.map(project=><article className="library-card" key={project.id}><div className="project-icon lime"><Sparkles size={17}/></div><div className="library-group-tag">{project.app}</div><h3>{project.title}</h3><p>{formatUpdated(project.updatedAt)}</p><button onClick={()=>openWorkspace(project.id)}>{tr("Open project assistant")} <ArrowRight size={13}/></button></article>)}</div>:<div className="empty-projects"><div><b>{tr("No saved projects to assist with")}</b><p>{tr("Create a project and add its assignment first.")}</p></div><button onClick={()=>setShowCreate(true)}>{tr("New project")} <ArrowRight size={13}/></button></div>}</section>:<>
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> {tr("YOUR GIS WORKSPACE")}</div><h1>{signedIn&&userName?tr("Hello, {name}").replace("{name}",userName):tr("Spatial analysis, from brief to map")}</h1><p className="subtitle">{isStaticPreview?tr("Public preview only"):signedIn?tr("Continue your GIS projects."):tr("Sign in to save projects and use the AI assistant.")}</p></div>{!isStaticPreview&&<button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17}/> {tr("New project")} <span className="shortcut">⌘ K</span></button>}</div>
        <section className="hero-card gis-hero"><div className="hero-copy"><div className="hero-kicker"><span className="gis-kicker-dot"/> {tr("GIS WORKFLOW STUDIO")}</div><h2>{tr("Turn spatial data")}<br/><span>{tr("into clear decisions.")}</span></h2><p>{tr("Build a practical GIS workflow from your assignment, maps and reference files — one verified step at a time.")}</p>{!isStaticPreview&&<button className="hero-button" onClick={() => setShowCreate(true)}>{tr("Start a GIS project")} <ArrowRight size={15}/></button>}</div><div className="hero-art gis-scene" aria-hidden="true"><div className="gis-map-frame"><svg className="gis-map-svg" viewBox="0 0 440 280" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="terrain" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#183a36"/><stop offset=".48" stopColor="#274337"/><stop offset="1" stopColor="#2b3828"/></linearGradient><pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0V34" fill="none" stroke="#a9d9c61b" strokeWidth=".7"/></pattern></defs><rect width="440" height="280" fill="url(#terrain)"/><rect width="440" height="280" fill="url(#grid)"/><path d="M-10 198 C58 164 60 237 126 206S210 148 260 177 332 221 450 142" fill="none" stroke="#74c6c0" strokeWidth="13" opacity=".36"/><path d="M-10 198 C58 164 60 237 126 206S210 148 260 177 332 221 450 142" fill="none" stroke="#a6e4d8" strokeWidth="2" opacity=".8"/><path d="M35 18 108 48 96 110 40 130 8 80Z" fill="#7cae62" opacity=".4"/><path d="m250 22 88 18 24 60-51 37-70-26Z" fill="#9bb76a" opacity=".34"/><path d="m279 177 72-26 52 38-17 61-93 14-31-41Z" fill="#a18d56" opacity=".38"/><g fill="none" stroke="#d1c98b" strokeWidth="1.15" opacity=".58"><path d="M30 45c41-28 92-21 108 6s-2 49-35 52-47 31-26 57 67 24 88 1 52-22 70-4"/><path d="M20 35c49-35 108-26 127 7s-1 60-39 65-38 27-17 46 59 20 78-1 52-31 79-6"/><path d="M143 25c33 17 48 44 28 68s-17 41 17 50 67 8 83 34 5 58-23 80"/><path d="M323 24c-30 19-39 43-21 65s29 39 10 55-19 32 4 43 49 22 40 55"/><path d="M355 17c-28 26-29 47-9 68s29 38 12 55-14 28 10 43 37 30 28 53"/></g><g fill="none" stroke="#c6d2a2" strokeWidth="1" opacity=".46"><path d="M80 0v280M180 0v280M280 0v280M380 0v280M0 70h440M0 140h440M0 210h440" strokeDasharray="2 5"/></g><circle cx="227" cy="136" r="12" fill="#d1ed91" opacity=".18"/><circle cx="227" cy="136" r="5" fill="#d1ed91"/><path d="M227 115v-14m0 70v-14m-21-21h-14m70 0h-14" stroke="#e6f1cf" strokeWidth="1.5"/></svg><div className="map-label map-label-top">{tr("ILLUSTRATIVE MAP PREVIEW")}</div><div className="map-coordinate">⌖ &nbsp;{tr("MAP CANVAS")} <span>·</span> {tr("LAYERS ON")}</div><div className="map-layer-card"><b>{tr("RASTER LAYERS")}</b><span><i className="layer-swatch satellite"/>{tr("SATELLITE IMAGE")}</span><span><i className="layer-swatch elevation"/>{tr("ELEVATION")}</span><span><i className="layer-swatch vector"/>{tr("VECTOR FEATURES")}</span></div><div className="map-scale"><span/><small>{tr("ILLUSTRATIVE · NOT PROJECT DATA")}</small></div></div></div><div className="hero-foot"><span><span className="live-dot"/> {tr("GIS WORKFLOW LEARNING")}</span><span>{tr("GIS · REMOTE SENSING · SPATIAL DATA")}</span></div></section>
          <div className="section-heading"><div><div className="heading-title">{tr(active==="My projects"?"All projects":"Your projects")} <span className="count">{projects.length.toString().padStart(2,"0")}</span></div><p>{tr(active==="My projects"?"Search and continue a saved project.":"Pick up where you left off.")}</p></div>{active==="My projects"?<div className="project-search"><Search size={14}/><input value={projectSearch} onChange={e=>setProjectSearch(e.target.value)} placeholder={uiLanguage==="vi"?"Tìm dự án":uiLanguage==="zh-TW"?"搜尋專案":"Search projects"}/></div>:!isStaticPreview&&<button className="text-button" onClick={() => setActive("My projects")}>{uiLanguage==="vi"?"Xem tất cả dự án":uiLanguage==="zh-TW"?"查看所有專案":"View all projects"} <ArrowRight size={14}/></button>}</div>
          {projects.length ? <section className="project-grid">{projects.filter(p=>active!=="My projects"||`${p.title} ${p.app}`.toLowerCase().includes(projectSearch.toLowerCase())).slice(0,active==="My projects"?projects.length:3).map(project => <article className="project-card" key={project.id}><div className="project-card-top"><div className={`project-icon ${project.color}`}><Layers3 size={17}/></div><button className="dots-button" aria-label={`Delete ${project.title}`} onClick={async () => {if(!window.confirm(tr("Delete project {name} and its files? This cannot be undone.").replace("{name}",project.title)))return;try {await api(`/projects/${project.id}`,{method:"DELETE"});setProjects(projects.filter(p=>p.id!==project.id));setHistory(history.filter(e=>e.project_id!==project.id));setNotice(tr("Project deleted."));}catch(e){setNotice(e instanceof Error?e.message:tr("Delete failed."));}}}><MoreHorizontal size={18}/></button></div><div className="project-app">{project.app}</div><h3>{project.title}</h3><div className="project-date"><Clock3 size={12}/>{formatUpdated(project.updatedAt)}</div><div className="progress-meta"><span>{uiLanguage==="vi"?"Tiến độ":uiLanguage==="zh-TW"?"進度":"Progress"}</span><b>{project.progress}%</b></div><div className="progress-track"><i style={{width:`${project.progress}%`}}/></div><button className="continue-button" onClick={()=>openWorkspace(project.id)}>{uiLanguage==="vi"?"Mở không gian dự án":uiLanguage==="zh-TW"?"開啟專案工作區":"Open project workspace"} <ArrowRight size={14}/></button></article>)}</section> : <div className="empty-projects"><div className="project-icon lime"><FolderKanban size={17}/></div><div><b>{tr(isStaticPreview ? "Public preview only" : signedIn ? "No projects yet" : "Sign in to load your projects")}</b><p>{isStaticPreview ? tr("This public GitHub Pages site is a read-only preview. Accounts, projects, file uploads, and AI actions are unavailable until a backend is deployed.") : (signedIn ? (uiLanguage==="vi"?"Tạo dự án để lưu vào tài khoản của bạn.":uiLanguage==="zh-TW"?"建立專案後會儲存至你的帳戶。":"Create a project and it will be saved to your account.") : (uiLanguage==="vi"?"Danh sách dự án được lưu an toàn trong tài khoản.":uiLanguage==="zh-TW"?"專案清單會安全地儲存在你的帳戶中。":"Your project list is stored securely in your account."))}</p></div>{!isStaticPreview&&<button onClick={() => signedIn ? setShowCreate(true) : setShowAuth(true)}>{tr(signedIn ? "Create project" : "Sign in")} <ArrowRight size={13}/></button>}</div>}
         <section className="bottom-grid"><div className="activity-card"><div className="card-heading"><div><h3>{tr("Recent activity")}</h3><p>{tr("Your workspace at a glance")}</p></div>{!isStaticPreview&&<button className="text-button" onClick={()=>setActive("History")}>{tr("View history")} <ArrowRight size={13}/></button>}</div>{history.length?<div className="activity-list">{history.slice(0,3).map((event,i)=><button className="activity-row" key={`${event.project_id}-${event.occurred_at}-${i}`} onClick={()=>openWorkspace(event.project_id)}><span className="activity-symbol">{event.kind==="project"?<FolderKanban size={15}/>:<Activity size={15}/>}</span><span><b>{event.title}</b><small>{event.kind==="project"?tr("Project updated"):`${event.kind}: ${event.detail}`}</small></span></button>)}</div>:<div className="empty-activity"><div className="activity-symbol"><Activity size={18}/></div><div><b>{tr("Your activity will show up here")}</b><p>{tr("Project updates and assistant messages will appear here.")}</p></div></div>}</div><div className="quick-card"><div className="quick-icon"><GraduationCap size={18}/></div><div><div className="quick-label">{uiLanguage==="vi"?"TÀI NGUYÊN NHANH":uiLanguage==="zh-TW"?"快速資源":"QUICK RESOURCE"}</div><h3>{tr("New to technical workflows?")}</h3><p>{tr("Explore the software library and build confidence one tool at a time.")}</p><button onClick={() => setActive("Software library")}>{tr("Explore library")} <ArrowRight size={13}/></button></div><div className="quick-decoration"><BookOpen size={48}/></div></div></section>
        {signedIn&&usage&&<section className="usage-strip"><div><span className="usage-title">{tr("AI usage this month")}</span><span className="usage-subtitle">{usage.requests} {tr("requests")} | {usage.tokensUsed.toLocaleString()} / {usage.tokenLimit.toLocaleString()} tokens</span></div><div className="usage-track"><i style={{width:`${usage.percent}%`}}/></div><span className="usage-percent">{usage.percent}%</span></section>}
        <footer className="footer"><span>MAPSTEPS AI <i>|</i> {tr("FROM ASSIGNMENT TO COMPLETION")}</span><span><span className="footer-dot"/> {isStaticPreview?tr("PUBLIC PREVIEW"):!aiReady?tr("AI SETUP REQUIRED"):serviceStatus?.database==="connected"?tr("AI CHAT READY"):tr("CHECKING SERVICES")}</span></footer>
        </>}
      </div>
    </main>
    {notice && <div className="toast"><div className="toast-icon"><CircleHelp size={16}/></div><span>{notice}</span><button onClick={() => setNotice("")}><X size={15}/></button></div>}
    {showHelp&&<HelpModal language={uiLanguage} onClose={()=>setShowHelp(false)} onOpenGuide={()=>{setShowHelp(false);setShowGuide(true);}}/>}
    {showGuide&&<Suspense fallback={null}><UserGuideModal language={uiLanguage} onClose={()=>setShowGuide(false)}/></Suspense>}
    {showAuth && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setShowAuth(false)}}><div className="modal"><div className="modal-head"><div><div className="modal-kicker"><Sparkles size={14}/> {tr("YOUR MAPSTEPS ACCOUNT")}</div><h2>{passwordResetMode==="request"?tr("Reset your password"):passwordResetMode==="confirm"?tr("Choose a new password"):authMode==="login"?tr("Welcome back"):tr("Create your account")}</h2><p>{passwordResetMode?tr("Password reset links expire after 30 minutes."):authMode==="login"?tr("Sign in to access your saved projects."):tr("Create a secure account to save project data.")}</p></div><button className="icon-button" onClick={()=>setShowAuth(false)}><X size={18}/></button></div>{passwordResetMode!=="confirm"&&<><label className="field-label">{tr("EMAIL")}</label><input className="text-input" type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></>}{passwordResetMode==="confirm"&&<><label className="field-label">{uiLanguage==="vi"?"MẬT KHẨU MỚI":uiLanguage==="zh-TW"?"新密碼":"NEW PASSWORD"} <span>{tr("MIN. 10 CHARACTERS")}</span></label><input className="text-input" type="password" value={resetPassword} onChange={e=>setResetPassword(e.target.value)} autoComplete="new-password" placeholder={tr("At least 10 characters")}/></>}{!passwordResetMode&&<>{authMode==="register"&&<><label className="field-label">{tr("NAME")}</label><input className="text-input" value={authName} onChange={e=>setAuthName(e.target.value)} autoComplete="name" placeholder={tr("Your name")}/></>}<label className="field-label">{tr("PASSWORD")} <span>{authMode==="register"?tr("MIN. 10 CHARACTERS"):""}</span></label><input className="text-input" type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} autoComplete={authMode==="login"?"current-password":"new-password"} placeholder={tr("Password")}/></>}{passwordResetMode==="request"||passwordResetMode==="confirm"?<div className="modal-actions"><button className="text-button" onClick={()=>setPasswordResetMode(null)}>{tr("Back to sign in")}</button><button className="primary-button" disabled={busy} onClick={submitPasswordReset}>{busy?tr("Working..."):passwordResetMode==="request"?tr("Send reset link"):tr("Update password")} <ArrowRight size={14}/></button></div>:<div className="modal-actions"><button className="text-button" onClick={()=>setAuthMode(authMode==="login"?"register":"login")}>{authMode==="login"?tr("Create account"):tr("I already have an account")}</button><span>{authMode==="login"&&<button className="text-button" onClick={()=>setPasswordResetMode("request")}>{tr("Forgot password?")}</button>}</span><button className="primary-button" disabled={busy} onClick={authenticate}>{busy?tr("Connecting..."):authMode==="login"?tr("Sign in"):tr("Create account")} <ArrowRight size={14}/></button></div>}</div></div>}
    {showSettings&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowSettings(false)}}><div className="modal"><div className="modal-head"><div><div className="modal-kicker"><Settings2 size={14}/> {tr("WORKSPACE PREFERENCES")}</div><h2>{tr("Settings")}</h2><p>{tr("Language and appearance are saved in this browser. AI credentials are stored on the server.")}</p></div><button className="icon-button" onClick={()=>setShowSettings(false)}><X size={18}/></button></div><label className="field-label">{tr("INTERFACE LANGUAGE")}</label><select className="text-input" value={uiLanguage} onChange={e=>{const value=e.target.value as UiLanguage;setUiLanguage(value);localStorage.setItem("mapsteps_ui_language",value)}}><option value="en">English</option><option value="vi">Tiếng Việt</option><option value="zh-TW">中文（繁體）</option></select><p className="settings-hint">{tr("AI responses use the interface language selected above.")}</p><label className="field-label">{tr("APPEARANCE")}</label><button className="secondary-button theme-setting" onClick={toggleTheme}><Moon size={15}/>{tr(dark?"Dark mode":"Light mode")} - {tr("click to switch")}</button><label className="field-label">{tr("SERVICE STATUS")}</label><div className="service-status"><span>{tr("Database")} <b>{statusLabel(serviceStatus?.database)}</b></span><span>{tr("Server AI key")} <b>{statusLabel(serviceStatus?.ai)}</b></span><span>{tr("Account AI key")} <b>{aiCredentials?.source==="user"?tr("Configured"):tr("Not configured")}</b></span><span>{tr("Vision model")} <b>{((aiCredentials?.source==="user"&&aiCredentials?.visionModel)||serviceStatus?.vision==="configured")?tr("Configured"):tr("Not configured")}</b></span><span>{tr("File uploads")} <b>{statusLabel(serviceStatus?.uploads)}</b></span></div><p className="settings-hint">{tr("Provider credentials are saved on the server in backend/.env and are never sent to this browser.")}</p><button className="secondary-button" disabled={!signedIn||aiTest.state==="busy"} onClick={testAiProvider}>{aiTest.state==="busy"?tr("Testing..."):tr("Test AI connection")}</button>{aiTest.message&&<p className={`settings-hint ai-test ${aiTest.state}`} role="status">{aiTest.message}</p>}{signedIn&&<div className="ai-credentials"><label className="field-label">{tr("AI PROVIDER")} <span>{aiCredentials?.source==="user"?tr("saved for this account"):aiCredentials?.source==="server"?tr("from server .env"):tr("not configured")}</span></label><input className="text-input" value={aiBaseUrl} onChange={e=>setAiBaseUrl(e.target.value)} placeholder="https://api.openai.com/v1" aria-label={tr("Base URL")}/><input className="text-input" value={aiModel} onChange={e=>setAiModel(e.target.value)} placeholder="gpt-4o-mini" aria-label={tr("Text model")}/><input className="text-input" value={aiVisionModel} onChange={e=>setAiVisionModel(e.target.value)} placeholder="gpt-4o-mini" aria-label={tr("Vision model")}/><input className="text-input" type="password" value={aiKey} onChange={e=>setAiKey(e.target.value)} autoComplete="off" placeholder={aiCredentials?.hasKey?tr("Key already saved. Leave blank to keep it."):tr("Paste your API key")} aria-label={tr("API key")}/><div className="settings-actions"><button className="secondary-button" disabled={busy} onClick={saveAiCredentials}>{busy?tr("Saving..."):tr("Save AI credentials")}</button>{aiCredentials?.source==="user"&&<button className="text-button" onClick={removeAiCredentials}>{tr("Remove saved key")}</button>}</div><p className="settings-hint">{tr("The key is encrypted on the server and is never stored in this browser.")}</p></div>}{signedIn&&<button className="danger-link" onClick={()=>{setShowDeleteAccount(true);setDeleteConfirmation("")}}>{tr("Delete account and all project data")}</button>}<div className="modal-actions">{!isStaticPreview&&<button className="secondary-button" onClick={signOut}>{tr("Sign out")}</button>}<button className="primary-button" onClick={()=>setShowSettings(false)}>{tr("Done")} <Check size={14}/></button></div></div></div>}
    {showDeleteAccount&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowDeleteAccount(false)}}><section className="modal"><div className="modal-head"><div><div className="modal-kicker">{tr("DANGER ZONE")}</div><h2>{tr("Delete your account?")}</h2><p>{tr("This permanently removes your account, projects, messages and uploaded files. This cannot be undone.")}</p></div><button className="icon-button" onClick={()=>setShowDeleteAccount(false)}><X size={18}/></button></div><label className="field-label">{tr("TYPE DELETE TO CONFIRM")}</label><input className="text-input" value={deleteConfirmation} onChange={e=>setDeleteConfirmation(e.target.value)} autoComplete="off"/><div className="modal-actions"><button className="secondary-button" onClick={()=>setShowDeleteAccount(false)}>{tr("Cancel")}</button><button className="danger-button" disabled={busy||deleteConfirmation!=="DELETE"} onClick={deleteAccount}>{busy?tr("Deleting..."):tr("Permanently delete account")}</button></div></section></div>}\n    {workspaceId && <div className="modal-backdrop workspace-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setWorkspaceId("")}}><div className="workspace-modal"><div className="workspace-title"><div><div className="modal-kicker"><Layers3 size={14}/> {uiLanguage==="vi"?"Không gian dự án":uiLanguage==="zh-TW"?"專案工作區":"Project workspace"}</div><h2>{workspace?.project?.title||tr("Loading project...")}</h2><p>{workspace?.project?.software||""}</p></div><button className="icon-button" onClick={()=>setWorkspaceId("")}><X size={18}/></button></div>{workspace&&<><div className="workspace-tools"><button className="primary-button" disabled={busy} onClick={analyzeProject}><Sparkles size={14}/> {tr("Analyze assignment")}</button><button className="secondary-button" disabled={busy||!analysisMatchesLanguage} onClick={generateWorkflow}>{busy?tr("Generating workflow..."):tr("Generate workflow")} <ArrowRight size={13}/></button><button className="secondary-button" onClick={exportProjectPdf}><Printer size={14}/> {tr("Export PDF")}</button></div><Suspense fallback={<div className="workspace-empty">{tr("Loading Project Passport...")}</div>}><ProjectPassport projectId={workspace.project.id} language={uiLanguage}/></Suspense>{workspace.project.analysis&&(analysisMatchesLanguage?<div className="analysis-box"><b>{workspace.project.analysis.title||tr("Assignment analysis")}</b><p><MathText text={workspace.project.analysis.summary||workspace.project.analysis.objective||""}/></p><small>{tr("Requirements:")} {(workspace.project.analysis.requirements||[]).length} | {tr("Missing information:")} {(workspace.project.analysis.missingInformation||[]).length}</small></div>:<div className="analysis-box language-sync-box"><b>{tr("This analysis is in another language.")}</b><p>{tr("Regenerate the analysis to match the current interface language.")}</p><button className="primary-button" disabled={busy} onClick={analyzeProject}><Sparkles size={14}/> {busy?tr("Working..."):tr("Regenerate analysis")}</button></div>)}<div className="workspace-section"><h3>{tr("Project map")} <span>{mapLayers.length}</span></h3><Suspense fallback={<div className="project-map-loading">{tr("Loading map...")}</div>}><ProjectMap layers={mapLayers}/></Suspense>{mapLayers.map(layer=><div className="document-row map-layer-row" key={layer.id}><FileText size={14}/><span className="map-layer-copy"><b>{layer.name}</b><small>{layer.feature_count} {tr("features")}</small>{layer.latest_validation&&<div className="validation-result" role="status"><b>{tr(layer.latest_validation.result.status)} ? {layer.latest_validation.result.issues.length} {tr("validation issues")}</b><small>{tr(layer.latest_validation.standard)} · {new Date(layer.latest_validation.created_at).toLocaleString(dateLocale)}</small><small>{tr("Structural checks only; no CRS transformation or analytical accuracy verification.")}</small></div>}</span><button className="secondary-button" disabled={busy} onClick={()=>validateMapLayer(layer.id)}>{tr("Validate GeoJSON")}</button><button className="secondary-button" disabled={busy} onClick={()=>removeMapLayer(layer.id)}>{tr("Remove")}</button></div>)}<button className="secondary-button" disabled={busy} onClick={()=>layerFileRef.current?.click()}><Upload size={14}/> {tr("Add GeoJSON layer")}</button><input ref={layerFileRef} type="file" hidden accept=".geojson,.json,application/geo+json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)uploadMapLayer(file);e.target.value=""}}/></div><div className="workspace-section"><div className="workspace-section-head"><h3>{tr("Assignment files")} <span>{workspace.documents.length}</span></h3><button className="secondary-button" disabled={busy||fileUploadsDisabled} onClick={()=>docFileRef.current?.click()}><Upload size={14}/> {tr("Add files")}</button></div><input ref={docFileRef} type="file" hidden disabled={fileUploadsDisabled} multiple accept=".pdf,.doc,.docx,.txt,.xlsx,.png,.jpg,.jpeg,.heic" onChange={e=>void uploadProjectDocuments(e.target.files)} />{workspace.documents.length?workspace.documents.map((doc:any)=><div className="document-row" key={doc.id}><FileText size={14}/><span><b>{doc.original_name}</b><small>{doc.processing_status==="completed"?`${(doc.extracted_text||"").length} {tr("characters extracted")}`:tr("Text extraction pending")}</small></span>{["image/png","image/jpeg"].includes(doc.mime_type)&&doc.processing_status!=="completed"&&<button className="secondary-button" disabled={busy} onClick={()=>ocrDocument(doc.id)}>{tr("Run OCR")}</button>}</div>):<p className="workspace-empty">{tr("No files attached to this project.")}</p>}</div><div className="workspace-section learning-assets-section"><div className="workspace-section-head"><h3>{tr("Learning assets")} <span>{(workspace.lectures?.length||0)+(workspace.reverse_analyses?.length||0)}</span></h3></div>{!(workspace.lectures?.length||workspace.reverse_analyses?.length)&&<p className="workspace-empty">{tr("No learning assets linked yet. Link a lecture or image analysis to this project from its studio.")}</p>}{workspace.lectures?.length?<div className="asset-group"><b>{uiLanguage==="vi"?"Bài giảng":uiLanguage==="zh-TW"?"講座":"Lectures"}</b>{workspace.lectures.map((lecture:any)=><button className="asset-row" key={lecture.id} onClick={()=>{setWorkspaceId("");setFocusLectureId(lecture.id);setActive("Lecture listener");}}><Mic size={14}/><span><b>{lecture.title}</b><small>{lecture.chunk_count} {uiLanguage==="vi"?"đoạn":uiLanguage==="zh-TW"?"片段":"chunks"} · {lecture.language}{lecture.has_notes?` · ${uiLanguage==="vi"?"có ghi chú":uiLanguage==="zh-TW"?"已有筆記":"notes ready"}`:""}</small></span><ArrowRight size={14}/></button>)}</div>:null}{workspace.reverse_analyses?.length?<div className="asset-group"><b>{uiLanguage==="vi"?"Phân tích ảnh":uiLanguage==="zh-TW"?"影像分析":"Reverse engineering"}</b>{workspace.reverse_analyses.map((analysis:any)=><button className="asset-row" key={analysis.id} onClick={()=>{setWorkspaceId("");setFocusAnalysisId(analysis.id);setActive("Reverse engineering");}}><Camera size={14}/><span><b>{analysis.title}</b><small>{analysis.image_count} {uiLanguage==="vi"?"ảnh":uiLanguage==="zh-TW"?"張圖":"images"} · {analysis.mode}{analysis.has_result?` · ${uiLanguage==="vi"?"có hướng dẫn":uiLanguage==="zh-TW"?"已有指南":"guide ready"}`:""}</small></span><ArrowRight size={14}/></button>)}</div>:null}</div><div className="workspace-section"><h3>{tr("Workflow")} <span>{visibleSteps.filter((step:any)=>step.completed).length}/{visibleSteps.length} {tr("steps")} · {workspaceProgress}%</span></h3>{workspace.steps.length?(workflowMatchesLanguage?visibleSteps.map((step:any)=><div className="workflow-step" key={step.id}><input type="checkbox" checked={step.completed} onChange={async e=>{await api(`/projects/${workspaceId}/steps/${step.id}`,{method:"PATCH",body:JSON.stringify({completed:e.target.checked})});await refreshWorkspace()}}/><span><b>{step.position+1}. {step.title}</b><small><MathText text={step.description||""}/></small>{step.details?.objective&&<small><strong>{tr("Objective:")}</strong> {step.details.objective}</small>}{step.details?.requiredInput?.length>0&&<small><strong>{tr("Prepare:")}</strong> {step.details.requiredInput.join(" | ")}</small>}{step.details?.instructions?.length>0&&<ol className="step-instructions">{step.details.instructions.map((item:string,i:number)=><li key={i}><MathText text={item}/></li>)}</ol>}{step.details?.downloadLinks?.length>0&&<div className="step-download-links"><strong>{tr("Download links:")}</strong>{step.details.downloadLinks.map((link:any,i:number)=><a key={i} href={link.url} target="_blank" rel="noreferrer"><ExternalLink size={12}/> {link.name}</a>)}</div>}{step.details?.expectedResult&&<small><strong>{tr("Expected result:")}</strong> {step.details.expectedResult}</small>}{step.details?.checklist?.map((item:string,i:number)=><small key={`check-${i}`}><span aria-hidden="true">✓ </span>{item}</small>)}{step.details?.commonErrors?.map((item:{error:string;fix:string},i:number)=><small key={`error-${i}`}><strong>{tr("Common issue:")}</strong> {item.error} → {item.fix}</small>)}</span><CheckCircle2 size={15}/><div className="step-verifier"><input hidden type="file" accept="image/png,image/jpeg" ref={node=>{verifyFileRef.current[step.id]=node}} onChange={e=>{const file=e.target.files?.[0];if(file)verifyStep(step.id,file);e.target.value=""}}/><button className="secondary-button" disabled={busy||fileUploadsDisabled} title={fileUploadsDisabled?tr("File uploads are disabled on this deployment until malware scanning is configured."):undefined} onClick={()=>verifyFileRef.current[step.id]?.click()}>{tr("Verify screenshot")}</button>{step.latest_verification&&<div className="verification-result"><b>{tr(step.latest_verification.result.status)}</b><small>{step.latest_verification.result.summary}</small>{step.latest_verification.result.unmet?.map((item:string,i:number)=><small key={i}>{tr("Needs attention:")} {item}</small>)}<small>{tr("Image reviewed:")} {step.latest_verification.imageName} | {tr("Step not auto-completed")}</small></div>}</div></div>):<div className="workflow-action-empty"><p className="workspace-empty">{tr("This workflow is in another language.")} {analysisMatchesLanguage?tr("Regenerate the workflow to match the current interface language."):tr("Regenerate the analysis first, then create the workflow again.")} {uiLanguage==="vi"?"Dùng các nút thao tác ở thanh công cụ phía trên dự án.":uiLanguage==="zh-TW"?"請使用專案上方的工具列按鈕。":"Use the action buttons in the project toolbar above."}</p></div>):<div className="workflow-action-empty"><p className="workspace-empty">{uiLanguage==="vi"?"Hãy phân tích bài tập trước, sau đó tạo quy trình từng bước.":uiLanguage==="zh-TW"?"請先分析作業，再產生逐步工作流程。":"Analyze the assignment first, then generate a step-by-step workflow."}{analysisMatchesLanguage?" "+(uiLanguage==="vi"?"Đề bài đã được phân tích — dùng nút Tạo quy trình ở thanh công cụ phía trên để tạo các bước kèm hướng dẫn chi tiết.":uiLanguage==="zh-TW"?"已完成作業分析 — 請使用上方工具列的產生流程按鈕建立附詳細指示的步驟。":"Assignment analyzed — use the Generate workflow button in the toolbar above to create detailed step-by-step instructions."):""}</p></div>}</div><div className="workspace-section"><h3>{tr("Project assistant")} <span>{workspace.messages.length} {tr("messages")}</span></h3><div className="chat-history">{workspace.messages.filter((m:any)=>m.language===uiLanguage).slice(-8).map((m:any)=><div className={`chat-message ${m.role}`} key={m.id}><b>{m.role==="user"?tr("You"):"MAPSTEPS AI"}</b><p><MathText text={m.content}/></p></div>)}</div><div className="chat-compose"><input className="text-input" value={chatMessage} onChange={e=>setChatMessage(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!busy)void sendChat();}} placeholder={tr("Ask about this assignment...")}/><button className="primary-button" disabled={busy||!chatMessage.trim()} onClick={sendChat}><Send size={15}/></button></div></div></>}</div></div>}
    {showCreate && <div className="modal-backdrop" onMouseDown={e => { if(e.target === e.currentTarget) setShowCreate(false); }}><div className="modal"><div className="modal-head"><div><div className="modal-kicker"><Sparkles size={14}/> {tr("NEW WORKSPACE")}</div><h2>{tr("Start with your assignment")}</h2><p>{tr("Share what you need to do. You can fill in the rest later.")}</p></div><button className="icon-button" onClick={() => setShowCreate(false)}><X size={18}/></button></div><label className="field-label">{tr("PROJECT NAME")} <span>{tr("OPTIONAL")}</span></label><input className="text-input" value={title} onChange={e => setTitle(e.target.value)} placeholder={tr("e.g. NDVI analysis - Taoyuan")}/><label className="field-label">{tr("ASSIGNMENT BRIEF")} <span>{tr("OPTIONAL")}</span></label><textarea className="text-input brief-input" value={assignment} onChange={e => setAssignment(e.target.value)} placeholder={tr("Paste your assignment or describe what you need to accomplish...")}/><div className="modal-row"><div className="field-wrap"><label className="field-label">{tr("SOFTWARE")}</label><select value={software} onChange={e => setSoftware(e.target.value)} className="text-input"><option>{tr("AI auto-detect")}</option><option>ArcGIS Pro</option><option>QGIS</option><option>AutoCAD</option><option>Revit</option><option>Excel</option><option>Python</option><option>Other</option></select></div><div className="field-wrap"><label className="field-label">{tr("REFERENCE FILES")}</label><button className="upload-button" disabled={busy||fileUploadsDisabled} onClick={() => fileRef.current?.click()}><Upload size={15}/>{fileUploadsDisabled ? tr("Uploads disabled") : files.length ? tr("{n} file(s) selected").replace("{n}", String(files.length)) : tr("Choose files")}<span>{tr("PDF, DOCX, image")}</span></button><input ref={fileRef} type="file" hidden disabled={fileUploadsDisabled} multiple accept=".pdf,.doc,.docx,.txt,.xlsx,.png,.jpg,.jpeg,.heic" onChange={e => setFiles(Array.from(e.target.files || []))}/></div></div>{files.length > 0 && <div className="file-list">{files.map(f => <span key={f.name}><FileText size={13}/>{f.name}</span>)}</div>}<div className="modal-note"><CircleHelp size={14}/>{fileUploadsDisabled ? tr("File uploads are disabled on this deployment until malware scanning is configured.") : signedIn ? tr("Files are uploaded privately. Text extraction supports PDF, DOC/DOCX, XLSX and TXT; OCR for images is user-triggered and provider-dependent.") : tr("Sign in is required to save projects and upload files.")}</div><div className="modal-actions"><button className="secondary-button" onClick={() => setShowCreate(false)}>{tr("Cancel")}</button><button className="primary-button" disabled={busy} onClick={createProject}><Plus size={16}/> {busy?tr("Saving..."):tr("Create project")}</button></div></div></div>}
  </div>;
}
