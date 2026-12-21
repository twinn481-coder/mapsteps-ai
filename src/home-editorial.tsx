import { ArrowRight, ArrowUpRight } from "lucide-react";
import { tx, type UiLang } from "./learning-utils";

export type HomeProject = { id: string; title: string; app: string; updatedAt: string; progress: number; color?: string };

type Props = {
  language: UiLang;
  signedIn: boolean;
  userName: string;
  projects: HomeProject[];
  isStaticPreview: boolean;
  onNewProject: () => void;
  onOpenProject: (id: string) => void;
  onNavigate: (name: string) => void;
};

function StarEmblem({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z" />
    </svg>
  );
}

function CartographicPlate() {
  return (
    <svg className="hr-plate-svg" viewBox="0 0 520 640" role="img" aria-label="Illustrative topographic and vegetation-index cartographic plate">
      <defs>
        <pattern id="hr-grid" width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M36 0H0V36" fill="none" stroke="#ffffff" strokeOpacity="0.065" strokeWidth="0.7" />
        </pattern>
        <linearGradient id="hr-terrain" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0e110e" />
          <stop offset="0.55" stopColor="#141814" />
          <stop offset="1" stopColor="#090b09" />
        </linearGradient>
      </defs>
      <rect width="520" height="640" fill="#080908" />
      <rect width="520" height="640" fill="url(#hr-grid)" />
      <g transform="translate(26 64)">
        <rect width="468" height="404" rx="2" fill="url(#hr-terrain)" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1" />
        <rect width="468" height="404" rx="2" fill="url(#hr-grid)" />
        {/* Concentric radar sweep arcs */}
        <g fill="none" stroke="#d0e4a8" strokeOpacity="0.14" strokeWidth="0.9">
          <circle cx="234" cy="202" r="78" />
          <circle cx="234" cy="202" r="144" strokeDasharray="3 5" />
          <circle cx="234" cy="202" r="206" strokeOpacity="0.08" />
        </g>
        {/* Wireframe elevation contours */}
        <g fill="none" stroke="#8a8d8a" strokeOpacity="0.45" strokeWidth="1">
          <path d="M-10 352 C60 310 96 326 136 284 S222 238 268 260 352 300 478 220" />
          <path d="M-10 310 C50 272 92 292 132 250 S218 204 270 226 356 264 478 184" />
          <path d="M-10 268 C44 236 90 254 128 216 S214 170 274 192 360 230 478 148" />
          <path d="M-10 226 C40 198 86 214 126 182 S212 132 278 158 364 194 478 110" />
          <path d="M-10 184 C38 162 84 176 124 146 S214 96 282 122 368 158 478 72" />
          <path d="M-10 142 C42 124 84 136 124 108 S218 60 286 86 372 122 478 36" />
          <path d="M52 404 C88 348 130 346 162 312 S246 282 292 310 384 332 478 282" />
          <path d="M110 404 C140 368 174 362 206 334 S272 316 318 340 402 356 478 320" />
          <path d="M190 404 C214 376 244 374 272 356 S324 350 358 366 420 374 478 354" />
        </g>
        {/* Tactical hydrological vector corridor */}
        <path d="M-8 208 C58 196 92 160 142 168 S228 132 280 154 350 134 478 96" fill="none" stroke="#d0e4a8" strokeOpacity="0.22" strokeWidth="7" strokeLinecap="round" />
        <path d="M-8 208 C58 196 92 160 142 168 S228 132 280 154 350 134 478 96" fill="none" stroke="#d0e4a8" strokeOpacity="0.88" strokeWidth="1.5" strokeLinecap="round" />
        {/* AOI target polygon & reticle */}
        <path d="M282 230 L358 216 L398 264 L378 330 L306 342 L268 290 Z" fill="#d0e4a8" fillOpacity="0.06" stroke="#d0e4a8" strokeWidth="1.6" strokeDasharray="6 4" />
        <circle cx="332" cy="278" r="4" fill="#d0e4a8" />
        <circle cx="332" cy="278" r="18" fill="none" stroke="#d0e4a8" strokeOpacity="0.7" strokeWidth="1" />
        <path d="M332 248v-10m0 80v-10m-40-30h10m60 0h10" stroke="#d0e4a8" strokeWidth="1.1" />
        {/* Scale bar */}
        <g transform="translate(20 370)" fill="#f4f5f3">
          <rect x="0" y="0" width="36" height="4" fill="#d0e4a8" />
          <rect x="36" y="0" width="36" height="4" fill="#ffffff" fillOpacity="0.2" />
          <rect x="72" y="0" width="36" height="4" fill="#d0e4a8" />
          <text x="0" y="18" fontSize="9" fontFamily="'JetBrains Mono',monospace" fill="#8a8d8a">0</text>
          <text x="56" y="18" fontSize="9" fontFamily="'JetBrains Mono',monospace" fill="#8a8d8a">2 KM</text>
        </g>
        {/* North marker */}
        <g transform="translate(432 22)" stroke="#d0e4a8" fill="#d0e4a8">
          <path d="M0 20 L8 0 L16 20 L8 14 Z" fillOpacity="0.9" />
          <text x="8" y="34" fontSize="9.5" fontFamily="'JetBrains Mono',monospace" textAnchor="middle" stroke="none">N</text>
        </g>
      </g>
      <g transform="translate(26 64)" fill="#f4f5f3" fontFamily="'JetBrains Mono',monospace">
        <text x="0" y="-32" fontSize="10.5" fontWeight="600" letterSpacing="1.2">[// PLATE 01 · TAOYUAN SHEET]</text>
        <text x="468" y="-32" fontSize="10" textAnchor="end" fill="#d0e4a8">[EPSG:4326/]</text>
        <text x="0" y="-13" fontSize="9.5" fill="#7a7d7a">24°57′N 121°13′E · SENTINEL-2 / LANDSAT COMPOSITE</text>
        <text x="0" y="432" fontSize="9" fill="#7a7d7a">ILLUSTRATIVE CARTOGRAPHIC PLATE · NOT PROJECT DATA</text>
      </g>
      <g transform="translate(26 532)" fontFamily="'JetBrains Mono',monospace">
        <text x="0" y="0" fontSize="9.5" fontWeight="500" letterSpacing="1" fill="#8a8d8a">[ELEVATION PROFILE · TRANSECT A–A′]</text>
        <path d="M0 64 L0 47 C34 45 42 24 76 28 S118 53 152 45 196 14 234 22 276 51 310 41 356 20 392 32 432 55 464 47 L468 70 L0 70 Z" fill="#d0e4a8" fillOpacity="0.1" />
        <path d="M0 47 C34 45 42 24 76 28 S118 53 152 45 196 14 234 22 276 51 310 41 356 20 392 32 432 55 464 47 468 47" fill="none" stroke="#d0e4a8" strokeWidth="1.6" />
        <path d="M0 70h468" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1" />
        <g fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.8">
          <path d="M0 18h468M0 34h468M0 50h468M0 65h468" strokeDasharray="2 5" />
        </g>
      </g>
    </svg>
  );
}

function WaveformPreview() {
  const bars = [18, 32, 26, 54, 44, 70, 38, 82, 62, 96, 46, 74, 34, 88, 52, 66, 28, 58, 40, 76, 48, 90, 42, 68, 30, 56, 22, 44, 36, 62, 26, 50, 30, 72, 46, 84, 36, 64, 24, 48, 20, 40, 28, 54, 34, 66, 30, 58, 24, 44];
  return (
    <svg className="hr-wave-svg" viewBox="0 0 520 170" role="img" aria-label="Waveform studio preview">
      <line x1="0" y1="88" x2="520" y2="88" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1" />
      {bars.map((value, index) => {
        const x = 8 + index * 10.1;
        return <rect key={index} x={x} y={88 - value / 2} width="4.5" height={value} rx="1" fill={index % 6 === 0 ? "#d0e4a8" : "#4b5049"} opacity={index % 3 === 0 ? 0.95 : 0.72} />;
      })}
      <g fill="#7a7d7a" fontFamily="'JetBrains Mono',monospace" fontSize="10">
        <text x="0" y="152">[00:00]</text>
        <text x="260" y="152" textAnchor="middle">[00:20]</text>
        <text x="520" y="152" textAnchor="end">[00:40]</text>
      </g>
    </svg>
  );
}

function ReversePreview() {
  return (
    <svg className="hr-reverse-svg" viewBox="0 0 520 210" role="img" aria-label="Before and after reverse-engineering studio preview">
      <rect x="6" y="10" width="202" height="162" rx="2" fill="#111211" stroke="#ffffff" strokeOpacity="0.12" />
      <rect x="24" y="28" width="166" height="104" rx="2" fill="#080908" stroke="#ffffff" strokeOpacity="0.08" />
      <g fill="none" stroke="#8a8d8a" strokeOpacity="0.55" strokeWidth="1">
        <path d="M34 118 C64 94 80 106 100 82 S144 62 180 74" />
        <path d="M34 100 C62 82 86 90 106 70 S146 46 180 58" />
        <path d="M34 82 C64 68 88 72 110 56 S148 36 180 44" />
      </g>
      <rect x="88" y="56" width="70" height="46" rx="1" fill="#d0e4a8" fillOpacity="0.08" stroke="#d0e4a8" strokeWidth="1.6" strokeDasharray="5 3" />
      <circle cx="123" cy="79" r="3" fill="#d0e4a8" />
      <text x="24" y="154" fontFamily="'JetBrains Mono',monospace" fontSize="9.5" fill="#9ea19e">SOURCE IMAGE &amp; ROI</text>
      <path d="M222 92h56" stroke="#d0e4a8" strokeOpacity="0.7" strokeWidth="1.4" />
      <path d="M272 86l7 6-7 6" fill="none" stroke="#d0e4a8" strokeOpacity="0.9" strokeWidth="1.4" />
      <rect x="300" y="10" width="214" height="162" rx="2" fill="#111211" stroke="#ffffff" strokeOpacity="0.12" />
      <g fontFamily="'JetBrains Mono',monospace" fontSize="9.5" fill="#f4f5f3">
        <text x="320" y="38" fontWeight="600" fill="#d0e4a8">[// RECONSTRUCTION]</text>
        <rect x="320" y="58" width="18" height="18" rx="1" fill="#d0e4a8" /><text x="329" y="71" textAnchor="middle" fill="#060606" fontWeight="700">1</text>
        <rect x="348" y="61" width="112" height="5" rx="1" fill="#f4f5f3" fillOpacity="0.65" />
        <rect x="348" y="72" width="76" height="3.5" rx="1" fill="#8a8d8a" fillOpacity="0.45" />
        <rect x="320" y="92" width="18" height="18" rx="1" fill="#232623" stroke="#d0e4a8" strokeOpacity="0.5" /><text x="329" y="105" textAnchor="middle" fill="#d0e4a8">2</text>
        <rect x="348" y="95" width="134" height="5" rx="1" fill="#f4f5f3" fillOpacity="0.65" />
        <rect x="348" y="106" width="88" height="3.5" rx="1" fill="#8a8d8a" fillOpacity="0.45" />
        <rect x="320" y="126" width="18" height="18" rx="1" fill="#232623" stroke="#d0e4a8" strokeOpacity="0.5" /><text x="329" y="139" textAnchor="middle" fill="#d0e4a8">3</text>
        <rect x="348" y="129" width="98" height="5" rx="1" fill="#f4f5f3" fillOpacity="0.65" />
        <rect x="348" y="140" width="122" height="3.5" rx="1" fill="#8a8d8a" fillOpacity="0.45" />
      </g>
      <text x="6" y="198" fontFamily="'JetBrains Mono',monospace" fontSize="9.5" fill="#7a7d7a">PREPARE → EXECUTE → FINISH · CONFIDENCE INDEXED</text>
    </svg>
  );
}

export function HomeEditorial({ language, signedIn, userName, projects, isStaticPreview, onNewProject, onOpenProject, onNavigate }: Props) {
  const t = (vi: string, en: string, zh: string) => tx(language, vi, en, zh);
  const headlineLead = t("Phân tích không gian,", "Spatial analysis,", "從作業到地圖的");
  const headlineTail = t("từ đề bài đến bản đồ", "from brief to map", "空間分析系統");
  const lead = t(
    "Một không gian kỹ thuật địa lý chính xác và có phương pháp: đọc kỹ đề bài, dựng quy trình có thể kiểm chứng, nghe lại bài giảng thành ghi chú và tái tạo cấu trúc của thành phẩm bản đồ.",
    "A precision geospatial learning workspace: read the brief closely, build a verifiable workflow, turn lectures into timestamped notes and reconstruct how a finished map was engineered.",
    "精準且具系統性的地理空間學習工作區：細讀作業、建立可驗證的流程、把講座整理成含時間戳筆記，並重建成品地圖的製作方法。",
  );
  const statusLine = !signedIn
    ? t("Đăng nhập để tải dự án", "Sign in to load your projects", "登入以載入專案")
    : isStaticPreview
      ? t("Bản xem trước chỉ đọc", "Public read-only preview", "公開唯讀預覽")
      : t(`Xin chào, ${userName}`, `Hello, ${userName}`, `您好，${userName}`);
  const dateLocale = language === "vi" ? "vi-VN" : language === "zh-TW" ? "zh-TW" : "en-GB";
  const formatDate = (iso: string) => { try { return new Date(iso).toLocaleDateString(dateLocale, { day: "2-digit", month: "short", year: "numeric" }); } catch { return ""; } };
  const year = new Date().getFullYear();

  return (
    <div className="hr-home">
      <header className="hr-masthead">
        <div className="ax-masthead-left">
          <span className="ax-star-btn"><StarEmblem size={15} /></span>
          {!isStaticPreview && (
            <button className="btn ax-cta-split btn-small" onClick={onNewProject}>
              <span className="ax-cta-split-label">{t("Dự án mới", "New project", "新專案")}</span>
              <span className="ax-cta-split-box" aria-hidden="true">»</span>
            </button>
          )}
        </div>
        <div className="hr-masthead-brand">
          <StarEmblem size={14} />
          <span className="hr-logo">MAPSTEPS</span>
          <span className="hr-logo-sub">{t("Không gian học địa lý", "Geospatial learning workspace", "地理空間學習工作區")}</span>
        </div>
        <nav className="hr-masthead-nav" aria-label={t("Điều hướng trang chủ", "Homepage sections", "首頁區塊")}>
          <a href="#hr-platform">{t("Nền tảng", "Platform", "平台")}</a>
          <a href="#hr-tools">{t("Công cụ học", "Learning tools", "學習工具")}</a>
          <a href="#hr-workspace">{t("Không gian AI", "AI workspace", "AI 工作區")}</a>
          <a href="#hr-ecosystem">{t("Hệ sinh thái", "Ecosystem", "生態系")}</a>
        </nav>
      </header>

      <section className="hr-hero" aria-labelledby="hr-hero-title">
        <div className="ax-radar-rings" aria-hidden="true" />
        <span className="ax-crosshair-left" aria-hidden="true">+</span>
        <span className="ax-crosshair-right" aria-hidden="true">+</span>
        <div className="hr-hero-copy">
          <p className="hr-kicker">[// {t("Học địa lý qua những dự án thật", "Learning geography through real projects", "透過真實專案學習地理")}]</p>
          <h1 id="hr-hero-title">
            {headlineLead} <span className="ax-split-dim">{headlineTail}</span>
          </h1>
          <p className="hr-lead">{lead}</p>
          <div className="hr-hero-actions">
            {!isStaticPreview && (
              <button className="btn ax-cta-split" onClick={onNewProject}>
                <span className="ax-cta-split-label">{t("Bắt đầu dự án", "Start a project", "開始專案")}</span>
                <span className="ax-cta-split-box" aria-hidden="true">»</span>
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => onNavigate("Lecture listener")}>{t("Mở studio bài giảng", "Open lecture studio", "開啟講座工作室")} <ArrowUpRight size={14} /></button>
          </div>
          <div className="ax-telemetry-stack" aria-hidden="true">
            <span>[// CALIBRATION]</span>
            <span>[EPSG:4326 · NDVI/]</span>
            <span>[GIS · CAD · PYTHON]</span>
          </div>
          <p className="hr-hero-status"><span className={`status-dot ${signedIn ? "" : "idle"}`} />{statusLine}{signedIn && !isStaticPreview ? ` · ${projects.length} ${t("dự án đã lưu", "saved projects", "個已儲存專案")}` : ""}</p>
        </div>
        <figure className="hr-hero-visual">
          <div className="hr-visual-frame"><CartographicPlate /></div>
          <figcaption>{t("Bản đồ minh họa kỹ thuật · không phải dữ liệu dự án", "Illustrative cartographic plate · not project data", "示意性地圖圖版 · 非專案資料")}</figcaption>
          <div className="hr-float-card" aria-hidden="true">
            <span>[// {t("Bản đồ minh họa", "Illustrative plate", "示意圖版")}]</span>
            <b>NDVI · Taoyuan sheet</b>
            <small>{t("Viễn thám & bản đồ học", "Remote sensing & cartography", "遙測與地圖學")}</small>
          </div>
        </figure>
      </section>

      <section className="hr-ways" aria-label={t("Bốn cách bắt đầu", "Four ways to begin", "四種開始方式")}>
        <div className="hr-ways-inner">
          <div className="hr-ways-head">
            <p className="hr-kicker">[// {t("Bạn muốn bắt đầu từ đâu?", "Where would you like to begin?", "您想從哪裡開始？")}]</p>
          </div>
          <div className="hr-ways-grid">
            <button className="hr-way" onClick={() => onNavigate("AI assistant")}>
              <span className="hr-way-no">[// 01]</span>
              <span className="hr-way-copy"><b>{t("Hiểu đề bài", "Understand the brief", "理解作業")}</b><small>{t("Đọc yêu cầu, dữ liệu cần có và những phần còn thiếu trước khi bắt tay làm.", "See the requirements, needed data and gaps before you start.", "開始前先釐清要求、所需資料與缺漏。")}</small></span>
              <ArrowUpRight size={16} />
            </button>
            <button className="hr-way" onClick={() => onNavigate("My projects")}>
              <span className="hr-way-no">[// 02]</span>
              <span className="hr-way-copy"><b>{t("Làm theo quy trình", "Follow a workflow", "依流程實作")}</b><small>{t("Từng bước thao tác chi tiết, có kiểm tra và nguồn dữ liệu chính thức.", "Detailed steps with checkpoints and official data sources.", "逐步操作，附檢查點與官方資料來源。")}</small></span>
              <ArrowUpRight size={16} />
            </button>
            <button className="hr-way" onClick={() => onNavigate("Lecture listener")}>
              <span className="hr-way-no">[// 03]</span>
              <span className="hr-way-copy"><b>{t("Thính phòng bài giảng", "Lecture listening studio", "講座錄音工作室")}</b><small>{t("Ghi âm chia đoạn, transcript có mốc thời gian, ghi chú và hỏi đáp.", "Chunked recording, timestamped transcript, study notes and Q&A.", "分段錄音、含時間戳逐字稿、筆記與問答。")}</small></span>
              <ArrowUpRight size={16} />
            </button>
            <button className="hr-way" onClick={() => onNavigate("Reverse engineering")}>
              <span className="hr-way-no">[// 04]</span>
              <span className="hr-way-copy"><b>{t("Phòng phân tích hình ảnh", "Image reverse studio", "影像逆向工作室")}</b><small>{t("Đánh dấu vùng trên ảnh thành phẩm và nhận hướng dẫn tái tạo ba giai đoạn.", "Mark regions on a finished image and get a three-phase guide.", "在成品圖上標記區域，取得三階段重建指南。")}</small></span>
              <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </section>

      <section className="hr-platform" id="hr-platform">
        <div className="hr-section-head">
          <div>
            <p className="hr-kicker">[// {t("Nền tảng", "Platform", "平台")}]</p>
            <h2>{t("Không phải một khung chat.", "Not a chat box.", "不是聊天框，")} <span className="ax-split-dim">{t("Một cách học có chiều sâu.", "A considered way to learn.", "而是一種有深度的學習方式。")}</span></h2>
          </div>
          <p className="hr-section-aside">{t("MAPSTEPS được xây quanh ba câu hỏi quen thuộc của người học địa lý: đề bài muốn gì, dữ liệu nào đáng tin, và làm sao để người khác kiểm tra lại được.", "MAPSTEPS is built around three familiar questions for geography learners: what the brief asks, which data is trustworthy, and how someone else can verify your steps.", "MAPSTEPS 圍繞地理學習者常見的三個問題：題目要求什麼、哪些資料可信，以及他人如何驗證你的步驟。")}</p>
        </div>
        <div className="hr-platform-grid">
          <div className="hr-platform-note">
            <p className="hr-quote">{t("“Mỗi bước đi đều để lại dấu vết để bạn hiểu, làm lại và giải thích được.”", "“Every step leaves a trace so you can understand it, repeat it and explain it.”", "「每一步都留下線索，讓你理解、重做並說得清楚。」")}</p>
            <dl className="hr-facts">
              <div><dt>{t("Ngôn ngữ", "Language", "語言")}</dt><dd>English · Tiếng Việt · 中文（繁體）</dd></div>
              <div><dt>{t("Tài liệu", "Documents", "文件")}</dt><dd>PDF · DOCX · XLSX · TXT · {t("Ảnh", "Images", "圖片")}</dd></div>
              <div><dt>{t("Nguyên tắc", "Principle", "原則")}</dt><dd>{t("Dẫn nguồn, nói rõ giới hạn, không bịa.", "Cite sources, state limits, never invent.", "標註來源、說明限制、絕不捏造。")}</dd></div>
            </dl>
          </div>
          <div className="hr-platform-blocks">
            <article className="hr-block">
              <span className="hr-block-no">[// 01]</span>
              <h3>{t("Đọc đề bài có bằng chứng", "Read the brief with evidence", "有依據地解析作業")}</h3>
              <p>{t("Yêu cầu và phần còn thiếu được đối chiếu với tệp bài tập, tài liệu tham khảo và câu hỏi của bạn. Mỗi nhận định phân biệt rõ điều đề bài nói trực tiếp và điều AI suy luận.", "Requirements and gaps are checked against your assignment files, references and questions. Each claim separates what the brief states directly from what the AI infers.", "要求與缺漏會對照作業檔案、參考文件與問題；每項判斷皆區分題目明示與 AI 推論。")}</p>
            </article>
            <article className="hr-block">
              <span className="hr-block-no">[// 02]</span>
              <h3>{t("Quy trình chi tiết, có kiểm tra", "Detailed workflows with checkpoints", "附檢查點的詳細流程")}</h3>
              <p>{t("Mỗi bước có mục tiêu, thao tác cụ thể, thông số, kết quả mong đợi và lỗi thường gặp. Link tải dữ liệu chỉ lấy từ các cổng chính thức như USGS, Copernicus, NASA Earthdata, OpenTopography hoặc data.gov.tw.", "Every step includes an objective, concrete actions, parameters, expected output and common errors. Download links come only from official portals such as USGS, Copernicus, NASA Earthdata, OpenTopography or data.gov.tw.", "每一步包含目標、具體操作、參數、預期結果與常見錯誤；下載連結僅取自 USGS、Copernicus、NASA Earthdata、OpenTopography 或 data.gov.tw 等官方入口。")}</p>
            </article>
            <article className="hr-block">
              <span className="hr-block-no">[// 03]</span>
              <h3>{t("Một ngôn ngữ xuyên suốt", "One language throughout", "全程單一語言")}</h3>
              <p>{t("Giao diện và nội dung AI dùng chung một lựa chọn ngôn ngữ. Khi đổi ngôn ngữ, nội dung cũ khác ngôn ngữ được ẩn và có nút tạo lại thay vì trộn hai thứ tiếng trên cùng một trang.", "Interface and AI output share one language. When you switch language, old content in another language is hidden with a regenerate action instead of mixing languages on one page.", "介面與 AI 內容共用同一語言選擇；切換語言時，其他語言的舊內容會隱藏並提供重新產生按鈕，避免同頁混用語言。")}</p>
            </article>
            <article className="hr-block">
              <span className="hr-block-no">[// 04]</span>
              <h3>{t("Workspace là nơi lưu giữ", "The workspace remembers", "工作區為核心")}</h3>
              <p>{t("Dự án lưu đề bài, tài liệu, bản ghi bài giảng, ghi chú, ảnh thành phẩm và hướng dẫn tái tạo. Quay lại bất cứ lúc nào để hỏi AI ngay trên dữ liệu đã lưu của dự án đó.", "Each project stores the brief, documents, lecture recordings, notes, product images and reconstruction guides. Return anytime and ask the AI on that saved project data.", "每個專案儲存題目、文件、講座錄音、筆記、成品圖與重建指南，日後可直接針對已儲存資料詢問 AI。")}</p>
            </article>
          </div>
        </div>
      </section>

      <section className="hr-tools" id="hr-tools">
        <div className="hr-section-head">
          <div>
            <p className="hr-kicker">[// {t("Công cụ học tập", "Learning tools", "學習工具")}]</p>
            <h2>{t("Ba phòng làm việc,", "Three studios,", "三個工作室，")} <span className="ax-split-dim">{t("ba nhịp học khác nhau.", "three distinct rhythms of learning.", "三種不同的學習節奏。")}</span></h2>
          </div>
        </div>

        <article className="hr-tool hr-tool-lecture">
          <div className="hr-tool-copy">
            <div className="hr-tool-index"><span>01</span>{t("Phòng nghe bài giảng", "Lecture listening room", "講座聆聽室")}</div>
            <h3>{t("AI Lecture Listener", "AI Lecture Listener", "AI 講座聆聽")}</h3>
            <p>{t("Ghi âm bài giảng dài mà không bị giới hạn ngắn tùy tiện: mỗi 40 giây tự tạo một đoạn, lưu tạm vào thiết bị khi mất mạng và tự tải lại khi có kết nối. Transcript hiện dần theo từng đoạn kèm mốc thời gian; đoạn không nhận diện được được đánh dấu rõ.", "Record long lectures without artificial short caps: every 40 seconds becomes a chunk, saved on your device when offline and retried when connected. Transcripts appear progressively with timestamps; audio that cannot be recognized is clearly marked.", "錄製長講座不受任意短時長限制：每 40 秒自動分段，離線時暫存於裝置，恢復連線後重試；逐字稿逐步顯示並附時間戳，無法辨識的片段會清楚標示。")}</p>
            <ul className="hr-feature-list">
              <li>{t("Ghi âm, tạm dừng, tiếp tục, dừng và lưu", "Record, pause, resume, stop and save", "錄音、暫停、繼續、停止儲存")}</li>
              <li>{t("Nhận diện Tiếng Việt, 繁體中文, 简体中文 và English", "Recognition for Vietnamese, Traditional Chinese, Simplified Chinese and English", "支援越南語、繁體中文、簡體中文與英文")}</li>
              <li>{t("Bảy chế độ học: transcript, ghi chú, ý chính, thuật ngữ, công thức, bài tập, ôn thi", "Seven study modes: transcript, notes, key points, terms, formulas, assignments, exam prep", "七種學習模式：逐字稿、筆記、重點、術語、公式、作業、考試準備")}</li>
              <li>{t("Hỏi đáp dựa trên transcript kèm mốc thời gian", "Q&A grounded in the transcript with timestamps", "依據逐字稿問答並標註時間戳")}</li>
            </ul>
            <button className="btn ax-cta-split" onClick={() => onNavigate("Lecture listener")}>
              <span className="ax-cta-split-label">{t("Mở studio bài giảng", "Open lecture studio", "開啟講座工作室")}</span>
              <span className="ax-cta-split-box" aria-hidden="true">»</span>
            </button>
          </div>
          <div className="hr-tool-visual hr-visual-sage">
            <div className="hr-visual-copy"><span>[// {t("Xem trước giao diện", "Interface preview", "介面預覽")}]</span><small>[40S CHUNKS · 16 KHZ/]</small></div>
            <WaveformPreview />
            <div className="hr-visual-lines">
              <div><span>00:00</span><p>{t("Đoạn ghi đầu tiên đang được nhận diện...", "First chunk is being transcribed...", "第一段錄音正在轉錄...")}</p></div>
              <div><span>00:40</span><p>{t("Transcript hiện dần theo từng đoạn, không chờ hết bài.", "Transcript appears chunk by chunk without waiting for the whole lecture.", "逐字稿隨片段逐步顯示，不必等整場結束。")}</p></div>
            </div>
          </div>
        </article>

        <article className="hr-tool hr-tool-reverse">
          <div className="hr-tool-visual hr-visual-cream">
            <div className="hr-visual-copy"><span>[// {t("Xem trước giao diện", "Interface preview", "介面預覽")}]</span><small>[PNG · JPG · WEBP/]</small></div>
            <ReversePreview />
          </div>
          <div className="hr-tool-copy">
            <div className="hr-tool-index"><span>02</span>{t("Phòng phân tích hình ảnh", "Image reverse studio", "影像逆向工作室")}</div>
            <h3>{t("AI Project Reverse Engineering", "AI Project Reverse Engineering", "AI 專案逆向工程")}</h3>
            <p>{t("Ảnh thành phẩm nằm ở trung tâm. Bạn tải nhiều ảnh hoặc chụp từ camera, phóng to và khoanh vùng chú giải, thang màu hay chi tiết cần hiểu. AI mô tả điều nhìn thấy, tách rõ giả định và giới hạn, rồi dựng hướng dẫn tái tạo ba giai đoạn.", "The finished image stays at the centre. Upload several images or shoot from the camera, zoom in and outline the legend, colour ramp or detail you need explained. The AI separates direct observation from assumptions and limits, then builds a three-phase reconstruction guide.", "以成品圖片為核心：可上傳多張圖片或使用相機拍攝、放大並圈選圖例、色帶或需理解的細節；AI 區分直接觀察、假設與限制，再建立三階段重建指南。")}</p>
            <ul className="hr-feature-list">
              <li>{t("Vùng đánh dấu tùy chọn với nhãn tự sửa", "Optional marked regions with editable labels", "可選標記區域並自訂標籤")}</li>
              <li>{t("Năm chế độ: Người mới, Trung cấp, Nâng cao, Học thuật, Thực hành", "Five modes: Beginner, Intermediate, Advanced, Academic, Practical", "五種模式：初學、中級、進階、學術、實務")}</li>
              <li>{t("Chuẩn bị → Thực hiện → Hoàn thiện, kèm mức độ chắc chắn", "Prepare → Execute → Finish, with confidence levels", "準備 → 執行 → 完成，並附信心程度")}</li>
              <li>{t("Lớp chỉ dẫn thị giác vẽ trực tiếp trên ảnh tham chiếu", "Visual guidance layer drawn directly on the reference image", "直接在參考圖上繪製視覺指引圖層")}</li>
            </ul>
            <button className="btn ax-cta-split" onClick={() => onNavigate("Reverse engineering")}>
              <span className="ax-cta-split-label">{t("Mở studio ảnh thành phẩm", "Open image studio", "開啟影像工作室")}</span>
              <span className="ax-cta-split-box" aria-hidden="true">»</span>
            </button>
          </div>
        </article>

        <article className="hr-copilot">
          <div className="hr-copilot-copy">
            <div className="hr-tool-index"><span>03</span>{t("Trợ lý dự án", "Project copilot", "專案助理")}</div>
            <h3>{t("Hỏi AI ngay trên tài liệu của dự án", "Ask AI on the documents saved in your project", "直接針對專案已儲存文件詢問 AI")}</h3>
            <p>{t("Tài liệu PDF, DOCX, XLSX, TXT và ghi chú bài giảng được trích xuất, lập chỉ mục và dùng làm ngữ cảnh trả lời. Câu trả lời dẫn đoạn tài liệu hỗ trợ và nói rõ khi thông tin còn thiếu.", "PDF, DOCX, XLSX, TXT documents and lecture notes are extracted, indexed and used as answer context. Answers cite supporting passages and clearly state when information is missing.", "PDF、DOCX、XLSX、TXT 文件與講座筆記會被擷取、建立索引並作為回答依據；答案會標註支持段落，並在資訊不足時明確說明。")}</p>
            <button className="btn btn-secondary" onClick={() => onNavigate("AI assistant")}>{t("Mở trợ lý dự án", "Open project copilot", "開啟專案助理")} <ArrowUpRight size={14} /></button>
          </div>
          <ol className="hr-copilot-steps">
            <li><span>01</span>{t("Tải đề bài và tài liệu", "Upload the brief and files", "上傳題目與文件")}</li>
            <li><span>02</span>{t("Phân tích và tạo quy trình", "Analyze and build a workflow", "分析並建立流程")}</li>
            <li><span>03</span>{t("Đặt câu hỏi trên dữ liệu đã lưu", "Ask on saved project data", "針對已儲存資料提問")}</li>
          </ol>
        </article>
      </section>

      <section className="hr-workspace" id="hr-workspace">
        <div className="hr-workspace-inner">
          <div className="hr-workspace-copy">
            <p className="hr-kicker light">[// {t("Không gian AI", "AI workspace", "AI 工作區")}]</p>
            <h2>{t("Một bàn nghiên cứu", "A research desk", "記住您整段")} <span className="ax-split-dim">{t("nhớ toàn bộ quá trình học.", "that remembers your coursework.", "學習歷程的研究桌。")}</span></h2>
            <p>{t("Mỗi môn học hoặc dự án là một không gian riêng: bài giảng đã ghi âm, transcript, ghi chú, ảnh thành phẩm, hướng dẫn tái tạo, tài liệu bài tập và tiến độ từng bước được giữ cùng nhau. Khi quay lại, bạn hỏi tiếp AI trên chính dữ liệu đã lưu đó.", "Every subject or project is its own space: recorded lectures, transcripts, notes, finished images, reconstruction guides, assignment files and step progress stay together. When you return, you keep asking the AI on that saved data.", "每個科目或專案都是獨立空間：已錄製講座、逐字稿、筆記、成品圖、重建指南、作業文件與各步進度集中保存；回來時可直接針對已儲存資料繼續詢問 AI。")}</p>
            <div className="hr-workspace-actions">
              <button className="btn ax-cta-split" onClick={() => onNavigate("My projects")}>
                <span className="ax-cta-split-label">{t("Mở dự án đã lưu", "Open saved projects", "開啟已儲存專案")}</span>
                <span className="ax-cta-split-box" aria-hidden="true">»</span>
              </button>
              {!isStaticPreview && <button className="btn btn-outline-light" onClick={onNewProject}>{t("Tạo dự án mới", "Create a new project", "建立新專案")}</button>}
            </div>
          </div>
          <div className="hr-ledger">
            <div className="hr-ledger-head"><span>{signedIn && projects.length ? t("Dự án đã lưu gần đây", "Recent saved projects", "最近儲存的專案") : t("Cấu trúc lưu trữ", "Workspace structure", "工作區結構")}</span><b>{signedIn ? projects.length.toString().padStart(2, "0") : "05"}</b></div>
            {signedIn && projects.length > 0 ? (
              <div className="hr-ledger-projects">
                {projects.slice(0, 4).map((project) => (
                  <article key={project.id} className="hr-ledger-project">
                    <div className="hr-ledger-project-copy">
                      <h3>{project.title}</h3>
                      <small>{project.app} · {formatDate(project.updatedAt)} · {project.progress}%</small>
                      <div className="progress-track"><i style={{ width: `${project.progress}%` }} /></div>
                      <button className="continue-button" onClick={() => onOpenProject(project.id)}>{t("Mở không gian dự án", "Open project workspace", "開啟專案工作區")} <ArrowRight size={14} /></button>
                    </div>
                  </article>
                ))}
              </div>
            ) : signedIn ? (
              <div className="hr-ledger-empty">
                <b>{t("Chưa có dự án", "No projects yet", "尚無專案")}</b>
                <p>{t("Tạo dự án đầu tiên để bắt đầu xây workspace học tập của bạn.", "Create your first project to start building your learning workspace.", "建立第一個專案以開始打造您的學習工作區。")}</p>
                {!isStaticPreview && <button className="btn btn-light btn-small" onClick={onNewProject}>{t("Tạo dự án mới", "Create a new project", "建立新專案")} <ArrowRight size={14} /></button>}
              </div>
            ) : (
              <div className="hr-ledger-rows">
                {[
                  [t("Bài giảng và bản ghi âm", "Lectures and recordings", "講座與錄音"), t("Lưu theo từng phòng nghe", "Stored per listening studio", "依聆聽工作室儲存")],
                  [t("Transcript và ghi chú", "Transcripts and notes", "逐字稿與筆記"), t("Có mốc thời gian, theo ngôn ngữ", "Timestamped, language-matched", "附時間戳並符合語言")],
                  [t("Phân tích ảnh và hướng dẫn", "Image analyses and guides", "影像分析與指南"), t("Ảnh gốc, vùng đánh dấu, ba giai đoạn", "Source images, marks, three phases", "原圖、標記、三階段")],
                  [t("Tài liệu và bản đồ dự án", "Project files and maps", "專案文件與地圖"), t("PDF, DOCX, XLSX, TXT, GeoJSON", "PDF, DOCX, XLSX, TXT, GeoJSON", "PDF、DOCX、XLSX、TXT、GeoJSON")],
                  [t("Tiến độ quy trình", "Workflow progress", "流程進度"), t("Theo dõi từng bước đã hoàn thành", "Track each completed step", "追蹤各步驟完成度")],
                ].map(([title, detail], index) => (
                  <div className="hr-ledger-row" key={index}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <div><b>{title}</b>{detail && <small>{detail}</small>}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="hr-ecosystem" id="hr-ecosystem">
        <div className="hr-section-head">
          <div>
            <p className="hr-kicker">[// {t("Hệ sinh thái", "Ecosystem", "生態系")}]</p>
            <h2>{t("Một lộ trình học,", "A learning path,", "一套學習路徑，")} <span className="ax-split-dim">{t("không phải câu trả lời rời rạc.", "not isolated answers.", "而非零散的回答。")}</span></h2>
          </div>
          <p className="hr-section-aside">{t("MAPSTEPS đi cùng bạn qua công cụ, nguồn dữ liệu và thư viện tham khảo — để mỗi bài tập trở thành một kỹ năng có thể lặp lại.", "MAPSTEPS walks with you through tools, data sources and reference libraries — so every assignment becomes a skill you can repeat.", "MAPSTEPS 陪你走過工具、資料來源與參考圖書館，讓每次作業都成為可重複運用的能力。")}</p>
        </div>
        <div className="hr-ecosystem-grid">
          <div className="hr-eco-block">
            <span className="hr-block-no">[// 01]</span>
            <h3>{t("Công cụ địa không gian", "Geospatial stack", "地理空間工具")}</h3>
            <p>{t("Hướng dẫn bám sát phần mềm bạn thực sự dùng trong lớp: thao tác menu, thông số và kiểm tra kết quả ở từng bước.", "Guidance follows the software you actually use in class: menu actions, parameters and output checks at every step.", "指引貼近課堂實際使用的軟體：每步的選單操作、參數與結果檢查。")}</p>
            <ul className="hr-chips"><li>QGIS</li><li>ArcGIS Pro</li><li>AutoCAD</li><li>Python</li><li>Excel</li></ul>
          </div>
          <div className="hr-eco-block hr-eco-tinted">
            <span className="hr-block-no">[// 02]</span>
            <h3>{t("Nguồn dữ liệu chính thức", "Official data portals", "官方資料入口")}</h3>
            <p>{t("Link tải trong quy trình chỉ lấy từ các cổng đã kiểm chứng, kèm tên bộ dữ liệu và bước cần tìm.", "Download links in workflows come only from verified portals, with dataset names and what to look for.", "流程中的下載連結僅來自已驗證入口，並附資料集名稱與尋找步驟。")}</p>
            <ul className="hr-chips"><li>USGS EarthExplorer</li><li>Copernicus</li><li>NASA Earthdata</li><li>OpenTopography</li><li>data.gov.tw</li></ul>
          </div>
          <div className="hr-eco-block hr-eco-sage">
            <span className="hr-block-no">[// 03]</span>
            <h3>{t("Thư viện và cơ sở tri thức", "Library and knowledge base", "圖書館與知識庫")}</h3>
            <p>{t("Tra cứu tài liệu chính hãng của phần mềm, lưu tài liệu riêng vào cơ sở tri thức và dùng chúng làm ngữ cảnh trả lời.", "Browse official software manuals, keep private reference documents in your knowledge base and use them as answer context.", "查閱軟體官方手冊，將私人參考文件存入知識庫並作為回答依據。")}</p>
            <div className="hr-eco-links">
              <button className="text-link" onClick={() => onNavigate("Software library")}>{t("Mở danh mục phần mềm chính hãng", "Browse official software manuals", "瀏覽官方軟體手冊")} <ArrowUpRight size={14} /></button>
              <button className="text-link" onClick={() => onNavigate("Knowledge base")}>{t("Mở kho tài liệu tham khảo", "Open reference knowledge archive", "開啟參考文獻手冊")} <ArrowUpRight size={14} /></button>
            </div>
          </div>
          <div className="hr-eco-block hr-eco-ladder">
            <span className="hr-block-no">[// 04]</span>
            <h3>{t("Cấp độ học tập", "Learning ladder", "學習階梯")}</h3>
            <ol>
              <li><span>01</span><div><b>{t("Đọc bản đồ và dữ liệu", "Read maps and data", "閱讀地圖與資料")}</b><small>{t("Đề bài, tài liệu, bản đồ dự án", "Briefs, documents, project map", "題目、文件、專案地圖")}</small></div></li>
              <li><span>02</span><div><b>{t("Hiểu phương pháp", "Understand methods", "理解方法")}</b><small>{t("Bài giảng, ghi chú, hỏi đáp", "Lectures, notes, Q&A", "講座、筆記、問答")}</small></div></li>
              <li><span>03</span><div><b>{t("Tái tạo và kiểm chứng", "Reconstruct and verify", "重建與驗證")}</b><small>{t("Ảnh thành phẩm, quy trình ba giai đoạn", "Finished images, three-phase guides", "成品圖、三階段指南")}</small></div></li>
            </ol>
          </div>
        </div>
      </section>

      <footer className="hr-footer">
        <div className="hr-footer-top">
          <div className="hr-footer-brand">
            <div className="hr-logo">MAPSTEPS</div>
            <p>{t("Không gian học tập địa không gian: từ đề bài đến bản đồ, từ bài giảng đến ghi chú, từ ảnh thành phẩm đến quy trình.", "A geospatial learning workspace: from brief to map, from lecture to notes, from a finished image to a workflow.", "地理空間學習工作區：從題目到地圖、從講座到筆記、從成品圖到流程。")}</p>
          </div>
          <div className="hr-footer-links">
            <div><b>{t("Học tập", "Learn", "學習")}</b><button onClick={() => onNavigate("Lecture listener")}>+ {t("Mở studio bài giảng", "Open lecture studio", "開啟講座工作室")}</button><button onClick={() => onNavigate("Reverse engineering")}>+ {t("Mở studio ảnh thành phẩm", "Open image studio", "開啟影像工作室")}</button></div>
            <div><b>{t("Không gian", "Workspace", "工作區")}</b><button onClick={() => onNavigate("My projects")}>+ {t("Dự án đã lưu", "Saved projects", "已儲存專案")}</button><button onClick={() => onNavigate("Software library")}>+ {t("Thư viện công cụ", "Tool library", "工具圖書館")}</button></div>
            <div><b>{t("Dữ liệu", "Data", "資料")}</b><button onClick={() => onNavigate("Knowledge base")}>+ {t("Kho tri thức", "Reference archive", "參考資料庫")}</button><button onClick={() => onNavigate("History")}>+ {t("Hoạt động gần đây", "Recent activity", "近期活動")}</button></div>
          </div>
        </div>
        <div className="ax-footer-wordmark" aria-hidden="true">
          <span>MAPSTEPS</span>
          <span>AI</span>
        </div>
        <div className="hr-footer-bottom">
          <span>© {year} MAPSTEPS AI · {t("Dự án học tập địa không gian", "Geospatial learning project", "地理空間學習專案")}</span>
          <span>ENGLISH · TIẾNG VIỆT · 中文（繁體）</span>
        </div>
      </footer>
    </div>
  );
}
