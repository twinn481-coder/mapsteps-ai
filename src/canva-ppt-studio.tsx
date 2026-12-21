import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  Presentation,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "./api";
import { tx, type UiLang } from "./learning-utils";
import "./canva-ppt-studio.css";

type Props = {
  language: UiLang;
  signedIn: boolean;
  onSignIn: () => void;
};

type UploadedShot = {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
};

type DeckSlide = {
  imageIndex: number;
  stepTag: string;
  title: string;
  summary: string;
  bullets: string[];
  technicalNote: string;
  speakerNotes: string;
};

type GeneratedDeck = {
  deckTitle: string;
  subtitle: string;
  slides: DeckSlide[];
  conclusion?: {
    title: string;
    keyTakeaways: string[];
    nextSteps: string;
  };
};

type ThemeKey = "editorial" | "academic" | "dark";

const THEMES: Record<
  ThemeKey,
  {
    labelVi: string;
    labelEn: string;
    labelZh: string;
    bg: string;
    card: string;
    primary: string;
    accent: string;
    text: string;
    muted: string;
    border: string;
  }
> = {
  editorial: {
    labelVi: "Kem ấm · Xanh rêu (MAPSTEPS)",
    labelEn: "Warm Editorial (MAPSTEPS)",
    labelZh: "溫潤米白 · 深森綠",
    bg: "F4F0E8",
    card: "FBF9F5",
    primary: "344A3F",
    accent: "B06F52",
    text: "2C302B",
    muted: "6B6E66",
    border: "DED8CC",
  },
  academic: {
    labelVi: "Học thuật · Xanh Navy",
    labelEn: "Academic Clean · Navy",
    labelZh: "學術簡約 · 深海藍",
    bg: "F7F9FC",
    card: "FFFFFF",
    primary: "1B365D",
    accent: "2F6DB5",
    text: "1E2430",
    muted: "5D687A",
    border: "D6DEE9",
  },
  dark: {
    labelVi: "Kỹ thuật tối · Xanh Olive",
    labelEn: "Dark Technical · Olive",
    labelZh: "深色技術 · 橄欖綠",
    bg: "111311",
    card: "1A1D1A",
    primary: "D0E4A8",
    accent: "9EB37C",
    text: "F3F4F0",
    muted: "9CA199",
    border: "2E332E",
  },
};

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

