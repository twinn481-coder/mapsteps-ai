import { useEffect, useState, type FormEvent } from "react";
import { Download, FileClock, Plus, Save, Trash2 } from "lucide-react";
import { api, apiUrl, token } from "./api";
import "./project-passport.css";

type UiLanguage = "en" | "vi" | "zh-TW";
type DataSource = {
  datasetName: string;
  provider: string;
  datasetVersion: string;
  downloadDate: string;
  sourceUrl: string;
};
type ProcessingMethod = {
  name: string;
  software: string;
  softwareVersion: string;
  parameters: string;
};
type Passport = {
  id: string;
  objective: string;
  dataSources: DataSource[];
  coordinateReferenceSystem: string;
  processingMethods: ProcessingMethod[];
  technicalNotes: string;
  limitations: string;
  reproducibilityNotes: string;
  version: number;
  updated_at: string;
};
type Evidence = {
  project: { id: string; title: string; software: string; created_at: string; updated_at: string };
  documents: Array<{ id: string; original_name: string; mime_type: string; size_bytes: number | string; processing_status: string; created_at: string }>;
  mapLayers: Array<{ id: string; name: string; feature_count: number; created_at: string }>;
  workflowSteps: Array<{ id: string; title: string; software: string | null; position: number; completed: boolean; created_at: string }>;
  screenshotAssessments: Array<{ id: string; image_name: string; result: { status?: string; summary?: string }; created_at: string; step_title: string }>;
  aiAnalysisRecorded: boolean;
  notice: string;
};
type Revision = { id: string; version: number; snapshot: Record<string, unknown>; created_at: string };

