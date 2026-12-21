import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, Camera, Check, ChevronRight, ClipboardPaste, Clock3, Crosshair, Eye, EyeOff,
  Image as ImageIcon, Layers3, Loader2, Plus, RefreshCw, RotateCcw, Sparkles,
  Trash2, Upload, X, ZoomIn, ZoomOut,
} from "lucide-react";
import { api, apiUrl, token } from "./api";
import { tx, type UiLang } from "./learning-utils";

type Mode = "beginner" | "intermediate" | "advanced" | "academic" | "practical";
type Region = { label: string; x: number; y: number; width: number; height: number };
type AnalysisSummary = {
  id: string; title: string; project_id: string | null; mode: Mode; language: string; prompt: string;
  has_result: boolean; image_count: number; created_at: string; updated_at: string;
};
type ReverseImage = { id: string; position: number; original_name: string; mime_type: string; size_bytes: number; created_at: string };
type SoftwareGuess = { name?: string; confidence?: string; reason?: string };
type GuideStep = { phase?: string; title?: string; objective?: string; actions?: string[]; parameters?: string[]; check?: string };
type GuideRegion = Region & { explanation?: string; confidence?: string };
type ReverseResult = {
  observed?: {
    productType?: string; purpose?: string; components?: string[]; layout?: string;
    possibleSoftware?: SoftwareGuess[]; techniques?: string[]; importantDetails?: string[];
  };
  assumptions?: string[];
  limits?: string[];
  preparation?: { software?: string[]; data?: string[]; tools?: string[]; knowledge?: string[] };
  steps?: GuideStep[];
  finish?: {
    checks?: string[]; commonErrors?: Array<{ error?: string; fix?: string }>;
    optimization?: string[]; exportFormats?: string[];
  };
  visualGuidance?: { regions?: GuideRegion[] };
};
type AnalysisDetail = {
  id: string; title: string; project_id: string | null; prompt: string; mode: Mode; language: string;
  regions: Region[]; result: ReverseResult | null; created_at: string; updated_at: string;
};
type DetailResponse = { analysis: AnalysisDetail; images: ReverseImage[] };
type Props = {
  language: UiLang;
  signedIn: boolean;
  onSignIn: () => void;
  projects: Array<{ id: string; title: string }>;
  initialAnalysisId?: string;
};

const MODES: Mode[] = ["beginner", "intermediate", "advanced", "academic", "practical"];
const MODE_LABEL: Record<Mode, [string, string, string]> = {
  beginner: ["Người mới", "Beginner", "初學者"],
  intermediate: ["Trung cấp", "Intermediate", "中級"],
  advanced: ["Nâng cao", "Advanced", "進階"],
  academic: ["Học thuật", "Academic", "學術"],
  practical: ["Thực hành", "Practical", "實務"],
};
const PHASES: Array<{ id: "prepare" | "execute" | "finish"; label: [string, string, string] }> = [
  { id: "prepare", label: ["Chuẩn bị", "Preparation", "準備"] },
  { id: "execute", label: ["Thực hiện", "Execution", "執行"] },
  { id: "finish", label: ["Hoàn thiện", "Finishing", "完成"] },
];

