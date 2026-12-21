import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardPaste,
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
  imageCaption?: string;
  summary: string;
  howToSteps?: string[];
  bullets: string[];
  technicalNote: string;
  speakerNotes: string;
};

type GeneratedDeck = {
  deckTitle: string;
  subtitle: string;
  sortReason?: string;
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

async function compressForUpload(file: File, maxDim = 1280, quality = 0.85): Promise<Blob> {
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
  const [pasteHint, setPasteHint] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [deck, setDeck] = useState<GeneratedDeck | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function addImageFiles(incomingFiles: File[], sourceLabel?: string) {
    if (!incomingFiles.length) return;
    setError("");
    const incoming = incomingFiles.filter((f) => ["image/png", "image/jpeg", "image/webp"].includes(f.type));
    if (!incoming.length) {
      setError(t("Vui lòng chọn hoặc dán ảnh định dạng PNG, JPG hoặc WEBP.", "Please select or paste PNG, JPG or WEBP screenshots.", "請選擇或貼上 PNG、JPG 或 WEBP 圖片。"));
      return;
    }
    let addedCount = 0;
    const created: UploadedShot[] = [];
    for (const file of incoming) {
      const previewUrl = await fileToDataUrl(file);
      created.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
        caption: "",
      });
    }
    addedCount = created.length;
    setShots((prev) => [...prev, ...created]);
    if (sourceLabel && addedCount > 0) {
      setPasteHint(sourceLabel);
      setTimeout(() => setPasteHint(""), 2600);
    }
  }

  async function addFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    await addImageFiles(Array.from(fileList));
  }

  async function pasteFromClipboardButton() {
    setError("");
    if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
      setPasteHint(t("Hãy nhấn Ctrl+V trực tiếp trên trang để dán ảnh chụp!", "Press Ctrl+V directly anywhere on this page to paste!", "請直接在此頁面按 Ctrl+V 貼上截圖！"));
      setTimeout(() => setPasteHint(""), 3000);
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      const pasted: File[] = [];
      let index = 1;
      for (const item of items) {
        const imgType = item.types.find((tp) => ["image/png", "image/jpeg", "image/webp"].includes(tp));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = imgType === "image/jpeg" ? "jpg" : imgType === "image/webp" ? "webp" : "png";
          pasted.push(new File([blob], `pasted-shot-${Date.now()}-${index++}.${ext}`, { type: imgType }));
        }
      }
      if (!pasted.length) {
        setError(t("Clipboard hiện chưa có ảnh. Hãy chụp màn hình (Win+Shift+S) rồi bấm Ctrl+V.", "No image found in clipboard. Take a screenshot first, then press Ctrl+V.", "剪貼簿中沒有圖片，請先截圖後再按 Ctrl+V。"));
        return;
      }
      await addImageFiles(pasted, t(`Đã dán ${pasted.length} ảnh chụp từ Clipboard!`, `Pasted ${pasted.length} screenshot(s) from clipboard!`, `已從剪貼簿貼上 ${pasted.length} 張截圖！`));
    } catch {
      setPasteHint(t("Hãy nhấn Ctrl+V trực tiếp trên bàn phím để dán ảnh chụp!", "Press Ctrl+V directly on your keyboard to paste!", "請直接按鍵盤 Ctrl+V 貼上截圖！"));
      setTimeout(() => setPasteHint(""), 3000);
    }
  }

  useEffect(() => {
    if (!signedIn) return;
    function handlePaste(event: ClipboardEvent) {
      const pasted: File[] = [];
      let idx = 1;
      const items = event.clipboardData?.items;
      if (items?.length) {
        for (const item of Array.from(items)) {
          if (item.kind === "file" && ["image/png", "image/jpeg", "image/webp"].includes(item.type)) {
            const file = item.getAsFile();
            if (file) {
              const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
              const named = file.name && file.name !== "image.png" ? file : new File([file], `pasted-image-${Date.now()}-${idx++}.${ext}`, { type: file.type });
              pasted.push(named);
            }
          }
        }
      }
      if (!pasted.length && event.clipboardData?.files?.length) {
        for (const file of Array.from(event.clipboardData.files)) {
          if (["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        event.preventDefault();
        void addImageFiles(
          pasted,
          t(`Đã dán ${pasted.length} ảnh bằng Ctrl+V!`, `Pasted ${pasted.length} image(s) via Ctrl+V!`, `已透過 Ctrl+V 貼上 ${pasted.length} 張圖片！`),
        );
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [signedIn, language]);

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

  function generateZeroTokenDeck() {
    if (!shots.length) {
      setError(t("Hãy tải lên ít nhất 1 ảnh chụp bài làm trước.", "Upload at least one work screenshot first.", "請先上傳至少 1 張作業截圖。"));
      return;
    }
    setError("");
    const baseTitle = deckTitle.trim() || `${software} 作業實作流程簡報`;
    const localDeck: GeneratedDeck = {
      deckTitle: baseTitle,
      subtitle: context.trim() || `使用 ${software} 完成之實作步驟與截圖彙整`,
      sortReason: "已依目前上傳順序直接建立簡報（0 Token 離線模式，未呼叫 AI API）。",
      slides: shots.map((shot, idx) => ({
        imageIndex: idx,
        stepTag: `步驟 ${String(idx + 1).padStart(2, "0")}`,
        title: shot.caption.trim() || `實作步驟 ${idx + 1}`,
        imageCaption: shot.caption.trim() || `第 ${idx + 1} 張實作截圖（${shot.file.name}）`,
        summary: shot.caption.trim() || `展示第 ${idx + 1} 步驟之 ${software} 操作畫面與進度。`,
        howToSteps: [
          shot.caption.trim() || `開啟 ${software} 並依截圖設定執行第 ${idx + 1} 步驟`,
          "確認圖層、參數與輸出結果與本頁截圖一致",
          "儲存目前進度並銜接下一步驟",
        ],
        bullets: [],
        technicalNote: `軟體工具：${software} · 原始檔名：${shot.file.name}`,
        speakerNotes: `此頁說明第 ${idx + 1} 步驟的操作畫面與結果，可於 Canva 匯入後自由補充細節。`,
      })),
      conclusion: {
        title: "總結與核心成果",
        keyTakeaways: [
          `共整理 ${shots.length} 個 ${software} 實作步驟與對應截圖`,
          "所有圖片與繁體中文說明已排版完成，可直接匯入 Canva 編輯",
        ],
        nextSteps: "匯入 Canva 後可依簡報需求微調字體、配色與補充口頭說明。",
      },
    };
    setDeck(localDeck);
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
      const BATCH_SIZE = 8;
      const mergedSlides: DeckSlide[] = [];
      let mergedTitle = deckTitle.trim();
      let mergedSubtitle = "";
      const sortReasons: string[] = [];
      let mergedConclusion: GeneratedDeck["conclusion"] | undefined;

      for (let start = 0; start < shots.length; start += BATCH_SIZE) {
        const batch = shots.slice(start, start + BATCH_SIZE);
        const form = new FormData();
        form.append("title", deckTitle.trim());
        form.append("software", software);
        form.append("context", context.trim());
        form.append("language", "zh-TW");
        form.append("captions", JSON.stringify(batch.map((s) => s.caption)));
        for (let i = 0; i < batch.length; i++) {
          const shot = batch[i];
          const compressed = await compressForUpload(shot.file);
          const ext = compressed.type === "image/png" ? "png" : compressed.type === "image/webp" ? "webp" : "jpg";
          form.append("images", compressed, `step-${start + i + 1}.${ext}`);
        }
        const response = await api<{ deck: GeneratedDeck }>("/canva-ppt/generate", {
          method: "POST",
          body: form,
        });
        const part = response.deck;
        if (start === 0) {
          mergedTitle = part.deckTitle || mergedTitle;
          mergedSubtitle = part.subtitle || "";
        }
        if (part.sortReason) sortReasons.push(part.sortReason);
        if (part.conclusion) mergedConclusion = part.conclusion;
        (part.slides || []).forEach((slide, localIdx) => {
          const localImageIdx = typeof slide.imageIndex === "number" && slide.imageIndex >= 0 && slide.imageIndex < batch.length ? slide.imageIndex : localIdx;
          const globalSlideNumber = mergedSlides.length + 1;
          mergedSlides.push({
            ...slide,
            imageIndex: start + localImageIdx,
            stepTag: `步驟 ${String(globalSlideNumber).padStart(2, "0")}`,
          });
        });
      }

      setDeck({
        deckTitle: mergedTitle || `${software} 作業實作流程簡報`,
        subtitle: mergedSubtitle,
        sortReason: sortReasons.join(" "),
        slides: mergedSlides,
        conclusion: mergedConclusion,
      });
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
      cover.addText(deck.deckTitle || "作業實作流程簡報", {
        x: 0.9,
        y: 1.95,
        w: 11.4,
        h: 2.0,
        fontSize: 38,
        bold: true,
        color: theme.text,
        fontFace: "Microsoft JhengHei",
        valign: "top",
      });
      cover.addText(deck.subtitle || "", {
        x: 0.9,
        y: 4.15,
        w: 10.6,
        h: 1.2,
        fontSize: 17,
        color: theme.muted,
        fontFace: "Microsoft JhengHei",
        valign: "top",
      });
      cover.addText(`共 ${shots.length} 張實作截圖 · 自動依流程排序與標註 · 可直接匯入 Canva 編輯`, {
        x: 0.9,
        y: 6.45,
        w: 10.5,
        h: 0.4,
        fontSize: 11,
        color: theme.muted,
        fontFace: "Microsoft JhengHei",
      });

      // 2. Step Slides (auto-sorted, each with embedded screenshot + Traditional Chinese caption & how-to steps!)
      deck.slides.forEach((slide, idx) => {
        const s = pptx.addSlide();
        s.background = { color: theme.bg };

        // Header bar
        s.addText(slide.stepTag || `步驟 ${String(idx + 1).padStart(2, "0")}`, {
          x: 0.6,
          y: 0.36,
          w: 2.6,
          h: 0.34,
          fontSize: 11,
          bold: true,
          color: isDark ? "060606" : "FFFFFF",
          fill: { color: theme.primary },
          align: "center",
          valign: "middle",
          fontFace: "Microsoft JhengHei",
        });
        s.addText(`${idx + 1} / ${deck.slides.length}`, {
          x: 11.4,
          y: 0.36,
          w: 1.3,
          h: 0.34,
          fontSize: 11,
          color: theme.muted,
          align: "right",
          valign: "middle",
          fontFace: "Microsoft JhengHei",
        });
        s.addText(slide.title, {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.62,
          fontSize: 23,
          bold: true,
          color: theme.text,
          fontFace: "Microsoft JhengHei",
        });

        // Left: Screenshot card + actual image + auto caption underneath
        s.addShape(pptx.ShapeType.rect, {
          x: 0.6,
          y: 1.56,
          w: 6.45,
          h: 4.5,
          fill: { color: theme.card },
          line: { color: theme.border, width: 1 },
        });
        const shot = shots[slide.imageIndex] ?? shots[idx];
        if (shot?.previewUrl) {
          s.addImage({
            data: shot.previewUrl,
            x: 0.72,
            y: 1.68,
            w: 6.21,
            h: 4.26,
            sizing: { type: "contain", w: 6.21, h: 4.26 },
          });
        }
        if (slide.imageCaption) {
          s.addText(`圖片說明：${slide.imageCaption}`, {
            x: 0.6,
            y: 6.14,
            w: 6.45,
            h: 0.75,
            fontSize: 10.5,
            color: theme.muted,
            fontFace: "Microsoft JhengHei",
            valign: "top",
          });
        }

        // Right: Summary + How-to Steps matching the screenshot + Technical Note
        s.addShape(pptx.ShapeType.rect, {
          x: 7.28,
          y: 1.56,
          w: 5.45,
          h: 5.33,
          fill: { color: theme.card },
          line: { color: theme.border, width: 1 },
        });
        if (slide.summary) {
          s.addText(slide.summary, {
            x: 7.52,
            y: 1.74,
            w: 4.98,
            h: 0.78,
            fontSize: 12.5,
            bold: true,
            color: theme.text,
            fontFace: "Microsoft JhengHei",
            valign: "top",
          });
        }
        s.addText("對應此圖之操作步驟", {
          x: 7.52,
          y: 2.56,
          w: 4.98,
          h: 0.3,
          fontSize: 11,
          bold: true,
          color: theme.accent,
          fontFace: "Microsoft JhengHei",
        });
        const stepLines = (slide.howToSteps?.length ? slide.howToSteps : slide.bullets || []).filter(Boolean);
        const stepRows = stepLines.map((item, sIdx) => ({
          text: `${sIdx + 1}. ${item}`,
          options: { paraSpaceAfter: 7, fontSize: 12, color: theme.text, fontFace: "Microsoft JhengHei" },
        }));
        if (stepRows.length) {
          s.addText(stepRows, {
            x: 7.52,
            y: 2.9,
            w: 4.98,
            h: 2.85,
            valign: "top",
          });
        }
        if (slide.technicalNote) {
          s.addText(`技術備註：${slide.technicalNote}`, {
            x: 7.52,
            y: 5.88,
            w: 4.98,
            h: 0.85,
            fontSize: 10.5,
            color: theme.accent,
            bold: true,
            fontFace: "Microsoft JhengHei",
            valign: "top",
          });
        }

        if (slide.speakerNotes) {
          s.addNotes(slide.speakerNotes);
        }
      });

      // 3. Conclusion Slide (Traditional Chinese)
      if (deck.conclusion) {
        const end = pptx.addSlide();
        end.background = { color: theme.bg };
        end.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.25, fill: { color: theme.primary } });
        end.addText(deck.conclusion.title || "總結與核心成果", {
          x: 0.8,
          y: 0.85,
          w: 11.7,
          h: 0.8,
          fontSize: 30,
          bold: true,
          color: theme.text,
          fontFace: "Microsoft JhengHei",
        });
        const takeawayRows = (deck.conclusion.keyTakeaways || []).filter(Boolean).map((item) => ({
          text: item,
          options: { bullet: true, paraSpaceAfter: 12, fontSize: 15.5, color: theme.text, fontFace: "Microsoft JhengHei" },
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
            fontSize: 13.5,
            color: theme.accent,
            bold: true,
            fontFace: "Microsoft JhengHei",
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
        s.imageCaption ? `圖片說明：${s.imageCaption}` : "",
        s.summary,
        ...(s.howToSteps || s.bullets || []).map((b, bIdx) => `${bIdx + 1}. ${b}`),
        s.technicalNote ? `技術備註：${s.technicalNote}` : "",
        s.speakerNotes ? `講者備註：${s.speakerNotes}` : "",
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
          "Tải lên ảnh chụp bài làm (không cần xếp thứ tự hay tự ghi chú trước). AI sẽ tự động sắp xếp đúng trình tự quy trình, tự viết chú thích ảnh & cách làm chi tiết tương ứng với từng hình ảnh bằng 100% Tiếng Trung Phồn Thể (繁體中文), rồi xuất file .PPTX mở thẳng vào Canva.",
          "Upload your work screenshots in any order. AI automatically sorts them into workflow order, writes image captions and step-by-step instructions matching each screenshot strictly in Traditional Chinese (繁體中文), and exports a ready-to-import .PPTX for Canva.",
          "上傳作業截圖（無須手動排序或先寫備註）。AI 會自動依流程排序、自動撰寫每張圖片說明與對應操作步驟，全程強制以繁體中文輸出，並匯出可直接匯入 Canva 的 .PPTX 簡報檔。",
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
                  <h3>{t("1. Tải hoặc dán ảnh chụp bài làm (Ctrl+V)", "1. Upload or paste screenshots (Ctrl+V)", "1. 上傳或貼上作業截圖（Ctrl+V）")}</h3>
                  <small>{t("Không giới hạn số lượng ảnh — sao chép ảnh ở bất kỳ đâu rồi bấm Ctrl+V dán thẳng vào đây", "Unlimited images — copy from anywhere and press Ctrl+V to paste directly", "不限圖片數量 — 從任意位置複製後按 Ctrl+V 即可貼上")}</small>
                </div>
                <div className="canva-upload-btns">
                  <button className="secondary-button" type="button" onClick={() => void pasteFromClipboardButton()} disabled={busy}>
                    <ClipboardPaste size={15} /> {t("Dán ảnh (Ctrl+V)", "Paste (Ctrl+V)", "貼上截圖")}
                  </button>
                  <button className="secondary-button" type="button" onClick={() => inputRef.current?.click()} disabled={busy}>
                    <ImagePlus size={15} /> {t("Chọn tệp", "Add files", "選擇檔案")}
                  </button>
                </div>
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

              {pasteHint && <div className="canva-paste-toast" role="status">{pasteHint}</div>}

              <div
                className={`canva-paste-zone ${dragOver ? "drag-over" : ""} ${shots.length > 0 ? "compact" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void addFiles(e.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
              >
                <ClipboardPaste size={shots.length > 0 ? 18 : 28} />
                <b>
                  {shots.length > 0
                    ? t("Sao chép ảnh từ bất kỳ đâu rồi bấm Ctrl+V để dán thêm, hoặc kéo thả / bấm vào đây", "Copy any image from anywhere and press Ctrl+V to paste more, or drop / click here", "從任意位置複製圖片後按 Ctrl+V 貼上，或拖曳 / 點擊此處新增")
                    : t("Sao chép ảnh từ bất kỳ đâu (web, Zalo, Word, thư mục, chụp màn hình...) rồi bấm Ctrl+V dán thẳng vào đây", "Copy any image from anywhere (web, docs, files, screenshots...) and press Ctrl+V to paste here", "從任意位置複製圖片（網頁、文件、資料夾、截圖…）後直接按 Ctrl+V 貼到此處")}
                </b>
                <span>{t("Hoặc bấm chọn nhiều tệp / kéo thả ảnh PNG, JPG, WEBP vào khung này", "Or click to browse / drag & drop PNG, JPG, WEBP screenshots", "或點擊選取多張 / 拖曳 PNG、JPG、WEBP 圖片至此")}</span>
              </div>

              {shots.length > 0 && (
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

              <div className="canva-ppt-generate-bar" style={{ gap: "10px", flexWrap: "wrap" }}>
                <button className="secondary-button" type="button" disabled={busy || !shots.length} onClick={generateZeroTokenDeck}>
                  <Presentation size={15} />
                  {t("Tạo nhanh không tốn token (0 token)", "Instant 0-token PPT (No AI)", "快速建立（0 Token 免消耗）")}
                </button>
                <button className="primary-button" type="button" disabled={busy || !shots.length} onClick={() => void generatePresentation()}>
                  {busy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                  {busy
                    ? t("AI đang phân tích ảnh & dựng slide...", "Analyzing screenshots & building slides...", "AI 正在分析截圖並建立簡報...")
                    : t(`AI tự sắp xếp & viết 繁體中文 (${shots.length} ảnh · tiết kiệm token)`, `AI Auto-sort & Write 繁體中文 (${shots.length} shots · low token)`, `AI 自動排序並撰寫繁體中文（${shots.length} 張 · 省 Token）`)}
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

              {deck.sortReason && (
                <div className="canva-import-hint">
                  <b>{t("AI đã tự động sắp xếp thứ tự quy trình (繁體中文):", "AI auto-sorted workflow order (繁體中文):", "AI 自動排序邏輯：")}</b>{" "}
                  {deck.sortReason}
                </div>
              )}

              <div className="canva-slides-list">
                {deck.slides.map((slide, idx) => {
                  const shot = shots[slide.imageIndex] ?? shots[idx];
                  return (
                    <article className="canva-slide-card" key={idx}>
                      <div className="canva-slide-visual">
                        <span className="canva-slide-badge">{slide.stepTag || `步驟 ${String(idx + 1).padStart(2, "0")}`}</span>
                        {shot?.previewUrl && <img src={shot.previewUrl} alt={slide.title} />}
                      </div>
                      <div className="canva-slide-editor">
                        <input
                          className="text-input canva-slide-title-input"
                          value={slide.title}
                          onChange={(e) => updateSlideField(idx, "title", e.target.value)}
                        />
                        <label className="field-label">{t("CHÚ THÍCH ẢNH TỰ ĐỘNG (圖片說明 · 繁體中文)", "AUTO IMAGE CAPTION (圖片說明)", "圖片說明（自動產生）")}</label>
                        <input
                          className="text-input"
                          value={slide.imageCaption || ""}
                          onChange={(e) => updateSlideField(idx, "imageCaption", e.target.value)}
                        />
                        <label className="field-label">{t("CÁCH LÀM TƯƠNG ỨNG VỚI HÌNH ẢNH (操作步驟 · MỖI DÒNG 1 BƯỚC)", "HOW-TO STEPS FOR THIS IMAGE (操作步驟)", "對應此圖之操作步驟（每行一步）")}</label>
                        <textarea
                          className="text-input"
                          rows={4}
                          value={(slide.howToSteps?.length ? slide.howToSteps : slide.bullets || []).join("\n")}
                          onChange={(e) => updateSlideField(idx, "howToSteps", e.target.value.split("\n"))}
                        />
                        {slide.technicalNote && (
                          <div className="canva-slide-tech">
                            <b>技術備註：</b> {slide.technicalNote}
                          </div>
                        )}
                        {slide.speakerNotes && (
                          <div className="canva-slide-notes">
                            <b>講者備註：</b> {slide.speakerNotes}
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