const copy: Record<UiLanguage, Record<string, string>> = {
  en: {
    title: "Project Passport",
    intro: "Technical record for this project. Owner-entered information is labeled as recorded; database records are labeled as observed. Neither label means independent GIS validation.",
    reload: "Retry",
    loading: "Loading Project Passport…",
    loadError: "Could not load the Project Passport.",
    objective: "Project objective",
    sources: "Data sources",
    addSource: "Add data source",
    datasetName: "Dataset name",
    provider: "Provider / source",
    datasetVersion: "Dataset version",
    downloadDate: "Download date",
    sourceUrl: "Source URL",
    removeSource: "Remove data source",
    crs: "Coordinate reference system (CRS)",
    methods: "Processing methods",
    addMethod: "Add method",
    methodName: "Method / algorithm",
    software: "Processing software",
    softwareVersion: "Software version",
    parameters: "Parameters",
    removeMethod: "Remove method",
    technicalNotes: "Technical notes",
    limitations: "Limitations",
    reproducibility: "Reproducibility notes",
    save: "Save Passport",
    saving: "Saving…",
    saved: "Passport saved. A revision was recorded.",
    saveError: "Could not save the Passport.",
    export: "Export Passport PDF",
    exportError: "Could not export the Passport PDF.",
    observed: "Records observed in MAPSTEPS",
    notVerified: "Not independently validated",
    projectRecord: "Project record",
    uploadedFiles: "Uploaded file records",
    mapLayers: "Stored GeoJSON layers",
    workflow: "Workflow records",
    assessments: "Screenshot assessments",
    analysis: "AI assignment analysis",
    noFiles: "No uploaded file records.",
    noLayers: "No map-layer records.",
    noWorkflow: "No workflow records.",
    noAssessments: "No screenshot assessment records.",
    recorded: "recorded",
    markedDone: "marked complete by user",
    notDone: "not marked complete",
    history: "Revision history",
    hideHistory: "Hide revision history",
    noHistory: "No revisions recorded.",
    version: "Version",
    historyError: "Could not load revision history.",
    urlHint: "Only enter a source link you have checked yourself.",
    optional: "Optional",
  },
  vi: {
    title: "Hộ chiếu dự án",
    intro: "Hồ sơ kỹ thuật của dự án. Thông tin do chủ dự án nhập được ghi là đã ghi nhận; dữ liệu từ hệ thống được ghi là quan sát được. Cả hai không đồng nghĩa với kiểm định GIS độc lập.",
    reload: "Thử lại",
    loading: "Đang tải Hộ chiếu dự án…",
    loadError: "Không tải được Hộ chiếu dự án.",
    objective: "Mục tiêu dự án",
    sources: "Nguồn dữ liệu",
    addSource: "Thêm nguồn dữ liệu",
    datasetName: "Tên bộ dữ liệu",
    provider: "Nhà cung cấp / nguồn",
    datasetVersion: "Phiên bản dữ liệu",
    downloadDate: "Ngày tải xuống",
    sourceUrl: "URL nguồn",
    removeSource: "Xóa nguồn dữ liệu",
    crs: "Hệ tọa độ tham chiếu (CRS)",
    methods: "Phương pháp xử lý",
    addMethod: "Thêm phương pháp",
    methodName: "Phương pháp / thuật toán",
    software: "Phần mềm xử lý",
    softwareVersion: "Phiên bản phần mềm",
    parameters: "Tham số",
    removeMethod: "Xóa phương pháp",
    technicalNotes: "Ghi chú kỹ thuật",
    limitations: "Giới hạn",
    reproducibility: "Ghi chú tái lập",
    save: "Lưu Hộ chiếu",
    saving: "Đang lưu…",
    saved: "Đã lưu Hộ chiếu và ghi nhận phiên bản mới.",
    saveError: "Không lưu được Hộ chiếu.",
    export: "Xuất PDF Hộ chiếu",
    exportError: "Không xuất được PDF Hộ chiếu.",
    observed: "Bản ghi quan sát được trong MAPSTEPS",
    notVerified: "Chưa được kiểm định độc lập",
    projectRecord: "Bản ghi dự án",
    uploadedFiles: "Bản ghi tệp đã tải lên",
    mapLayers: "Lớp GeoJSON đã lưu",
    workflow: "Bản ghi quy trình",
    assessments: "Đánh giá ảnh chụp màn hình",
    analysis: "Phân tích đề bài bằng AI",
    noFiles: "Chưa có bản ghi tệp tải lên.",
    noLayers: "Chưa có lớp bản đồ.",
    noWorkflow: "Chưa có bước quy trình.",
    noAssessments: "Chưa có đánh giá ảnh chụp.",
    recorded: "đã ghi nhận",
    markedDone: "được người dùng đánh dấu hoàn thành",
    notDone: "chưa được đánh dấu hoàn thành",
    history: "Lịch sử phiên bản",
    hideHistory: "Ẩn lịch sử phiên bản",
    noHistory: "Chưa có phiên bản nào.",
    version: "Phiên bản",
    historyError: "Không tải được lịch sử phiên bản.",
    urlHint: "Chỉ nhập liên kết nguồn mà miu đã tự kiểm tra.",
    optional: "Không bắt buộc",
  },
  "zh-TW": {
    title: "專案護照",
    intro: "此專案的技術紀錄。由專案擁有者輸入的資訊會標示為已記錄；資料庫中的紀錄會標示為系統觀察。兩者皆不代表經過獨立 GIS 驗證。",
    reload: "重試",
    loading: "正在載入專案護照…",
    loadError: "無法載入專案護照。",
    objective: "專案目標",
    sources: "資料來源",
    addSource: "新增資料來源",
    datasetName: "資料集名稱",
    provider: "提供者／來源",
    datasetVersion: "資料集版本",
    downloadDate: "下載日期",
    sourceUrl: "來源網址",
    removeSource: "移除資料來源",
    crs: "座標參考系統（CRS）",
    methods: "處理方法",
    addMethod: "新增方法",
    methodName: "方法／演算法",
    software: "處理軟體",
    softwareVersion: "軟體版本",
    parameters: "參數",
    removeMethod: "移除方法",
    technicalNotes: "技術備註",
    limitations: "限制",
    reproducibility: "重現性備註",
    save: "儲存護照",
    saving: "儲存中…",
    saved: "護照已儲存，並建立新版本紀錄。",
    saveError: "無法儲存護照。",
    export: "匯出護照 PDF",
    exportError: "無法匯出護照 PDF。",
    observed: "MAPSTEPS 中觀察到的紀錄",
    notVerified: "尚未獨立驗證",
    projectRecord: "專案紀錄",
    uploadedFiles: "已上傳檔案紀錄",
    mapLayers: "已儲存的 GeoJSON 圖層",
    workflow: "工作流程紀錄",
    assessments: "螢幕截圖評估",
    analysis: "AI 作業分析",
    noFiles: "沒有上傳檔案紀錄。",
    noLayers: "沒有地圖圖層紀錄。",
    noWorkflow: "沒有工作流程紀錄。",
    noAssessments: "沒有螢幕截圖評估紀錄。",
    recorded: "已記錄",
    markedDone: "由使用者標記為完成",
    notDone: "未標記為完成",
    history: "版本歷史",
    hideHistory: "隱藏版本歷史",
    noHistory: "尚無版本紀錄。",
    version: "版本",
    historyError: "無法載入版本歷史。",
    urlHint: "只輸入你已自行確認的來源連結。",
    optional: "選填",
  },
};