async function compressForUpload(file: File, maxDim = 1200, quality = 0.8): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export function CanvaPptStudio({ language, signedIn, onSignIn }: Props) {
  const t = (vi: string, en: string, zh: string) => tx(language, vi, en, zh);
  const [shots, setShots] = useState<UploadedShot[]>([]);
  const [deckTitle, setDeckTitle] = useState("");
  const [software, setSoftware] = useState("ArcGIS Pro");
  const [context, setContext] = useState("");
  const [themeKey, setThemeKey] = useState<ThemeKey>("editorial");
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [deck, setDeck] = useState<GeneratedDeck | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function addFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setError("");
    const incoming = Array.from(fileList).filter((f) => ["image/png", "image/jpeg", "image/webp"].includes(f.type));
    if (!incoming.length) {
      setError(t("Vui lòng chọn ảnh định dạng PNG, JPG hoặc WEBP.", "Please select PNG, JPG or WEBP screenshots.", "請選擇 PNG、JPG 或 WEBP 圖片。"));
      return;
    }
    const remaining = Math.max(0, 10 - shots.length);
    const picked = incoming.slice(0, remaining);
    const created: UploadedShot[] = [];
    for (const file of picked) {
      const previewUrl = await fileToDataUrl(file);
      created.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
        caption: "",
      });
    }
    setShots((prev) => [...prev, ...created]);
    if (incoming.length > remaining) {
      setError(t("Tối đa 10 ảnh chụp cho mỗi bài thuyết trình.", "Maximum 10 screenshots per presentation.", "每份簡報最多 10 張截圖。"));
    }
  }

  function moveShot(index: number, delta: -1 | 1) {
    setShots((prev) => {
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  }

  function removeShot(id: string) {
    setShots((prev) => prev.filter((item) => item.id !== id));
  }

  function updateCaption(id: string, caption: string) {
    setShots((prev) => prev.map((item) => (item.id === id ? { ...item, caption } : item)));
  }

  async function generatePresentation() {
    if (!signedIn) {
      onSignIn();
      return;
    }
    if (!shots.length) {
      setError(t("Hãy tải lên ít nhất 1 ảnh chụp bài làm trước khi tạo slide.", "Upload at least one work screenshot first.", "請先上傳至少 1 張作業截圖。"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("title", deckTitle.trim());
      form.append("software", software);
      form.append("context", context.trim());
      form.append("language", language);
      form.append("captions", JSON.stringify(shots.map((s) => s.caption)));
      for (let i = 0; i < shots.length; i++) {
        const shot = shots[i];
        const compressed = await compressForUpload(shot.file);
        const ext = compressed.type === "image/png" ? "png" : compressed.type === "image/webp" ? "webp" : "jpg";
        form.append("images", compressed, `step-${i + 1}.${ext}`);
      }
      const response = await api<{ deck: GeneratedDeck }>("/canva-ppt/generate", {
        method: "POST",
        body: form,
      });
      setDeck(response.deck);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Không thể tạo bài thuyết trình. Vui lòng thử lại.", "Could not generate presentation. Please retry.", "無法產生簡報，請重試。"));
    } finally {
      setBusy(false);
    }
  }

  function updateSlideField(index: number, field: keyof DeckSlide, value: string | string[]) {
    setDeck((prev) => {
      if (!prev) return prev;
      const nextSlides = prev.slides.map((slide, i) => (i === index ? { ...slide, [field]: value } : slide));
      return { ...prev, slides: nextSlides };
    });
  }

  async function downloadPptx() {
    if (!deck) return;
    setExporting(true);
    setError("");
    try {
      const mod = await import("pptxgenjs");
      const PptxGenJS = mod.default;
      const pptx = new PptxGenJS();
      pptx.layout = "LAYOUT_WIDE";
      pptx.title = deck.deckTitle || "MAPSTEPS AI Presentation";
      pptx.author = "MAPSTEPS AI";

      const theme = THEMES[themeKey];
      const isDark = themeKey === "dark";

      // 1. Cover Slide
      const cover = pptx.addSlide();
      cover.background = { color: theme.bg };
      cover.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: theme.primary } });
      cover.addText(`MAPSTEPS AI · ${software.toUpperCase()}`, {
        x: 0.9,
        y: 1.35,
        w: 11.2,
        h: 0.45,
        fontSize: 12,
        bold: true,
        color: theme.accent,
        fontFace: "Arial",
      });
      cover.addText(deck.deckTitle || t("Báo cáo quy trình thực hành", "Workflow Presentation", "實作流程簡報"), {
        x: 0.9,
        y: 1.95,
        w: 11.4,
        h: 2.0,
        fontSize: 38,
        bold: true,
        color: theme.text,
        fontFace: "Arial",
        valign: "top",
      });
      cover.addText(deck.subtitle || "", {
        x: 0.9,
        y: 4.15,
        w: 10.6,
        h: 1.2,
        fontSize: 17,
        color: theme.muted,
        fontFace: "Arial",
        valign: "top",
      });
      cover.addText(`${shots.length} ${t("ảnh chụp quy trình · Sẵn sàng chỉnh sửa trên Canva", "workflow screenshots · Ready to edit in Canva", "張流程截圖 · 可直接於 Canva 編輯")}`, {
        x: 0.9,
        y: 6.45,
        w: 10.5,
        h: 0.4,
        fontSize: 11,
        color: theme.muted,
        fontFace: "Arial",
      });

      // 2. Step Slides (each with embedded screenshot!)
      deck.slides.forEach((slide, idx) => {
        const s = pptx.addSlide();
        s.background = { color: theme.bg };

        // Header bar
        s.addText(slide.stepTag || `${t("BƯỚC", "STEP", "步驟")} ${String(idx + 1).padStart(2, "0")}`, {
          x: 0.6,
          y: 0.38,
          w: 3.0,
          h: 0.34,
          fontSize: 11,
          bold: true,
          color: isDark ? "060606" : "FFFFFF",
          fill: { color: theme.primary },
          align: "center",
          valign: "middle",
          fontFace: "Arial",
        });
        s.addText(`${idx + 1} / ${deck.slides.length}`, {
          x: 11.4,
          y: 0.38,
          w: 1.3,
          h: 0.34,
          fontSize: 11,
          color: theme.muted,
          align: "right",
          valign: "middle",
          fontFace: "Arial",
        });
        s.addText(slide.title, {
          x: 0.6,
          y: 0.85,
          w: 12.1,
          h: 0.65,
          fontSize: 24,
          bold: true,
          color: theme.text,
          fontFace: "Arial",
        });

        // Left: Screenshot card + actual image
        s.addShape(pptx.ShapeType.rect, {
          x: 0.6,
          y: 1.65,
          w: 6.55,
          h: 4.95,
          fill: { color: theme.card },
          line: { color: theme.border, width: 1 },
        });
        const shot = shots[slide.imageIndex] ?? shots[idx];
        if (shot?.previewUrl) {
          s.addImage({
            data: shot.previewUrl,
            x: 0.72,
            y: 1.77,
            w: 6.31,
            h: 4.71,
            sizing: { type: "contain", w: 6.31, h: 4.71 },
          });
        }

        // Right: Summary + Bullets + Technical Note
        s.addShape(pptx.ShapeType.rect, {
          x: 7.4,
          y: 1.65,
          w: 5.33,
          h: 4.95,
          fill: { color: theme.card },
          line: { color: theme.border, width: 1 },
        });
        if (slide.summary) {
          s.addText(slide.summary, {
            x: 7.65,
            y: 1.85,
            w: 4.85,
            h: 0.85,
            fontSize: 13.5,
            bold: true,
            color: theme.text,
            fontFace: "Arial",
            valign: "top",
          });
        }
        const bulletRows = (slide.bullets || []).filter(Boolean).map((item) => ({
          text: item,
          options: { bullet: true, paraSpaceAfter: 8, fontSize: 13, color: theme.text, fontFace: "Arial" },
        }));
        if (bulletRows.length) {
          s.addText(bulletRows, {
            x: 7.65,
            y: 2.75,
            w: 4.85,
            h: 2.65,
            valign: "top",
          });
        }
        if (slide.technicalNote) {
          s.addText(`${t("Ghi chú kỹ thuật", "Technical note", "技術備註")}: ${slide.technicalNote}`, {
            x: 7.65,
            y: 5.55,
            w: 4.85,
            h: 0.85,
            fontSize: 11,
            color: theme.accent,
            bold: true,
            fontFace: "Arial",
            valign: "top",
          });
        }

        if (slide.speakerNotes) {
          s.addNotes(slide.speakerNotes);
        }
      });

      // 3. Conclusion Slide
      if (deck.conclusion) {
        const end = pptx.addSlide();
        end.background = { color: theme.bg };
        end.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.25, fill: { color: theme.primary } });
        end.addText(deck.conclusion.title || t("Tổng kết & Kết quả đạt được", "Summary & Key Takeaways", "總結與成果"), {
          x: 0.8,
          y: 0.85,
          w: 11.7,
          h: 0.8,
          fontSize: 30,
          bold: true,
          color: theme.text,
          fontFace: "Arial",
        });
        const takeawayRows = (deck.conclusion.keyTakeaways || []).filter(Boolean).map((item) => ({
          text: item,
          options: { bullet: true, paraSpaceAfter: 12, fontSize: 16, color: theme.text, fontFace: "Arial" },
        }));
        if (takeawayRows.length) {
          end.addText(takeawayRows, { x: 0.9, y: 1.95, w: 11.4, h: 3.4, valign: "top" });
        }
        if (deck.conclusion.nextSteps) {
          end.addText(deck.conclusion.nextSteps, {
            x: 0.9,
            y: 5.65,
            w: 11.4,
            h: 0.9,
            fontSize: 14,
            color: theme.accent,
            bold: true,
            fontFace: "Arial",
          });
        }
      }

      const safeName = (deck.deckTitle || "mapsteps-canva-ppt")
        .toLowerCase()
        .replace(/[^a-z0-9\u00c0-\u024f\u1e00-\u1eff]+/gi, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "mapsteps-canva-ppt";
      await pptx.writeFile({ fileName: `${safeName}.pptx` });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Không thể xuất file .pptx.", "Could not export .pptx file.", "無法匯出 .pptx 檔案。"));
    } finally {
      setExporting(false);
    }
  }

  function copyCanvaBrief() {
    if (!deck) return;
    const lines: string[] = [
      `# ${deck.deckTitle}`,
      deck.subtitle,
      "",
      ...deck.slides.flatMap((s, i) => [
        `## Slide ${i + 2}: ${s.stepTag} — ${s.title}`,
        s.summary,
        ...s.bullets.map((b) => `- ${b}`),
        s.technicalNote ? `Technical note: ${s.technicalNote}` : "",
        "",
      ]),
    ];
    if (deck.conclusion) {
      lines.push(`## ${deck.conclusion.title}`);
      deck.conclusion.keyTakeaways.forEach((k) => lines.push(`- ${k}`));
      if (deck.conclusion.nextSteps) lines.push(deck.conclusion.nextSteps);
    }
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }).catch(() => undefined);
  }

  return (
    <section className="canva-ppt-page">
      <div className="eyebrow">
        <span className="eyebrow-line" />
        {t("STUDIO 03 · TẠO SLIDE CANVA TỰ ĐỘNG", "STUDIO 03 · CANVA PPT STUDIO", "工作室 03 · CANVA 簡報自動產生")}
      </div>
      <h1>{t("Gửi ảnh chụp bài làm → Tự động tạo PPT cho Canva", "Screenshots to Canva Presentation", "上傳作業截圖 → 自動產生 Canva 簡報")}</h1>
      <p className="subtitle">
        {t(
          "Tải lên các ảnh chụp màn hình từng bước làm bài của bạn. AI sẽ tự động phân tích ảnh, viết tiêu đề, ý chính, ghi chú kỹ thuật và đóng gói sẵn file .PPTX (đã chèn đủ ảnh chụp) để mở và chỉnh sửa trực tiếp trên Canva.",
          "Upload screenshots of your assignment steps. AI analyzes each screenshot, writes slide titles, key points and speaker notes, and exports a ready-to-import .PPTX deck with your screenshots embedded for Canva.",
          "上傳每個步驟的作業截圖。AI 會自動分析圖片、撰寫標題、重點與講者備註，並匯出已嵌入截圖的 .PPTX 簡報檔，直接匯入 Canva 編輯。",
        )}
      </p>

      {!signedIn ? (
        <div className="empty-projects">
          <div>
            <b>{t("Đăng nhập để tạo bài thuyết trình từ ảnh chụp", "Sign in to generate Canva presentations from screenshots", "登入以從截圖建立 Canva 簡報")}</b>
            <p>{t("Tính năng này sử dụng mô hình Vision AI trên tài khoản của bạn để phân tích ảnh chụp từng bước.", "This studio uses your account's Vision AI model to analyze each uploaded screenshot.", "此功能會使用您帳戶的視覺 AI 模型分析每張截圖。")}</p>
          </div>
          <button onClick={onSignIn}>{t("Đăng nhập", "Sign in", "登入")} <ArrowRight size={13} /></button>
        </div>
      ) : (
        <>
          <div className="canva-ppt-grid">
            <div className="canva-ppt-card">
              <div className="canva-ppt-card-head">
                <div>
                  <h3>{t("1. Tải ảnh chụp bài làm", "1. Upload work screenshots", "1. 上傳作業截圖")}</h3>
                  <small>{t("Tối đa 10 ảnh (PNG, JPG, WEBP) — sắp xếp đúng thứ tự từng bước", "Up to 10 screenshots (PNG, JPG, WEBP) in step order", "最多 10 張（PNG、JPG、WEBP），依步驟排序")}</small>
                </div>
                <button className="secondary-button" type="button" onClick={() => inputRef.current?.click()} disabled={busy || shots.length >= 10}>
                  <ImagePlus size={15} /> {t("Thêm ảnh chụp", "Add screenshots", "新增截圖")}
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  hidden
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    void addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>

              {shots.length === 0 ? (
                <button type="button" className="canva-dropzone" onClick={() => inputRef.current?.click()}>
                  <ImagePlus size={28} />
                  <b>{t("Nhấn để chọn ảnh chụp màn hình các bước làm bài", "Click to select screenshots of your work steps", "點擊選擇各步驟的作業截圖")}</b>
                  <span>{t("Hỗ trợ chọn nhiều ảnh cùng lúc (PNG, JPG, WEBP)", "Select multiple screenshots at once (PNG, JPG, WEBP)", "支援一次選取多張圖片（PNG、JPG、WEBP）")}</span>
                </button>
              ) : (
                <div className="canva-shot-list">
                  {shots.map((shot, idx) => (
                    <article className="canva-shot-item" key={shot.id}>
                      <div className="canva-shot-thumb">
                        <span className="canva-shot-index">#{idx + 1}</span>
                        <img src={shot.previewUrl} alt={shot.file.name} />
                      </div>
                      <div className="canva-shot-meta">
                        <input
                          className="text-input"
                          value={shot.caption}
                          onChange={(e) => updateCaption(shot.id, e.target.value)}
                          placeholder={t(`Ghi chú bước ${idx + 1} (tùy chọn)...`, `Note for step ${idx + 1} (optional)...`, `步驟 ${idx + 1} 備註（選填）...`)}
                        />
                        <div className="canva-shot-actions">
                          <button type="button" className="icon-button" disabled={idx === 0} onClick={() => moveShot(idx, -1)} aria-label="Move left"><ArrowLeft size={14} /></button>
                          <button type="button" className="icon-button" disabled={idx === shots.length - 1} onClick={() => moveShot(idx, 1)} aria-label="Move right"><ArrowRight size={14} /></button>
                          <button type="button" className="icon-button danger" onClick={() => removeShot(shot.id)} aria-label="Remove screenshot"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="canva-ppt-card">
              <div className="canva-ppt-card-head">
                <div>
                  <h3>{t("2. Thông tin bài thuyết trình", "2. Presentation settings", "2. 簡報設定")}</h3>
                  <small>{t("Tùy chỉnh tiêu đề, phần mềm và phong cách màu slide", "Customize title, software context and slide palette", "自訂標題、軟體背景與配色風格")}</small>
                </div>
              </div>

              <label className="field-label">{t("TIÊU ĐỀ BÀI THUYẾT TRÌNH", "PRESENTATION TITLE", "簡報標題")}</label>
              <input
                className="text-input"
                value={deckTitle}
                onChange={(e) => setDeckTitle(e.target.value)}
                placeholder={t("VD: Báo cáo phân tích vùng ảnh hưởng khí độc 10km bằng ArcGIS Pro", "e.g. 10km Toxic Gas Impact Analysis in ArcGIS Pro", "例如：ArcGIS Pro 10公里毒氣影響範圍分析報告")}
              />

              <div className="canva-ppt-row">
                <div>
                  <label className="field-label">{t("PHẦN MỀM / CÔNG CỤ", "SOFTWARE / TOOL", "軟體 / 工具")}</label>
                  <select className="text-input" value={software} onChange={(e) => setSoftware(e.target.value)}>
                    <option>ArcGIS Pro</option>
                    <option>QGIS</option>
                    <option>AutoCAD</option>
                    <option>Revit</option>
                    <option>Python</option>
                    <option>Excel</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">{t("PHONG CÁCH SLIDE", "SLIDE THEME", "簡報配色")}</label>
                  <select className="text-input" value={themeKey} onChange={(e) => setThemeKey(e.target.value as ThemeKey)}>
                    {(Object.keys(THEMES) as ThemeKey[]).map((key) => (
                      <option key={key} value={key}>
                        {t(THEMES[key].labelVi, THEMES[key].labelEn, THEMES[key].labelZh)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="field-label">{t("YÊU CẦU ĐỀ BÀI / BỐI CẢNH (TÙY CHỌN)", "ASSIGNMENT BRIEF / CONTEXT (OPTIONAL)", "作業說明 / 背景（選填）")}</label>
              <textarea
                className="text-input brief-input"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder={t("Dán tóm tắt đề bài hoặc yêu cầu giáo viên để AI viết nội dung slide sát đề nhất...", "Paste assignment instructions or grading focus so AI tailors every slide...", "貼上作業要求或評分重點，讓 AI 撰寫更貼切的簡報內容...")}
              />

              {error && <div className="canva-ppt-error" role="alert">{error}</div>}

              <div className="canva-ppt-generate-bar">
                <button className="primary-button" type="button" disabled={busy || !shots.length} onClick={() => void generatePresentation()}>
                  {busy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                  {busy
                    ? t("AI đang phân tích ảnh & dựng slide...", "Analyzing screenshots & building slides...", "AI 正在分析截圖並建立簡報...")
                    : t(`Tạo bài PPT từ ${shots.length} ảnh chụp`, `Generate PPT from ${shots.length} screenshot(s)`, `從 ${shots.length} 張截圖產生簡報`)}
                </button>
              </div>
            </div>
          </div>

          {deck && (
            <section className="canva-deck-preview">
              <div className="canva-deck-toolbar">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> {t("BẢN XEM TRƯỚC SLIDE", "SLIDE DECK PREVIEW", "簡報預覽")}</div>
                  <h2>{deck.deckTitle}</h2>
                  <p className="subtitle">{deck.subtitle}</p>
                </div>
                <div className="canva-export-actions">
                  <button className="primary-button" type="button" disabled={exporting} onClick={() => void downloadPptx()}>
                    {exporting ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
                    {exporting ? t("Đang xuất .PPTX...", "Exporting .PPTX...", "正在匯出 .PPTX...") : t("Tải file .PPTX (mở vào Canva)", "Download .PPTX (for Canva)", "下載 .PPTX（匯入 Canva）")}
                  </button>
                  <a className="secondary-button canva-open-link" href="https://www.canva.com/create/presentations/" target="_blank" rel="noreferrer">
                    <Presentation size={15} /> {t("Mở Canva Import", "Open Canva Import", "開啟 Canva 匯入")} <ExternalLink size={13} />
                  </a>
                  <button className="secondary-button" type="button" onClick={copyCanvaBrief}>
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    {copied ? t("Đã copy nội dung", "Copied outline", "已複製大綱") : t("Copy dàn ý Canva", "Copy Canva outline", "複製 Canva 大綱")}
                  </button>
                </div>
              </div>

              <div className="canva-import-hint">
                <b>{t("Cách mở trên Canva trong 5 giây:", "Open in Canva in 5 seconds:", "5 秒匯入 Canva 步驟：")}</b>{" "}
                {t(
                  "Bấm “Tải file .PPTX (mở vào Canva)” → bấm “Mở Canva Import” → kéo thả file .pptx vừa tải vào trang chủ Canva. Toàn bộ ảnh chụp, chữ và bố cục sẽ tự động thành slide Canva chỉnh sửa được 100%.",
                  "Click “Download .PPTX (for Canva)” → click “Open Canva Import” → drag and drop the downloaded .pptx onto Canva. Every screenshot, heading and bullet becomes a fully editable Canva presentation.",
                  "點擊「下載 .PPTX（匯入 Canva）」→ 點擊「開啟 Canva 匯入」→ 將 .pptx 拖曳到 Canva 首頁，所有截圖與文字即可直接編輯。",
                )}
              </div>

              <div className="canva-slides-list">
                {deck.slides.map((slide, idx) => {
                  const shot = shots[slide.imageIndex] ?? shots[idx];
                  return (
                    <article className="canva-slide-card" key={idx}>
                      <div className="canva-slide-visual">
                        <span className="canva-slide-badge">{slide.stepTag || `${t("BƯỚC", "STEP", "步驟")} ${idx + 1}`}</span>
                        {shot?.previewUrl && <img src={shot.previewUrl} alt={slide.title} />}
                      </div>
                      <div className="canva-slide-editor">
                        <input
                          className="text-input canva-slide-title-input"
                          value={slide.title}
                          onChange={(e) => updateSlideField(idx, "title", e.target.value)}
                        />
                        <textarea
                          className="text-input"
                          rows={2}
                          value={slide.summary}
                          onChange={(e) => updateSlideField(idx, "summary", e.target.value)}
                        />
                        <label className="field-label">{t("Ý CHÍNH TRÊN SLIDE (MỖI DÒNG 1 Ý)", "SLIDE BULLETS (ONE PER LINE)", "簡報重點（每行一項）")}</label>
                        <textarea
                          className="text-input"
                          rows={4}
                          value={(slide.bullets || []).join("\n")}
                          onChange={(e) => updateSlideField(idx, "bullets", e.target.value.split("\n"))}
                        />
                        {slide.technicalNote && (
                          <div className="canva-slide-tech">
                            <b>{t("Ghi chú kỹ thuật:", "Technical note:", "技術備註：")}</b> {slide.technicalNote}
                          </div>
                        )}
                        {slide.speakerNotes && (
                          <div className="canva-slide-notes">
                            <b>{t("Lời thuyết trình gợi ý:", "Speaker notes:", "講者備註：")}</b> {slide.speakerNotes}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}
