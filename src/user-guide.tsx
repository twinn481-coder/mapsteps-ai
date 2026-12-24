import { useEffect, useRef } from "react";
import { BookOpen, ChevronRight, Lightbulb, X } from "lucide-react";
import { GUIDE } from "./guide-content";
import "./user-guide.css";

type GuideLanguage = "en" | "vi" | "zh-TW";

const labels: Record<GuideLanguage, { dialog: string; toc: string; close: string; note: string; steps: string; backTop: string }> = {
  en: { dialog: "User guide", toc: "Contents", close: "Close user guide", note: "Good to know", steps: "How to do it", backTop: "Back to top" },
  vi: { dialog: "Hướng dẫn sử dụng", toc: "Mục lục", close: "Đóng hướng dẫn", note: "Lưu ý", steps: "Cách thực hiện", backTop: "Lên đầu trang" },
  "zh-TW": { dialog: "使用指南", toc: "目錄", close: "關閉使用指南", note: "小提醒", steps: "操作步驟", backTop: "回到頂部" },
};

export function UserGuideModal({ language, onClose }: { language: GuideLanguage; onClose: () => void }) {
  const doc = GUIDE[language];
  const copy = labels[language];
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  function goTo(index: number) {
    const target = scrollRef.current?.querySelector<HTMLElement>(`#guide-section-${index}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="modal-backdrop guide-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="user-guide-modal" role="dialog" aria-modal="true" aria-labelledby="user-guide-title" ref={scrollRef}>
        <header className="user-guide-head">
          <div className="user-guide-head-copy">
            <div className="modal-kicker"><BookOpen size={14} /> MAPSTEPS AI · {copy.dialog}</div>
            <h2 id="user-guide-title">{doc.title}</h2>
            <p>{doc.subtitle}</p>
            <small>{doc.updated}</small>
          </div>
          <button className="icon-button user-guide-close" aria-label={copy.close} onClick={onClose}><X size={20} /></button>
        </header>

        <nav className="user-guide-toc" aria-label={copy.toc}>
          <b>{copy.toc}</b>
          <div className="user-guide-toc-links">
            {doc.sections.map((section, index) => (
              <button key={index} type="button" onClick={() => goTo(index)}>
                <span>{section.title.split(".")[0]}</span>
                <em>{section.title.replace(/^\d+\.\s*/, "")}</em>
                <ChevronRight size={13} />
              </button>
            ))}
          </div>
        </nav>

        <div className="user-guide-body">
          {doc.sections.map((section, index) => (
            <article className="user-guide-section" id={`guide-section-${index}`} key={index}>
              <h3>{section.title}</h3>
              {section.intro && <p className="user-guide-intro">{section.intro}</p>}
              {section.steps && section.steps.length > 0 && (
                <ol className="user-guide-steps">
                  {section.steps.map((step, stepIndex) => <li key={stepIndex}><span>{stepIndex + 1}</span><p>{step}</p></li>)}
                </ol>
              )}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="user-guide-bullets">
                  {section.bullets.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}
                </ul>
              )}
              {section.note && (
                <aside className="user-guide-note">
                  <Lightbulb size={16} />
                  <div><b>{copy.note}</b><p>{section.note}</p></div>
                </aside>
              )}
            </article>
          ))}
        </div>

        <footer className="user-guide-foot">
          <span>MAPSTEPS AI</span>
          <button type="button" className="text-button" onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}>{copy.backTop}</button>
        </footer>
      </section>
    </div>
  );
}