function blankSource(): DataSource {
  return { datasetName: "", provider: "", datasetVersion: "", downloadDate: "", sourceUrl: "" };
}
function blankMethod(): ProcessingMethod {
  return { name: "", software: "", softwareVersion: "", parameters: "" };
}

export function ProjectPassport({ projectId, language }: { projectId: string; language: UiLanguage }) {
  const t = (key: string) => copy[language][key] || key;
  const [passport, setPassport] = useState<Passport | null>(null);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadPassport() {
    setLoading(true);
    setError("");
    try {
      const result = await api<{ passport: Passport; evidence: Evidence }>(`/projects/${projectId}/passport`);
      setPassport(result.passport);
      setEvidence(result.evidence);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("loadError"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api<{ passport: Passport; evidence: Evidence }>(`/projects/${projectId}/passport`)
      .then((result) => {
        if (!active) return;
        setPassport(result.passport);
        setEvidence(result.evidence);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : t("loadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [projectId]);

  async function savePassport(event: FormEvent) {
    event.preventDefault();
    if (!passport) return;
    setSaving(true);
    setError("");
    setNotice("");
    const dataSources = passport.dataSources.filter((source) => source.datasetName.trim());
    const processingMethods = passport.processingMethods.filter((method) => method.name.trim());
    try {
      const result = await api<{ passport: Passport }>(`/projects/${projectId}/passport`, {
        method: "PUT",
        body: JSON.stringify({
          objective: passport.objective,
          dataSources,
          coordinateReferenceSystem: passport.coordinateReferenceSystem,
          processingMethods,
          technicalNotes: passport.technicalNotes,
          limitations: passport.limitations,
          reproducibilityNotes: passport.reproducibilityNotes,
        }),
      });
      setPassport(result.passport);
      setNotice(t("saved"));
      if (showHistory) await loadRevisions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("saveError"));
    } finally {
      setSaving(false);
    }
  }

  async function loadRevisions() {
    setError("");
    try {
      const result = await api<{ revisions: Revision[] }>(`/projects/${projectId}/passport/revisions`);
      setRevisions(result.revisions);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("historyError"));
    }
  }

  async function toggleHistory() {
    const next = !showHistory;
    setShowHistory(next);
    if (next) await loadRevisions();
  }

  async function exportPdf() {
    setExporting(true);
    setError("");
    try {
      const response = await fetch(apiUrl(`/projects/${projectId}/passport.pdf`), {
        headers: { authorization: `Bearer ${token()}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || t("exportError"));
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `mapsteps-passport-${projectId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("exportError"));
    } finally {
      setExporting(false);
    }
  }

  function updateSource(index: number, patch: Partial<DataSource>) {
    setPassport((current) => current && ({
      ...current,
      dataSources: current.dataSources.map((source, i) => i === index ? { ...source, ...patch } : source),
    }));
  }
  function updateMethod(index: number, patch: Partial<ProcessingMethod>) {
    setPassport((current) => current && ({
      ...current,
      processingMethods: current.processingMethods.map((method, i) => i === index ? { ...method, ...patch } : method),
    }));
  }

  if (loading) return <section className="workspace-section passport-section" aria-live="polite"><p>{t("loading")}</p></section>;
  if (error && !passport) return <section className="workspace-section passport-section"><p className="passport-error" role="alert">{error}</p><button className="secondary-button" onClick={loadPassport}>{t("reload")}</button></section>;
  if (!passport) return null;

  return (
    <section className="workspace-section passport-section">
      <div className="passport-heading">
        <div>
          <h3>{t("title")} <span>v{passport.version}</span></h3>
          <p>{t("intro")}</p>
        </div>
        <div className="passport-actions">
          <button type="button" className="secondary-button" disabled={exporting} onClick={exportPdf}>
            <Download size={14} /> {exporting ? t("loading") : t("export")}
          </button>
          <button type="button" className="secondary-button" onClick={toggleHistory}>
            <FileClock size={14} /> {showHistory ? t("hideHistory") : t("history")}
          </button>
        </div>
      </div>

      {error && <p className="passport-error" role="alert">{error}</p>}
      {notice && <p className="passport-notice" role="status">{notice}</p>}

      <form className="passport-form" onSubmit={savePassport}>
        <label className="passport-field">
          <span>{t("objective")}</span>
          <textarea maxLength={30000} value={passport.objective} onChange={(event) => setPassport({ ...passport, objective: event.target.value })} />
        </label>

        <div className="passport-block">
          <div className="passport-block-title"><h4>{t("sources")}</h4><button type="button" className="secondary-button" onClick={() => setPassport({ ...passport, dataSources: [...passport.dataSources, blankSource()] })}><Plus size={14} />{t("addSource")}</button></div>
          {!passport.dataSources.length && <p className="passport-muted">{t("optional")}</p>}
          {passport.dataSources.map((source, index) => (
            <div className="passport-entry" key={`source-${index}`}>
              <label className="passport-field"><span>{t("datasetName")}</span><input aria-label={`${t("datasetName")} ${index + 1}`} maxLength={160} value={source.datasetName} onChange={(event) => updateSource(index, { datasetName: event.target.value })} /></label>
              <label className="passport-field"><span>{t("provider")}</span><input maxLength={160} value={source.provider} onChange={(event) => updateSource(index, { provider: event.target.value })} /></label>
              <label className="passport-field"><span>{t("datasetVersion")}</span><input maxLength={120} value={source.datasetVersion} onChange={(event) => updateSource(index, { datasetVersion: event.target.value })} /></label>
              <label className="passport-field"><span>{t("downloadDate")}</span><input type="date" value={source.downloadDate} onChange={(event) => updateSource(index, { downloadDate: event.target.value })} /></label>
              <label className="passport-field passport-wide"><span>{t("sourceUrl")}</span><input type="url" maxLength={2000} value={source.sourceUrl} onChange={(event) => updateSource(index, { sourceUrl: event.target.value })} /><small>{t("urlHint")}</small></label>
              <button type="button" className="passport-remove" aria-label={`${t("removeSource")} ${index + 1}`} onClick={() => setPassport({ ...passport, dataSources: passport.dataSources.filter((_, i) => i !== index) })}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        <label className="passport-field">
          <span>{t("crs")}</span>
          <input maxLength={500} value={passport.coordinateReferenceSystem} onChange={(event) => setPassport({ ...passport, coordinateReferenceSystem: event.target.value })} />
        </label>

        <div className="passport-block">
          <div className="passport-block-title"><h4>{t("methods")}</h4><button type="button" className="secondary-button" onClick={() => setPassport({ ...passport, processingMethods: [...passport.processingMethods, blankMethod()] })}><Plus size={14} />{t("addMethod")}</button></div>
          {!passport.processingMethods.length && <p className="passport-muted">{t("optional")}</p>}
          {passport.processingMethods.map((method, index) => (
            <div className="passport-entry" key={`method-${index}`}>
              <label className="passport-field"><span>{t("methodName")}</span><input aria-label={`${t("methodName")} ${index + 1}`} maxLength={160} value={method.name} onChange={(event) => updateMethod(index, { name: event.target.value })} /></label>
              <label className="passport-field"><span>{t("software")}</span><input maxLength={120} value={method.software} onChange={(event) => updateMethod(index, { software: event.target.value })} /></label>
              <label className="passport-field"><span>{t("softwareVersion")}</span><input maxLength={120} value={method.softwareVersion} onChange={(event) => updateMethod(index, { softwareVersion: event.target.value })} /></label>
              <label className="passport-field passport-wide"><span>{t("parameters")}</span><textarea maxLength={4000} value={method.parameters} onChange={(event) => updateMethod(index, { parameters: event.target.value })} /></label>
              <button type="button" className="passport-remove" aria-label={`${t("removeMethod")} ${index + 1}`} onClick={() => setPassport({ ...passport, processingMethods: passport.processingMethods.filter((_, i) => i !== index) })}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        <div className="passport-notes-grid">
          {([
            ["technicalNotes", "technicalNotes"],
            ["limitations", "limitations"],
            ["reproducibilityNotes", "reproducibility"],
          ] as const).map(([field, label]) => (
            <label className="passport-field" key={field}>
              <span>{t(label)}</span>
              <textarea maxLength={12000} value={passport[field]} onChange={(event) => setPassport({ ...passport, [field]: event.target.value })} />
            </label>
          ))}
        </div>

        <div className="passport-footer">
          <small>{t("version")} {passport.version} · {new Date(passport.updated_at).toLocaleString(language === "vi" ? "vi-VN" : language === "zh-TW" ? "zh-TW" : "en-GB")}</small>
          <button className="primary-button" type="submit" disabled={saving}><Save size={14} />{saving ? t("saving") : t("save")}</button>
        </div>
      </form>

      <div className="passport-evidence">
        <div className="passport-block-title"><h4>{t("observed")}</h4><span className="passport-badge">{t("notVerified")}</span></div>
        {evidence && <p className="passport-muted">{evidence.notice}</p>}
        {evidence && (
          <div className="passport-evidence-grid">
            <article><b>{t("projectRecord")}</b><span>{evidence.project.title} · {evidence.project.software || "—"}</span><small>{new Date(evidence.project.created_at).toLocaleDateString()}</small></article>
            <article><b>{t("uploadedFiles")}</b><span>{evidence.documents.length}</span>{evidence.documents.length ? evidence.documents.map((item) => <small key={item.id}>{item.original_name} · {item.processing_status}</small>) : <small>{t("noFiles")}</small>}</article>
            <article><b>{t("mapLayers")}</b><span>{evidence.mapLayers.length}</span>{evidence.mapLayers.length ? evidence.mapLayers.map((item) => <small key={item.id}>{item.name} · {item.feature_count} features</small>) : <small>{t("noLayers")}</small>}</article>
            <article><b>{t("workflow")}</b><span>{evidence.workflowSteps.length}</span>{evidence.workflowSteps.length ? evidence.workflowSteps.map((item) => <small key={item.id}>{item.position + 1}. {item.title} · {item.completed ? t("markedDone") : t("notDone")}</small>) : <small>{t("noWorkflow")}</small>}</article>
            <article><b>{t("assessments")}</b><span>{evidence.screenshotAssessments.length}</span>{evidence.screenshotAssessments.length ? evidence.screenshotAssessments.map((item) => <small key={item.id}>{item.step_title} · {item.result?.status || t("recorded")}</small>) : <small>{t("noAssessments")}</small>}</article>
            <article><b>{t("analysis")}</b><span>{evidence.aiAnalysisRecorded ? t("recorded") : "—"}</span></article>
          </div>
        )}
      </div>

      {showHistory && <div className="passport-history">
        <h4>{t("history")}</h4>
        {!revisions.length ? <p className="passport-muted">{t("noHistory")}</p> : revisions.map((revision) => (
          <article key={revision.id}><b>{t("version")} {revision.version}</b><span>{new Date(revision.created_at).toLocaleString(language === "vi" ? "vi-VN" : language === "zh-TW" ? "zh-TW" : "en-GB")}</span><small>{String(revision.snapshot.objective || "")}</small></article>
        ))}
      </div>}
    </section>
  );
}