function clamp(value: number, min = 0, max = 1) { return Math.min(max, Math.max(min, value)); }
function round4(value: number) { return Math.round(clamp(value) * 10000) / 10000; }
function asArray<T>(value: T[] | undefined | null): T[] { return Array.isArray(value) ? value : []; }
function normalizePhase(value?: string): "prepare" | "execute" | "finish" {
  const normalized = (value || "").toLowerCase();
  if (/prep|chuẩn bị|準備/.test(normalized)) return "prepare";
  if (/finish|final|hoàn thiện|hoàn tất|完成|收尾/.test(normalized)) return "finish";
  return "execute";
}
function formatDate(iso: string, locale: string) {
  try { return new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric" }); } catch { return ""; }
}

export function ReverseEngineering({ language, signedIn, onSignIn, projects, initialAnalysisId }: Props) {
  const t = (vi: string, en: string, zh: string) => tx(language, vi, en, zh);
  const locale = language === "vi" ? "vi-VN" : language === "zh-TW" ? "zh-TW" : "en-GB";

  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newProjectId, setNewProjectId] = useState("");
  const [newPrompt, setNewPrompt] = useState("");
  const [creating, setCreating] = useState(false);

  const [mode, setMode] = useState<Mode>("beginner");
  const [prompt, setPrompt] = useState("");
  const [regions, setRegions] = useState<Region[]>([]);
  const [activeImageId, setActiveImageId] = useState("");
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [uploadBusy, setUploadBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [drawMode, setDrawMode] = useState(true);
  const [showMarks, setShowMarks] = useState(true);
  const [showAiRegions, setShowAiRegions] = useState(true);
  const [drag, setDrag] = useState<{ startX: number; startY: number; curX: number; curY: number } | null>(null);
  const [highlightRegion, setHighlightRegion] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const stageLayerRef = useRef<HTMLDivElement | null>(null);
  const selectedIdRef = useRef("");
  const initialAppliedRef = useRef("");
  const detailRef = useRef<DetailResponse | null>(null);
  selectedIdRef.current = selectedId;
  detailRef.current = detail;

  /* ------------------------------------------------------------------ */
  /* Data loading                                                        */
  /* ------------------------------------------------------------------ */
  async function loadAnalyses(selectFirst = true) {
    setLoadingList(true); setListError("");
    try {
      const result = await api<{ analyses: AnalysisSummary[] }>("/reverse-analyses");
      setAnalyses(result.analyses);
      const wanted = initialAnalysisId && result.analyses.some((item) => item.id === initialAnalysisId) ? initialAnalysisId : "";
      if (wanted && wanted !== initialAppliedRef.current && !selectedIdRef.current) {
        initialAppliedRef.current = wanted;
        void selectAnalysis(wanted);
      } else if (selectFirst && !selectedIdRef.current && result.analyses.length) {
        void selectAnalysis(result.analyses[0].id);
      }
    } catch (error) {
      setListError(error instanceof Error ? error.message : t("Không tải được danh sách phân tích.", "Could not load analyses.", "無法載入分析清單。"));
    } finally { setLoadingList(false); }
  }

  async function selectAnalysis(id: string) {
    setSelectedId(id); selectedIdRef.current = id;
    setDetail(null); setLoadingDetail(true); setListError("");
    setAnalyzeError(""); setUploadError(""); setHighlightRegion(null); setZoom(1); setDrag(null); setDrawMode(true);
    try {
      const data = await api<DetailResponse>(`/reverse-analyses/${id}`);
      if (selectedIdRef.current !== id) return;
      setDetail(data);
      setMode(data.analysis.mode);
      setPrompt(data.analysis.prompt || "");
      setRegions(Array.isArray(data.analysis.regions) ? data.analysis.regions : []);
      setActiveImageId(data.images[0]?.id || "");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Không mở được phân tích.", "Could not open this analysis.", "無法開啟分析。"));
    } finally { setLoadingDetail(false); }
  }

  useEffect(() => {
    if (!signedIn) return;
    void loadAnalyses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  useEffect(() => {
    if (!initialAnalysisId || selectedIdRef.current === initialAnalysisId || initialAppliedRef.current === initialAnalysisId) return;
    if (analyses.some((item) => item.id === initialAnalysisId)) {
      initialAppliedRef.current = initialAnalysisId;
      void selectAnalysis(initialAnalysisId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAnalysisId, analyses]);

  useEffect(() => {
    const urls: Record<string, string> = {};
    let cancelled = false;
    setImageUrls({});
    if (!detail) return;
    const analysisId = detail.analysis.id;
    void (async () => {
      for (const image of detail.images) {
        try {
          const response = await fetch(apiUrl(`/reverse-analyses/${analysisId}/images/${image.id}/content`), {
            headers: token() ? { authorization: `Bearer ${token()}` } : {},
          });
          if (!response.ok || cancelled) continue;
          const blob = await response.blob();
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          urls[image.id] = url;
          setImageUrls((prev) => ({ ...prev, [image.id]: url }));
        } catch { /* the thumbnail simply stays unavailable */ }
      }
    })();
    return () => { cancelled = true; Object.values(urls).forEach((url) => URL.revokeObjectURL(url)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail?.analysis.id, detail?.images.map((image) => image.id).join(",")]);

  /* ------------------------------------------------------------------ */
  /* CRUD                                                                */
  /* ------------------------------------------------------------------ */
  async function createAnalysis() {
    const title = newTitle.trim();
    if (!title) { setListError(t("Nhập tên phân tích.", "Enter an analysis title.", "請輸入分析名稱。")); return; }
    setCreating(true); setListError("");
    try {
      const result = await api<{ analysis: AnalysisDetail }>("/reverse-analyses", {
        method: "POST",
        body: JSON.stringify({ title, projectId: newProjectId || null, prompt: newPrompt, mode: "beginner", language }),
      });
      const created = { ...result.analysis, regions: Array.isArray(result.analysis.regions) ? result.analysis.regions : [], result: null };
      const summary: AnalysisSummary = {
        id: created.id, title: created.title, project_id: created.project_id, mode: created.mode, language: created.language,
        prompt: created.prompt, has_result: false, image_count: 0, created_at: created.created_at, updated_at: created.updated_at,
      };
      setAnalyses((prev) => [summary, ...prev]);
      setSelectedId(created.id); selectedIdRef.current = created.id;
      setDetail({ analysis: created, images: [] });
      setMode("beginner"); setPrompt(created.prompt || ""); setRegions([]); setActiveImageId(""); setNewTitle(""); setNewPrompt("");
      setAnalyzeError(""); setUploadError("");
      setNotice(t("Đã tạo phiên phân tích. Hãy tải ảnh thành phẩm lên.", "Analysis session created. Upload your product image(s).", "分析工作已建立，請上傳成品圖片。"));
    } catch (error) {
      setListError(error instanceof Error ? error.message : t("Không tạo được phân tích.", "Could not create the analysis.", "無法建立分析。"));
    } finally { setCreating(false); }
  }

  async function deleteAnalysis(id: string, title: string) {
    if (busy || uploadBusy) return;
    if (!window.confirm(t(`Xóa phân tích "${title}" và toàn bộ ảnh, hướng dẫn đã lưu? Không thể hoàn tác.`, `Delete "${title}" with its images and saved guide? This cannot be undone.`, `刪除「${title}」及其圖片與已儲存指南？此操作無法復原。`))) return;
    try {
      await api(`/reverse-analyses/${id}`, { method: "DELETE" });
      const remaining = analyses.filter((item) => item.id !== id);
      setAnalyses(remaining);
      if (selectedIdRef.current === id) {
        setDetail(null); setSelectedId(""); selectedIdRef.current = "";
        if (remaining.length) void selectAnalysis(remaining[0].id);
      }
      setNotice(t("Đã xóa phiên phân tích.", "Analysis deleted.", "分析已刪除。"));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Không xóa được phân tích.", "Could not delete the analysis.", "無法刪除分析。"));
    }
  }

  async function changeProject(projectId: string) {
    if (!detail) return;
    try {
      const result = await api<{ analysis: AnalysisDetail }>(`/reverse-analyses/${detail.analysis.id}`, { method: "PATCH", body: JSON.stringify({ projectId: projectId || null }) });
      setDetail((prev) => prev ? { ...prev, analysis: { ...prev.analysis, project_id: result.analysis.project_id } } : prev);
      setAnalyses((prev) => prev.map((item) => item.id === detail.analysis.id ? { ...item, project_id: result.analysis.project_id } : item));
      setNotice(t("Đã cập nhật dự án liên kết.", "Linked project updated.", "已更新連結的專案。"));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Không cập nhật được dự án liên kết.", "Could not update linked project.", "無法更新連結的專案。"));
    }
  }

  async function uploadImageArray(files: File[]) {
    const currentDetail = detailRef.current;
    if (!files.length || !currentDetail) return;
    const remaining = 6 - currentDetail.images.length;
    if (remaining <= 0) { setUploadError(t("Mỗi phân tích hỗ trợ tối đa 6 ảnh.", "Each analysis supports up to 6 images.", "每項分析最多支援 6 張圖片。")); return; }
    setUploadBusy(true); setUploadError("");
    let uploaded = 0;
    try {
      for (const file of files.slice(0, remaining)) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          setUploadError(t(`"${file.name}" không phải PNG, JPG hoặc WEBP.`, `"${file.name}" is not a PNG, JPG or WEBP image.`, `「${file.name}」不是 PNG、JPG 或 WEBP 圖片。`));
          continue;
        }
        if (file.size > 3 * 1024 * 1024) {
          setUploadError(t(`"${file.name}" vượt quá 3 MB. Hãy nén ảnh rồi thử lại.`, `"${file.name}" is larger than 3 MB. Compress it and retry.`, `「${file.name}」超過 3 MB，請壓縮後再試。`));
          continue;
        }
        const form = new FormData();
        form.append("image", file);
        try {
          const result = await api<{ image: ReverseImage }>(`/reverse-analyses/${currentDetail.analysis.id}/images`, { method: "POST", body: form });
          uploaded++;
          setDetail((prev) => prev ? { ...prev, images: [...prev.images, result.image] } : prev);
          setActiveImageId((current) => current || result.image.id);
          setAnalyses((prev) => prev.map((item) => item.id === currentDetail.analysis.id ? { ...item, image_count: item.image_count + 1, updated_at: new Date().toISOString() } : item));
        } catch (error) {
          setUploadError(error instanceof Error ? error.message : t("Không tải được ảnh lên.", "Could not upload the image.", "無法上傳圖片。"));
        }
      }
      if (uploaded > 0) setNotice(t(`Đã tải lên ${uploaded} ảnh.`, `${uploaded} image(s) uploaded.`, `已上傳 ${uploaded} 張圖片。`));
      if (files.length > remaining) setUploadError(t("Chỉ tải lên số ảnh còn trống để giữ giới hạn 6 ảnh.", "Only the remaining slots were used to respect the 6-image limit.", "僅上傳剩餘名額以維持 6 張圖片上限。"));
    } finally { setUploadBusy(false); }
  }

  async function handleImageFiles(fileList: FileList | null) {
    await uploadImageArray(Array.from(fileList || []));
  }

  async function pasteFromClipboard() {
    setUploadError("");
    if (!detailRef.current) {
      setUploadError(t("Hãy chọn hoặc tạo một phiên phân tích trước khi dán ảnh.", "Select or create an analysis session first.", "請先選擇或建立分析工作。"));
      return;
    }
    if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
      setNotice(t("Hãy nhấn Ctrl+V trực tiếp trên bàn phím để dán ảnh!", "Press Ctrl+V directly on your keyboard to paste!", "請直接按鍵盤 Ctrl+V 貼上圖片！"));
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
          pasted.push(new File([blob], `pasted-image-${Date.now()}-${index++}.${ext}`, { type: imgType }));
        }
      }
      if (!pasted.length) {
        setUploadError(t("Clipboard chưa có ảnh. Hãy sao chép ảnh từ bất kỳ đâu rồi nhấn Ctrl+V.", "No image in clipboard. Copy an image anywhere and press Ctrl+V.", "剪貼簿中沒有圖片，請複製圖片後再按 Ctrl+V。"));
        return;
      }
      await uploadImageArray(pasted);
    } catch {
      setNotice(t("Hãy nhấn Ctrl+V trực tiếp trên bàn phím để dán ảnh!", "Press Ctrl+V directly on your keyboard to paste!", "請直接按鍵盤 Ctrl+V 貼上圖片！"));
    }
  }

  useEffect(() => {
    if (!signedIn) return;
    function onPaste(event: ClipboardEvent) {
      if (!detailRef.current) return;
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
          if (["image/png", "image/jpeg", "image/webp"].includes(file.type)) pasted.push(file);
        }
      }
      if (pasted.length > 0) {
        event.preventDefault();
        void uploadImageArray(pasted);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [signedIn, language]);

  async function deleteImage(image: ReverseImage) {
    if (!detail || busy || uploadBusy) return;
    try {
      await api(`/reverse-analyses/${detail.analysis.id}/images/${image.id}`, { method: "DELETE" });
      const wasFirst = detail.images[0]?.id === image.id;
      setDetail((prev) => prev ? { ...prev, images: prev.images.filter((entry) => entry.id !== image.id) } : prev);
      setAnalyses((prev) => prev.map((item) => item.id === detail.analysis.id ? { ...item, image_count: Math.max(0, item.image_count - 1) } : item));
      if (activeImageId === image.id) setActiveImageId(detail.images.find((entry) => entry.id !== image.id)?.id || "");
      if (wasFirst && regions.length) {
        setRegions([]);
        setNotice(t("Đã xóa ảnh tham chiếu đầu tiên nên các vùng đã đánh dấu cũng được xóa. Hãy đánh dấu lại nếu cần.", "The first reference image was removed, so marked regions were cleared. Mark again if needed.", "第一張參考圖已刪除，標記區域也一併清除，如需請重新標記。"));
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : t("Không xóa được ảnh.", "Could not remove the image.", "無法移除圖片。"));
    }
  }

  /* ------------------------------------------------------------------ */
  /* Region marking                                                      */
  /* ------------------------------------------------------------------ */
  const activeImage = detail ? detail.images.find((image) => image.id === activeImageId) || detail.images[0] : undefined;
  const isFirstImage = Boolean(detail && activeImage && detail.images[0]?.id === activeImage.id);
  const result = detail?.analysis.result || null;
  const resultVisible = Boolean(result) && detail?.analysis.language === language;
  const aiRegions = resultVisible ? asArray(result?.visualGuidance?.regions) : [];

  function eventPoint(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: clamp((event.clientX - rect.left) / Math.max(1, rect.width)), y: clamp((event.clientY - rect.top) / Math.max(1, rect.height)) };
  }
  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!drawMode || !isFirstImage || busy) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = eventPoint(event);
    setDrag({ startX: point.x, startY: point.y, curX: point.x, curY: point.y });
  }
  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag) return;
    const point = eventPoint(event);
    setDrag((prev) => prev ? { ...prev, curX: point.x, curY: point.y } : prev);
  }
  function onPointerUp() {
    if (!drag) return;
    const x = Math.min(drag.startX, drag.curX);
    const y = Math.min(drag.startY, drag.curY);
    const width = Math.abs(drag.curX - drag.startX);
    const height = Math.abs(drag.curY - drag.startY);
    setDrag(null);
    if (width < 0.02 || height < 0.02) return;
    if (regions.length >= 12) {
      setUploadError(t("Tối đa 12 vùng đánh dấu cho mỗi phân tích.", "Up to 12 marked regions per analysis.", "每項分析最多標記 12 個區域。"));
      return;
    }
    setRegions((prev) => [...prev, { label: `${t("Vùng", "Region", "區域")} ${prev.length + 1}`, x: round4(x), y: round4(y), width: round4(width), height: round4(height) }]);
  }
  function dragRect() {
    if (!drag) return null;
    return { x: Math.min(drag.startX, drag.curX), y: Math.min(drag.startY, drag.curY), width: Math.abs(drag.curX - drag.startX), height: Math.abs(drag.curY - drag.startY) };
  }

  /* ------------------------------------------------------------------ */
  /* Analysis                                                            */
  /* ------------------------------------------------------------------ */
  async function analyze() {
    if (!detail || busy) return;
    setAnalyzeError(""); setBusy(true);
    try {
      const payload = { mode, prompt, language, regions };
      const response = await api<{ analysis: AnalysisDetail }>(`/reverse-analyses/${detail.analysis.id}/analyze`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const updated = response.analysis;
      setDetail((prev) => prev ? { ...prev, analysis: { ...prev.analysis, ...updated, regions: Array.isArray(updated.regions) ? updated.regions : prev.analysis.regions } } : prev);
      setRegions(Array.isArray(updated.regions) ? updated.regions : regions);
      setMode(updated.mode || mode);
      setPrompt(updated.prompt ?? prompt);
      setAnalyses((prev) => prev.map((item) => item.id === detail.analysis.id ? {
        ...item, has_result: true, mode: updated.mode || mode, language: updated.language || language,
        prompt: updated.prompt ?? prompt, updated_at: new Date().toISOString(),
      } : item));
      setNotice(t("Đã phân tích xong ảnh và lưu hướng dẫn tái tạo.", "Image analysis finished and the reconstruction guide was saved.", "圖片分析完成，重建指南已儲存。"));
    } catch (error) {
      setAnalyzeError(error instanceof Error ? error.message : t("Không phân tích được ảnh.", "Could not analyze the images.", "無法分析圖片。"));
    } finally { setBusy(false); }
  }

  /* ------------------------------------------------------------------ */
  /* Copy helpers                                                        */
  /* ------------------------------------------------------------------ */
  const modeText = (value: Mode) => tx(language, ...MODE_LABEL[value]);
  const confidenceLabel = (value?: string) => {
    const normalized = (value || "").toLowerCase();
    if (normalized === "high") return t("Cao", "High", "高");
    if (normalized === "low") return t("Thấp", "Low", "低");
    if (normalized === "medium") return t("Trung bình", "Medium", "中");
    return t("Chưa rõ", "Unclear", "未知");
  };
  const confidenceClass = (value?: string) => {
    const normalized = (value || "").toLowerCase();
    return normalized === "high" ? "high" : normalized === "low" ? "low" : "medium";
  };
  const modesAndPromptDirty = Boolean(detail?.analysis.result && (mode !== detail.analysis.mode || prompt !== detail.analysis.prompt || detail.analysis.language !== language));
  const regionsDirty = Boolean(detail && JSON.stringify(regions) !== JSON.stringify(detail.analysis.regions || []));
  const savedRegions = detail ? detail.analysis.regions || [] : [];
  const visibleSavedRegions = showMarks ? regions : [];
  const stageImageReady = activeImage ? imageUrls[activeImage.id] : "";
  const modeCopy = language === "vi" ? "Phòng phân tích ảnh ngược" : language === "zh-TW" ? "影像逆向分析工作室" : "Image reverse-engineering studio";
  const steps = asArray(result?.steps);
  const aiGuideRegions = resultVisible ? aiRegions : [];

  if (!signedIn) {
    return (
      <section className="studio-page reverse-studio">
        <header className="studio-header">
          <div className="studio-eyebrow"><span>Studio 02</span><i />{modeCopy}</div>
          <h1>{t("Nhìn thành phẩm, hiểu cách tạo ra nó.", "See the finished product. Reconstruct how it was made.", "看見成品，反推製作方法。")}</h1>
          <p>{t("Tải ảnh thành phẩm, đánh dấu vùng cần chú ý và nhận hướng dẫn tái tạo ba giai đoạn Chuẩn bị → Thực hiện → Hoàn thiện theo năm chế độ học.", "Upload product images, mark the regions that matter and receive a three-phase reconstruction guide — Prepare → Execute → Finish — in five learning modes.", "上傳成品圖片、標記重點區域，取得準備 → 執行 → 完成三階段重建指南，並支援五種學習模式。")}</p>
        </header>
        <div className="studio-gate">
          <div className="studio-gate-index">02</div>
          <div>
            <h2>{t("Đăng nhập để mở phòng phân tích ảnh", "Sign in to open the image studio", "登入以開啟影像工作室")}</h2>
            <p>{t("Ảnh và hướng dẫn được lưu riêng theo tài khoản. AI nêu rõ phần quan sát trực tiếp, giả định và giới hạn thay vì khẳng định chắc chắn khi ảnh không đủ thông tin.", "Images and guides are stored privately per account. The AI separates direct observation, assumptions and limits instead of claiming certainty when the image lacks evidence.", "圖片與指南依帳號私人儲存，AI 會區分直接觀察、假設與限制，不會在證據不足時妄下結論。")}</p>
            <button className="btn btn-primary" onClick={onSignIn}>{t("Đăng nhập", "Sign in", "登入")} <ChevronRight size={15} /></button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="studio-page reverse-studio">
      <header className="studio-header">
        <div className="studio-eyebrow"><span>Studio 02</span><i />{modeCopy}</div>
        <div className="studio-header-row">
          <div>
            <h1>{t("Phòng phân tích ảnh thành phẩm", "Image reverse-engineering studio", "成品影像逆向分析室")}</h1>
            <p>{t("Ảnh gốc là trung tâm: đánh dấu vùng, xem trước khi phân tích, rồi đọc kết quả theo từng lớp quan sát – giả định – giới hạn – quy trình – kiểm tra.", "The source image stays central: mark regions, inspect before analysis, then read results as layers of observation, assumptions, limits, procedure and quality checks.", "以原始圖片為核心：標記區域、分析前檢視，再依觀察、假設、限制、流程與檢查等層次閱讀結果。")}</p>
          </div>
          <div className="studio-status-rail">
            <span className="status-chip ok"><Layers3 size={13} />{analyses.length} {t("phiên phân tích", "analyses", "項分析")}</span>
            <span className="status-chip"><ImageIcon size={13} />{t("Tối đa 6 ảnh · 3 MB/ảnh", "Up to 6 images · 3 MB each", "最多 6 張 · 每張 3 MB")}</span>
          </div>
        </div>
      </header>

      {notice && <div className="studio-notice" role="status"><Check size={14} /><span>{notice}</span></div>}

      <div className="reverse-layout">
        <aside className="studio-panel reverse-library">
          <div className="panel-heading"><span className="panel-index">A</span><h2>{t("Phiên phân tích", "Analysis index", "分析索引")}</h2></div>
          <form className="lecture-create" onSubmit={(event) => { event.preventDefault(); void createAnalysis(); }}>
            <label className="field-label" htmlFor="reverse-title">{t("Tên phân tích", "Analysis title", "分析名稱")}</label>
            <input id="reverse-title" className="text-input" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder={t("VD: Bản đồ NDVI Đào Viên", "e.g. Taoyuan NDVI map", "例如：桃園 NDVI 地圖")} maxLength={200} />
            <label className="field-label" htmlFor="reverse-project">{t("Dự án liên kết", "Linked project", "連結專案")}</label>
            <select id="reverse-project" className="text-input" value={newProjectId} onChange={(event) => setNewProjectId(event.target.value)}>
              <option value="">{t("Không liên kết", "None", "不連結")}</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select>
            <label className="field-label" htmlFor="reverse-new-prompt">{t("Yêu cầu ban đầu", "Initial requirements", "初始需求")}</label>
            <textarea id="reverse-new-prompt" className="text-input" rows={2} value={newPrompt} onChange={(event) => setNewPrompt(event.target.value)} placeholder={t("VD: Muốn tạo lại bản đồ này trong QGIS", "e.g. I want to recreate this map in QGIS", "例如：想在 QGIS 重製這張地圖")} maxLength={4000} />
            {listError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{listError}</span></div>}
            <button className="btn btn-primary btn-block" type="submit" disabled={creating || busy || uploadBusy}>{creating ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}{creating ? t("Đang tạo...", "Creating...", "建立中...") : t("Tạo phiên phân tích", "Create analysis", "建立分析")}</button>
          </form>

          <div className="lecture-list-head"><span>{t("Đã lưu", "Saved", "已儲存")}</span><b>{analyses.length.toString().padStart(2, "0")}</b></div>
          {loadingList && <div className="loading-line"><Loader2 size={15} className="spin" />{t("Đang tải...", "Loading...", "載入中...")}</div>}
          {!loadingList && !analyses.length && <p className="panel-empty">{t("Chưa có phiên phân tích. Tạo phiên đầu tiên ở phía trên.", "No analyses yet. Create your first session above.", "尚無分析，請在上方建立第一項。")}</p>}
          <div className="lecture-list">
            {analyses.map((item) => (
              <div key={item.id} className={`lecture-item ${item.id === selectedId ? "active" : ""}`}>
                <button className="lecture-item-main" onClick={() => void selectAnalysis(item.id)} disabled={busy || uploadBusy}>
                  <span className="lecture-item-title">{item.title}</span>
                  <span className="lecture-item-meta"><Clock3 size={12} />{formatDate(item.updated_at, locale)} · {item.image_count} {t("ảnh", "images", "張圖")} · {modeText(item.mode)}</span>
                  <span className="lecture-item-tags">
                    {item.has_result && <em>{t("có hướng dẫn", "guide ready", "已有指南")}</em>}
                    {item.project_id && <em className="project">{t("đã liên kết dự án", "project linked", "已連結專案")}</em>}
                  </span>
                </button>
                <button className="icon-action danger" title={t("Xóa phân tích", "Delete analysis", "刪除分析")} aria-label={t("Xóa phân tích", "Delete analysis", "刪除分析")} onClick={() => void deleteAnalysis(item.id, item.title)} disabled={busy || uploadBusy}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </aside>

        <div className="reverse-main">
          {!detail && !loadingDetail && (
            <section className="studio-panel">
              <div className="panel-empty rich"><ImageIcon size={24} /><b>{t("Chọn hoặc tạo một phiên phân tích", "Select or create an analysis session", "選擇或建立分析工作")}</b><p>{t("Mỗi phiên lưu ảnh, vùng đánh dấu, chế độ học và hướng dẫn tái tạo trong Workspace của bạn.", "Each session stores images, marked regions, learning mode and the reconstruction guide in your workspace.", "每項分析會將圖片、標記區域、學習模式與重建指南儲存於您的工作區。")}</p></div>
            </section>
          )}
          {loadingDetail && <section className="studio-panel"><div className="loading-line"><Loader2 size={16} className="spin" />{t("Đang mở phiên phân tích...", "Opening analysis session...", "正在開啟分析工作...")}</div></section>}

          {detail && (
            <>
              <section className="studio-panel rev-config">
                <div className="rev-config-head">
                  <div className="panel-heading"><span className="panel-index">B</span><h2>{detail.analysis.title}</h2></div>
                  <div className="rev-config-actions">
                    <label className="inline-select">
                      <span className="meta-label">{t("Dự án liên kết", "Linked project", "連結專案")}</span>
                      <select className="text-input" value={detail.analysis.project_id || ""} onChange={(event) => void changeProject(event.target.value)} disabled={busy || uploadBusy}>
                        <option value="">{t("Không liên kết", "None", "不連結")}</option>
                        {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
                      </select>
                    </label>
                    <button className="btn btn-primary" onClick={() => void analyze()} disabled={busy || uploadBusy || !detail.images.length}>
                      {busy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                      {busy ? t("Đang phân tích ảnh...", "Analyzing images...", "正在分析圖片...") : detail.analysis.result ? t("Phân tích lại", "Re-analyze", "重新分析") : t("Phân tích ảnh", "Analyze images", "分析圖片")}
                    </button>
                  </div>
                </div>
                <div className="mode-picker" role="group" aria-label={t("Chế độ học", "Learning mode", "學習模式")}>
                  {MODES.map((item) => (
                    <button key={item} type="button" className={`mode-option ${mode === item ? "active" : ""}`} aria-pressed={mode === item} onClick={() => setMode(item)} disabled={busy}>
                      <span className="mode-dot" />{modeText(item)}
                    </button>
                  ))}
                </div>
                <div className="rev-prompt-row">
                  <label htmlFor="reverse-prompt">{t("Yêu cầu thêm cho AI", "Extra requirements for the AI", "給 AI 的補充要求")}</label>
                  <textarea id="reverse-prompt" className="text-input" rows={2} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={t("VD: Tôi chỉ có QGIS và ảnh Landsat; hãy ưu tiên quy trình miễn phí.", "e.g. I only have QGIS and Landsat imagery; prefer a free workflow.", "例如：我只有 QGIS 與 Landsat 影像，請優先提供免費流程。")} disabled={busy} maxLength={4000} />
                </div>
                {(modesAndPromptDirty || regionsDirty) && detail.analysis.result && (
                  <div className="inline-note warn"><AlertCircle size={14} /><span>{t("Bạn đã thay đổi chế độ, yêu cầu hoặc vùng đánh dấu. Bấm Phân tích lại để áp dụng vào kết quả mới.", "You changed the mode, requirements or marked regions. Click Re-analyze to apply them to a fresh result.", "您已變更模式、需求或標記區域，請按重新分析以套用至新結果。")}</span></div>
                )}
                {analyzeError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{analyzeError}</span></div>}
              </section>

              <div className="rev-workbench">
                <section className="studio-panel rev-input-panel">
                  <div className="panel-heading"><span className="panel-index">C</span><h2>{t("Trước phân tích · Ảnh gốc", "Before analysis · Source images", "分析前 · 原始圖片")}</h2><span className="panel-meta">{detail.images.length}/6</span></div>
                  <div className="rev-upload-actions">
                    <button className="btn btn-secondary btn-small" onClick={() => void pasteFromClipboard()} disabled={uploadBusy || busy || detail.images.length >= 6}><ClipboardPaste size={14} />{t("Dán ảnh (Ctrl+V)", "Paste (Ctrl+V)", "貼上圖片")}</button>
                    <button className="btn btn-secondary btn-small" onClick={() => fileInputRef.current?.click()} disabled={uploadBusy || busy || detail.images.length >= 6}><Upload size={14} />{uploadBusy ? t("Đang tải ảnh...", "Uploading...", "上傳中...") : t("Tải nhiều ảnh", "Upload images", "上傳圖片")}</button>
                    <button className="btn btn-ghost btn-small" onClick={() => cameraInputRef.current?.click()} disabled={uploadBusy || busy || detail.images.length >= 6}><Camera size={14} />{t("Chụp ảnh", "Take photo", "拍照")}</button>
                    <span className="upload-spec">Ctrl+V · PNG · JPG · WEBP · ≤ 3 MB</span>
                    <input ref={fileInputRef} type="file" hidden multiple accept="image/png,image/jpeg,image/webp" onChange={(event) => { void handleImageFiles(event.target.files); event.target.value = ""; }} />
                    <input ref={cameraInputRef} type="file" hidden accept="image/png,image/jpeg,image/webp" capture="environment" onChange={(event) => { void handleImageFiles(event.target.files); event.target.value = ""; }} />
                  </div>
                  {uploadError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{uploadError}</span></div>}

                  {!detail.images.length ? (
                    <div
                      className="rev-dropzone"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); void handleImageFiles(e.dataTransfer.files); }}
                    >
                      <ImageIcon size={30} />
                      <b>{t("Chưa có ảnh thành phẩm — Sao chép ảnh bất kỳ đâu rồi bấm Ctrl+V", "No product images yet — Copy any image and press Ctrl+V", "尚無成品圖片 — 複製圖片後按 Ctrl+V 即可貼上")}</b>
                      <p>{t("Dán ảnh trực tiếp bằng Ctrl+V (từ web, Zalo, Word, thư mục, chụp màn hình) hoặc chọn tệp từ thiết bị. Ảnh đầu tiên là ảnh tham chiếu để đánh dấu vùng.", "Paste images directly with Ctrl+V from anywhere, drag & drop, or choose files. The first image is the reference for marking regions.", "可直接按 Ctrl+V 從任意位置貼上圖片、拖曳或選擇檔案；第一張圖片作為標記區域的參考圖。")}</p>
                      <div className="rev-dropzone-actions">
                        <button className="btn btn-primary" onClick={() => void pasteFromClipboard()}><ClipboardPaste size={15} />{t("Dán ảnh (Ctrl+V)", "Paste image (Ctrl+V)", "貼上圖片 (Ctrl+V)")}</button>
                        <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}><Upload size={15} />{t("Chọn ảnh từ thiết bị", "Choose images", "從裝置選擇圖片")}</button>
                        <button className="btn btn-secondary" onClick={() => cameraInputRef.current?.click()}><Camera size={15} />{t("Chụp từ camera", "Use camera", "使用相機拍照")}</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="rev-filmstrip">
                        {detail.images.map((image, index) => (
                          <div key={image.id} className={`rev-thumb ${activeImage?.id === image.id ? "active" : ""}`}>
                            <button className="rev-thumb-main" onClick={() => setActiveImageId(image.id)} title={image.original_name}>
                              {imageUrls[image.id] ? <img src={imageUrls[image.id]} alt={image.original_name} /> : <Loader2 size={16} className="spin" />}
                              <span>{String(index + 1).padStart(2, "0")}</span>
                            </button>
                            <button className="rev-thumb-remove" title={t("Xóa ảnh", "Remove image", "移除圖片")} aria-label={t("Xóa ảnh", "Remove image", "移除圖片")} onClick={() => void deleteImage(image)} disabled={busy || uploadBusy}><X size={12} /></button>
                          </div>
                        ))}
                      </div>

                      <div className="rev-stage-toolbar">
                        <div className="zoom-group">
                          <button className="tool-button" onClick={() => setZoom((value) => clamp(value - 0.25, 1, 3))} disabled={zoom <= 1} title={t("Thu nhỏ", "Zoom out", "縮小")}><ZoomOut size={15} /></button>
                          <span>{Math.round(zoom * 100)}%</span>
                          <button className="tool-button" onClick={() => setZoom((value) => clamp(value + 0.25, 1, 3))} disabled={zoom >= 3} title={t("Phóng to", "Zoom in", "放大")}><ZoomIn size={15} /></button>
                          <button className="tool-button" onClick={() => setZoom(1)} disabled={zoom === 1} title={t("Đặt lại thu phóng", "Reset zoom", "重設縮放")}><RotateCcw size={14} /></button>
                        </div>
                        <div className="layer-toggles">
                          <button className={`tool-button wide ${drawMode ? "active" : ""}`} onClick={() => setDrawMode((value) => !value)} disabled={!isFirstImage || busy} title={t("Kéo trên ảnh để đánh dấu vùng", "Drag on the image to mark a region", "在圖片上拖曳以標記區域")}><Crosshair size={14} />{t("Đánh dấu vùng", "Mark region", "標記區域")}</button>
                          <button className={`tool-button wide ${showMarks ? "active" : ""}`} onClick={() => setShowMarks((value) => !value)}><Eye size={14} />{t("Vùng của tôi", "My marks", "我的標記")}</button>
                          {aiGuideRegions.length > 0 && <button className={`tool-button wide ${showAiRegions ? "active" : ""}`} onClick={() => setShowAiRegions((value) => !value)}><EyeOff size={14} />{t("Gợi ý AI", "AI guidance", "AI 指引")}</button>}
                        </div>
                      </div>

                      <div className="rev-stage-scroll">
                        <div className="rev-stage" style={{ width: `${zoom * 100}%` }}>
                          {stageImageReady ? (
                            <img src={stageImageReady} alt={activeImage?.original_name || t("Ảnh tham chiếu", "Reference image", "參考圖片")} draggable={false} />
                          ) : (
                            <div className="rev-stage-loading"><Loader2 size={20} className="spin" /><span>{t("Đang tải ảnh...", "Loading image...", "正在載入圖片...")}</span></div>
                          )}
                          <div
                            ref={stageLayerRef}
                            className={`rev-mark-layer ${isFirstImage && drawMode ? "drawing" : ""}`}
                            onPointerDown={onPointerDown}
                            onPointerMove={onPointerMove}
                            onPointerUp={onPointerUp}
                            onPointerCancel={() => setDrag(null)}
                          >
                            {isFirstImage && showMarks && visibleSavedRegions.map((region, index) => (
                              <div key={index} className="mark-badge user" style={{ left: `${region.x * 100}%`, top: `${region.y * 100}%`, width: `${region.width * 100}%`, height: `${region.height * 100}%` }}>
                                <span>{index + 1}</span>
                                <em>{region.label}</em>
                              </div>
                            ))}
                            {isFirstImage && showAiRegions && aiGuideRegions.map((region, index) => (
                              <div key={`ai-${index}`} className={`mark-badge ai ${highlightRegion === index ? "highlight" : ""}`} style={{ left: `${clamp(region.x) * 100}%`, top: `${clamp(region.y) * 100}%`, width: `${clamp(region.width) * 100}%`, height: `${clamp(region.height) * 100}%` }}>
                                <span>{String.fromCharCode(65 + (index % 26))}</span>
                                <em>{region.label}</em>
                              </div>
                            ))}
                            {drag && (() => { const rect = dragRect(); return rect ? <div className="mark-badge draft" style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.width * 100}%`, height: `${rect.height * 100}%` }} /> : null; })()}
                          </div>
                        </div>
                      </div>
                      {!isFirstImage && <p className="stage-note"><AlertCircle size={13} />{t("Vùng đánh dấu và gợi ý AI áp dụng trên ảnh tham chiếu số 01. Chọn ảnh 01 để đánh dấu; ảnh này chỉ dùng để xem và phóng to.", "Marked regions and AI guidance apply to reference image 01. Select image 01 to draw; this image is view-only.", "標記區域與 AI 指引套用於第 01 張參考圖；請選擇第 01 張以標記，此張僅供檢視與縮放。")}</p>}
                      {isFirstImage && <p className="stage-note"><Crosshair size={13} />{t("Giữ và kéo trên ảnh để khoanh vùng cần chú ý (ví dụ: chú giải, thang màu, lỗi ký hiệu). Bạn có thể sửa nhãn bên dưới.", "Press and drag on the image to outline a region of interest (legend, colour ramp, symbol issue). Edit labels below.", "在圖片上按住拖曳以圈選重點區域（圖例、色帶、符號問題），可在下方修改標籤。")}</p>}

                      <div className="marks-editor">
                        <div className="marks-head"><b>{t("Vùng đã đánh dấu", "Marked regions", "已標記區域")} <span>{regions.length}/12</span></b>{regions.length > 0 && <button className="text-button" onClick={() => setRegions([])} disabled={busy}>{t("Xóa tất cả", "Clear all", "全部清除")}</button>}</div>
                        {regions.length === 0 && <p className="panel-empty compact">{t("Chưa có vùng nào. Đánh dấu là tùy chọn nhưng giúp AI tập trung đúng chi tiết.", "No regions yet. Marking is optional but helps the AI focus on the right details.", "尚無標記。標記為選填，但有助於 AI 聚焦正確細節。")}</p>}
                        {regions.map((region, index) => (
                          <div className="mark-row" key={index}>
                            <span className="mark-index">{index + 1}</span>
                            <input className="text-input" value={region.label} maxLength={120} aria-label={t("Nhãn vùng", "Region label", "區域標籤")} onChange={(event) => setRegions((prev) => prev.map((entry, entryIndex) => entryIndex === index ? { ...entry, label: event.target.value } : entry))} disabled={busy} />
                            <small>{Math.round(region.x * 100)}%, {Math.round(region.y * 100)}% · {Math.round(region.width * 100)}×{Math.round(region.height * 100)}%</small>
                            <button className="icon-action danger" title={t("Xóa vùng", "Delete region", "刪除區域")} aria-label={t("Xóa vùng", "Delete region", "刪除區域")} onClick={() => setRegions((prev) => prev.filter((_, entryIndex) => entryIndex !== index))} disabled={busy}><Trash2 size={13} /></button>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>

                <section className="studio-panel rev-result-panel">
                  <div className="panel-heading"><span className="panel-index">D</span><h2>{t("Sau phân tích · Hướng dẫn tái tạo", "After analysis · Reconstruction guide", "分析後 · 重建指南")}</h2>{resultVisible && <span className="panel-meta">{modeText(detail.analysis.mode)} · {detail.analysis.language}</span>}</div>

                  {busy && <div className="loading-block"><Loader2 size={20} className="spin" /><b>{t("AI đang quan sát ảnh và dựng lại quy trình...", "AI is inspecting the images and reconstructing the workflow...", "AI 正在觀察圖片並重建流程...")}</b><span>{t("Kết quả gồm quan sát, giả định, giới hạn, 3 giai đoạn và danh sách kiểm tra. Thường mất 10–40 giây.", "Result includes observations, assumptions, limits, 3 phases and checks. Usually takes 10–40 seconds.", "結果包含觀察、假設、限制、三階段與檢查清單，通常需 10–40 秒。")}</span></div>}

                  {!busy && !detail.analysis.result && (
                    <div className="rev-empty-guide">
                      <b>{t("Chưa có kết quả phân tích", "No analysis result yet", "尚無分析結果")}</b>
                      <ol>
                        <li><span>01</span><div><b>{t("Tải ảnh thành phẩm", "Upload product images", "上傳成品圖片")}</b><p>{t("Ảnh đầu tiên là ảnh tham chiếu; có thể thêm tối đa 6 ảnh PNG, JPG hoặc WEBP.", "The first image is the reference; add up to 6 PNG, JPG or WEBP images.", "第一張為參考圖，最多可加 6 張 PNG、JPG 或 WEBP 圖片。")}</p></div></li>
                        <li><span>02</span><div><b>{t("Đánh dấu vùng và chọn chế độ học", "Mark regions and choose a learning mode", "標記區域並選擇學習模式")}</b><p>{t("Khoanh chú giải, thang màu hoặc chi tiết bạn muốn AI giải thích; chọn một trong 5 chế độ.", "Outline the legend, colour ramp or detail you want explained; pick one of 5 modes.", "圈選圖例、色帶或想深入了解的細節，並選擇 5 種模式之一。")}</p></div></li>
                        <li><span>03</span><div><b>{t("Phân tích ảnh", "Analyze images", "分析圖片")}</b><p>{t("AI trả về hướng dẫn 3 giai đoạn kèm mức độ chắc chắn, không bịa chi tiết không thấy trong ảnh.", "The AI returns a 3-phase guide with confidence levels and never invents details absent from the image.", "AI 會傳回含信心程度的 3 階段指南，不會捏造圖片中看不到的細節。")}</p></div></li>
                      </ol>
                    </div>
                  )}

                  {!busy && detail.analysis.result && !resultVisible && (
                    <div className="language-gate">
                      <AlertCircle size={18} />
                      <div>
                        <b>{t("Kết quả phân tích đã lưu thuộc ngôn ngữ khác.", "The saved analysis uses a different language.", "已儲存的分析結果使用其他語言。")}</b>
                        <p>{t("Để giữ một ngôn ngữ duy nhất trên trang, kết quả cũ được ẩn. Hãy phân tích lại bằng ngôn ngữ giao diện hiện tại (ảnh và vùng đánh dấu vẫn được giữ).", "To keep one language per page, the old result is hidden. Re-analyze in the current interface language; your images and marked regions are kept.", "為維持頁面單一語言，舊結果已隱藏，請以目前介面語言重新分析（圖片與標記會保留）。")}</p>
                        <button className="btn btn-primary" onClick={() => void analyze()} disabled={busy || !detail.images.length}><RefreshCw size={14} />{t("Phân tích lại bằng ngôn ngữ hiện tại", "Re-analyze in current language", "以目前語言重新分析")}</button>
                      </div>
                    </div>
                  )}

                  {!busy && resultVisible && result && (() => {
                    const observed = result.observed || {};
                    const software = asArray(observed.possibleSoftware);
                    const preparation = result.preparation || {};
                    const finish = result.finish || {};
                    const commonErrors = asArray(finish.commonErrors);
                    const guideRegions = asArray(result.visualGuidance?.regions);
                    const phaseLabels = PHASES.map((phase) => ({ ...phase, label: tx(language, ...phase.label) }));
                    return (
                      <div className="rev-layers">
                        <article className="result-layer">
                          <div className="layer-head"><span>01</span><h3>{t("Quan sát trực tiếp", "Direct observations", "直接觀察")}</h3></div>
                          {observed.productType && <div className="result-field"><label>{t("Loại thành phẩm", "Product type", "成品類型")}</label><p>{observed.productType}</p></div>}
                          {observed.purpose && <div className="result-field"><label>{t("Mục đích", "Purpose", "用途")}</label><p>{observed.purpose}</p></div>}
                          {observed.layout && <div className="result-field"><label>{t("Bố cục", "Layout", "版面配置")}</label><p>{observed.layout}</p></div>}
                          {asArray(observed.components).length > 0 && <div className="result-field"><label>{t("Thành phần nhìn thấy", "Visible components", "可見組成")}</label><div className="chip-row">{asArray(observed.components).map((item, index) => <span className="data-chip" key={index}>{item}</span>)}</div></div>}
                          {software.length > 0 && <div className="result-field"><label>{t("Phần mềm có thể dùng", "Possible software", "可能使用的軟體")} <em>{t("không chắc chắn tuyệt đối", "never certain", "非絕對確定")}</em></label><div className="software-list">{software.map((item, index) => (<div className="software-guess" key={index}><div><b>{item.name}</b><span className={`confidence-badge ${confidenceClass(item.confidence)}`}>{confidenceLabel(item.confidence)}</span></div><p>{item.reason}</p></div>))}</div></div>}
                          {asArray(observed.techniques).length > 0 && <div className="result-field"><label>{t("Kỹ thuật nhận diện", "Detected techniques", "辨識出的技術")}</label><ul className="plain-list">{asArray(observed.techniques).map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
                          {asArray(observed.importantDetails).length > 0 && <div className="result-field"><label>{t("Chi tiết quan trọng", "Important details", "重要細節")}</label><ul className="plain-list">{asArray(observed.importantDetails).map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
                        </article>

                        <div className="result-split">
                          <article className="result-layer">
                            <div className="layer-head"><span>02</span><h3>{t("Giả định của AI", "AI assumptions", "AI 假設")}</h3></div>
                            {asArray(result.assumptions).length ? <ul className="plain-list">{asArray(result.assumptions).map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="panel-empty compact">{t("Không có giả định bổ sung.", "No additional assumptions.", "無額外假設。")}</p>}
                          </article>
                          <article className="result-layer limit-layer">
                            <div className="layer-head"><span>03</span><h3>{t("Giới hạn từ ảnh", "Limits of the image", "圖片限制")}</h3></div>
                            {asArray(result.limits).length ? <ul className="plain-list">{asArray(result.limits).map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="panel-empty compact">{t("Không nêu giới hạn cụ thể.", "No specific limits stated.", "未說明具體限制。")}</p>}
                          </article>
                        </div>

                        <article className="result-layer">
                          <div className="layer-head"><span>04</span><h3>{t("Chuẩn bị nguồn lực", "Preparation", "準備資源")}</h3></div>
                          <div className="prep-grid">
                            {([["software", t("Phần mềm", "Software", "軟體")], ["data", t("Dữ liệu", "Data", "資料")], ["tools", t("Công cụ", "Tools", "工具")], ["knowledge", t("Kiến thức cần có", "Knowledge", "必備知識")]] as Array<[keyof typeof preparation, string]>).map(([key, label]) => (
                              <div key={key} className="prep-cell"><label>{label}</label>{asArray(preparation[key]).length ? <ul className="plain-list">{asArray(preparation[key]).map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="muted">—</p>}</div>
                            ))}
                          </div>
                        </article>

                        <article className="result-layer">
                          <div className="layer-head"><span>05</span><h3>{t("Quy trình 3 giai đoạn", "Three-phase procedure", "三階段流程")}</h3></div>
                          <div className="phase-timeline">
                            {phaseLabels.map((phase) => {
                              const phaseSteps = steps.filter((step) => normalizePhase(step.phase) === phase.id);
                              return (
                                <div className={`phase-block phase-${phase.id}`} key={phase.id}>
                                  <div className="phase-marker"><span>{phase.label}</span><b>{String(phaseSteps.length).padStart(2, "0")} {t("bước", "steps", "步")}</b></div>
                                  {phaseSteps.length === 0 && <p className="panel-empty compact">{t("Kết quả AI chưa tách riêng bước nào cho giai đoạn này.", "The AI result did not separate any steps for this phase.", "AI 結果未為此階段單獨列出步驟。")}</p>}
                                  <div className="phase-steps">
                                    {phaseSteps.map((step, index) => {
                                      const globalIndex = steps.indexOf(step) + 1;
                                      return (
                                        <div className="guide-step" key={index}>
                                          <div className="step-title"><span className="note-number">{String(globalIndex).padStart(2, "0")}</span><h4>{step.title || t("Bước chưa đặt tên", "Untitled step", "未命名步驟")}</h4></div>
                                          {step.objective && <p className="step-objective">{step.objective}</p>}
                                          {asArray(step.actions).length > 0 && <ol className="step-actions">{asArray(step.actions).map((action, actionIndex) => <li key={actionIndex}>{action}</li>)}</ol>}
                                          {asArray(step.parameters).length > 0 && <div className="step-params"><label>{t("Thông số / giá trị", "Parameters / values", "參數 / 數值")}</label><div className="chip-row">{asArray(step.parameters).map((parameter, parameterIndex) => <code key={parameterIndex}>{parameter}</code>)}</div></div>}
                                          {step.check && <div className="step-check"><Check size={14} /><span><b>{t("Kiểm tra:", "Check:", "檢查：")}</b> {step.check}</span></div>}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </article>

                        <article className="result-layer">
                          <div className="layer-head"><span>06</span><h3>{t("Hoàn thiện & kiểm soát chất lượng", "Finishing & quality control", "完成與品質控管")}</h3></div>
                          <div className="finish-grid">
                            <div className="finish-cell"><label>{t("Danh sách kiểm tra", "Final checks", "最終檢查")}</label>{asArray(finish.checks).length ? <ul className="check-list">{asArray(finish.checks).map((item, index) => <li key={index}><Check size={13} /><span>{item}</span></li>)}</ul> : <p className="muted">—</p>}</div>
                            <div className="finish-cell"><label>{t("Tối ưu thêm", "Optional optimization", "進階最佳化")}</label>{asArray(finish.optimization).length ? <ul className="plain-list">{asArray(finish.optimization).map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="muted">—</p>}</div>
                            <div className="finish-cell"><label>{t("Định dạng xuất", "Export formats", "輸出格式")}</label>{asArray(finish.exportFormats).length ? <div className="chip-row">{asArray(finish.exportFormats).map((item, index) => <span className="data-chip" key={index}>{item}</span>)}</div> : <p className="muted">—</p>}</div>
                          </div>
                          {commonErrors.length > 0 && (
                            <div className="error-table">
                              <div className="error-table-head"><span>{t("Lỗi thường gặp", "Common error", "常見錯誤")}</span><span>{t("Cách sửa", "How to fix", "修正方式")}</span></div>
                              {commonErrors.map((item, index) => <div className="error-table-row" key={index}><span>{item.error}</span><span>{item.fix}</span></div>)}
                            </div>
                          )}
                        </article>

                        <article className="result-layer">
                          <div className="layer-head"><span>07</span><h3>{t("Chỉ dẫn thị giác trên ảnh", "Visual guidance on the image", "圖片視覺指引")}</h3><p className="layer-note">{t("Các vùng đánh dấu chấm nét đứt trên ảnh tham chiếu số 01 (A, B, C...). Bấm một mục để làm nổi bật vùng tương ứng.", "Dashed regions on reference image 01 (A, B, C...). Click an item to highlight its region.", "第 01 張參考圖上的虛線區域（A、B、C...），點擊項目可突顯對應區域。")}</p></div>
                          {guideRegions.length === 0 ? <p className="panel-empty compact">{t("AI không xác định được vùng thị giác cụ thể nào từ ảnh này.", "The AI could not identify specific visual regions in this image.", "AI 無法從此圖片辨識具體視覺區域。")}</p> : (
                            <div className="guide-region-list">
                              {guideRegions.map((region, index) => (
                                <button key={index} className={`guide-region ${highlightRegion === index ? "active" : ""}`} onClick={() => { if (!isFirstImage && detail.images[0]) setActiveImageId(detail.images[0].id); setHighlightRegion(highlightRegion === index ? null : index); setShowAiRegions(true); }}>
                                  <span className="region-letter">{String.fromCharCode(65 + (index % 26))}</span>
                                  <span className="region-copy"><b>{region.label}</b><small>{region.explanation}</small></span>
                                  <span className={`confidence-badge ${confidenceClass(region.confidence)}`}>{confidenceLabel(region.confidence)}</span>
                                </button>
                              ))}
                            </div>
                          )}
                          {!isFirstImage && savedRegions.length > 0 && <p className="layer-note">{t("Mẹo: quay lại ảnh 01 để xem vùng AI và vùng bạn đã đánh dấu.", "Tip: switch back to image 01 to see AI regions and your own marks.", "提示：切回第 01 張圖片即可查看 AI 區域與您的標記。")}</p>}
                        </article>
                      </div>
                    );
                  })()}
                </section>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
