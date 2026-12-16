import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { api } from "./api";
import "./project-passport.css";

type Language = "en" | "vi" | "zh-TW";
type Passport = {
  id: string;
  objective: string;
  dataSources: unknown[];
  coordinateReferenceSystem: string;
  processingMethods: unknown[];
  technicalNotes: string;
  limitations: string;
  reproducibilityNotes: string;
  version: number;
  updated_at: string;
};

const copy: Record<Language, Record<string, string>> = {
  en: {
    title: "Project content",
    help: "Write the project content or notes here. You can upload PDF or Excel files in the Assignment files section below.",
    placeholder: "Enter the project content, requirements, notes or results…",
    save: "Save content",
    saving: "Saving...",
    saved: "Project content saved.",
    loadError: "Could not load project content.",
    saveError: "Could not save project content.",
  },
  vi: {
    title: "Nội dung dự án",
    help: "Nhập nội dung hoặc ghi chú của dự án tại đây. Có thể tải tệp PDF hoặc Excel lên ở mục Tệp bài tập bên dưới.",
    placeholder: "Nhập nội dung đề bài, yêu cầu, ghi chú hoặc kết quả của dự án…",
    save: "Lưu nội dung",
    saving: "Đang lưu...",
    saved: "Đã lưu nội dung dự án.",
    loadError: "Không tải được nội dung dự án.",
    saveError: "Không lưu được nội dung dự án.",
  },
  "zh-TW": {
    title: "專案內容",
    help: "在此輸入專案內容或備註。可在下方「作業檔案」區塊上傳 PDF 或 Excel 檔案。",
    placeholder: "輸入專案內容、需求、備註或結果…",
    save: "儲存內容",
    saving: "儲存中...",
    saved: "已儲存專案內容。",
    loadError: "無法載入專案內容。",
    saveError: "無法儲存專案內容。",
  },
};

export function ProjectPassport({ projectId, language }: { projectId: string; language: Language }) {
  const t = (key: string) => copy[language][key] || key;
  const [passport, setPassport] = useState<Passport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api<{ passport: Passport }>(`/projects/${projectId}/passport`)
      .then((result) => { if (active) setPassport(result.passport); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : t("loadError")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!passport) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await api<{ passport: Passport }>(`/projects/${projectId}/passport`, {
        method: "PUT",
        body: JSON.stringify({
          objective: passport.objective,
          dataSources: passport.dataSources || [],
          coordinateReferenceSystem: passport.coordinateReferenceSystem || "",
          processingMethods: passport.processingMethods || [],
          technicalNotes: passport.technicalNotes || "",
          limitations: passport.limitations || "",
          reproducibilityNotes: passport.reproducibilityNotes || "",
        }),
      });
      setPassport(result.passport);
      setNotice(t("saved"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("saveError"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <section className="workspace-section passport-section passport-simple"><p>{t("title")}...</p></section>;
  if (error && !passport) return <section className="workspace-section passport-section passport-simple"><p className="passport-error" role="alert">{error}</p></section>;
  if (!passport) return null;

  return (
    <section className="workspace-section passport-section passport-simple">
      <form className="passport-form" onSubmit={save}>
        <div className="passport-simple-head">
          <h3>{t("title")}</h3>
          <p>{t("help")}</p>
        </div>
        <label className="passport-field">
          <span className="sr-only">{t("title")}</span>
          <textarea
            aria-label={t("title")}
            className="passport-content"
            placeholder={t("placeholder")}
            maxLength={30000}
            value={passport.objective}
            onChange={(event) => setPassport({ ...passport, objective: event.target.value })}
          />
        </label>
        {error && <p className="passport-error" role="alert">{error}</p>}
        {notice && <p className="passport-notice" role="status">{notice}</p>}
        <div className="passport-simple-actions">
          <button className="primary-button" type="submit" disabled={saving}>
            <Save size={15} /> {saving ? t("saving") : t("save")}
          </button>
        </div>
      </form>
    </section>
  );
}
