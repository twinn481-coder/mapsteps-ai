import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, BookOpen, Check, ChevronRight, ClipboardList, Clock3, FileText, GraduationCap,
  ListChecks, Loader2, MessageSquare, Mic, Pause, Play, Plus, RefreshCw, Send, Sigma,
  Sparkles, Square, Trash2, Upload, Volume2, WifiOff,
} from "lucide-react";
import { api, apiUrl, token } from "./api";
import {
  addPendingChunk, chunkKey, deleteAudioBlob, getAudioBlob, readPendingChunks, removePendingChunk,
  saveAudioBlob, sliceAudioFile, tx, writePendingChunks, type PendingAudioChunk, type UiLang,
} from "./learning-utils";

type LectureSummary = {
  id: string; title: string; project_id: string | null; language: string; has_notes: boolean;
  notes_updated_at: string | null; created_at: string; updated_at: string; chunk_count: number;
};
type Segment = { startMs: number; endMs: number; text: string };
type Chunk = {
  id: string; chunk_index: number; start_ms: number; duration_ms: number;
  status: "pending" | "processing" | "completed" | "failed"; transcript: string;
  segments: Segment[]; error: string | null; created_at: string; updated_at: string;
};
type LectureDetail = {
  id: string; title: string; project_id: string | null; language: string;
  notes: Notes | null; notes_language: string | null; notes_updated_at: string | null;
  created_at: string; updated_at: string;
};
type ChatMessage = { id: string; role: "user" | "assistant"; content: string; language: string | null; created_at: string };
type DetailResponse = { lecture: LectureDetail; chunks: Chunk[]; messages: ChatMessage[] };
type Notes = {
  summary?: string;
  keyPoints?: Array<{ text: string; timestamps?: string[]; basis?: string }>;
  terms?: Array<{ term: string; explanation: string; timestamps?: string[]; basis?: string }>;
  methods?: Array<{ name: string; description: string; steps?: string[]; timestamps?: string[]; basis?: string }>;
  assignments?: Array<{ task: string; deadline?: string | null; notes?: string; timestamps?: string[]; basis?: string }>;
  examPreparation?: Array<{ topic: string; why: string; timestamps?: string[]; basis?: string }>;
};
type NotesTab = "transcript" | "summary" | "keyPoints" | "terms" | "methods" | "assignments" | "exam";
type Props = {
  language: UiLang;
  signedIn: boolean;
  onSignIn: () => void;
  projects: Array<{ id: string; title: string }>;
  initialLectureId?: string;
};

const CHUNK_MS = 40000;
const EMPTY_NOTES: Notes = {};

function noteString(value: unknown) {
  return typeof value === "string" ? value : "";
}
function noteStringList(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}
function normalizeNotes(raw: unknown): Notes {
  if (!raw || typeof raw !== "object") return {};
  const source = raw as Record<string, unknown>;
  const objects = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object") : [];
  return {
    summary: noteString(source.summary),
    keyPoints: objects(source.keyPoints).map((item) => ({ text: noteString(item.text), timestamps: noteStringList(item.timestamps), basis: noteString(item.basis) })),
    terms: objects(source.terms).map((item) => ({ term: noteString(item.term), explanation: noteString(item.explanation), timestamps: noteStringList(item.timestamps), basis: noteString(item.basis) })),
    methods: objects(source.methods).map((item) => ({ name: noteString(item.name), description: noteString(item.description), steps: noteStringList(item.steps), timestamps: noteStringList(item.timestamps), basis: noteString(item.basis) })),
    assignments: objects(source.assignments).map((item) => ({ task: noteString(item.task), deadline: typeof item.deadline === "string" ? item.deadline : null, notes: noteString(item.notes), timestamps: noteStringList(item.timestamps), basis: noteString(item.basis) })),
    examPreparation: objects(source.examPreparation).map((item) => ({ topic: noteString(item.topic), why: noteString(item.why), timestamps: noteStringList(item.timestamps), basis: noteString(item.basis) })),
  };
}

function formatTime(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function formatDate(iso: string, locale: string) {
  try { return new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric" }); } catch { return ""; }
}
function pickRecorderMime() {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}
function audioExtension(type: string) {
  if (type.includes("wav")) return "wav";
  if (type.includes("mpeg")) return "mp3";
  if (type.includes("mp4") || type.includes("m4a")) return "m4a";
  if (type.includes("ogg")) return "ogg";
  return "webm";
}

export function LectureListener({ language, signedIn, onSignIn, projects, initialLectureId }: Props) {
  const t = (vi: string, en: string, zh: string) => tx(language, vi, en, zh);
  const locale = language === "vi" ? "vi-VN" : language === "zh-TW" ? "zh-TW" : "en-GB";

  const [lectures, setLectures] = useState<LectureSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newProjectId, setNewProjectId] = useState("");
  const [spokenLanguage, setSpokenLanguage] = useState<string>(language);
  const [creating, setCreating] = useState(false);

  const [recState, setRecState] = useState<"idle" | "recording" | "paused">("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [recError, setRecError] = useState("");
  const [pending, setPending] = useState<PendingAudioChunk[]>([]);
  const [uploadingKeys, setUploadingKeys] = useState<Set<string>>(new Set());
  const [chunkErrors, setChunkErrors] = useState<Record<string, string>>({});
  const [isOnline, setIsOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileProgress, setFileProgress] = useState("");

  const [activeTab, setActiveTab] = useState<NotesTab>("transcript");
  const [notesBusy, setNotesBusy] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [playingChunkId, setPlayingChunkId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState("");

  const detailRef = useRef<DetailResponse | null>(null);
  const selectedIdRef = useRef("");
  const recStateRef = useRef<"idle" | "recording" | "paused">("idle");
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tickRef = useRef<number | null>(null);
  const lastTickRef = useRef(0);
  const elapsedRef = useRef(0);
  const chunkStartRef = useRef(0);
  const nextChunkIndexRef = useRef(0);
  const rotatingRef = useRef(false);
  const flushingRef = useRef(false);
  const flushAgainRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initialAppliedRef = useRef("");

  detailRef.current = detail;
  selectedIdRef.current = selectedId;
  recStateRef.current = recState;

  useEffect(() => { setSpokenLanguage(language); }, [language]);

  /* ------------------------------------------------------------------ */
  /* Data loading                                                        */
  /* ------------------------------------------------------------------ */
  async function loadLectures(selectFirst = true) {
    setLoadingList(true);
    setListError("");
    try {
      const result = await api<{ lectures: LectureSummary[] }>("/lectures");
      setLectures(result.lectures);
      const wanted = initialLectureId && result.lectures.some((item) => item.id === initialLectureId) ? initialLectureId : "";
      if (wanted && wanted !== initialAppliedRef.current && selectedIdRef.current === "") {
        initialAppliedRef.current = wanted;
        void selectLecture(wanted);
      } else if (selectFirst && !selectedIdRef.current && result.lectures.length) {
        void selectLecture(result.lectures[0].id);
      }
    } catch (error) {
      setListError(error instanceof Error ? error.message : t("Không tải được danh sách bài giảng.", "Could not load lectures.", "無法載入講座清單。"));
    } finally { setLoadingList(false); }
  }

  async function fetchDetail(lectureId: string) {
    const data = await api<DetailResponse>(`/lectures/${lectureId}`);
    if (selectedIdRef.current === lectureId) {
      setDetail(data);
      detailRef.current = data;
    }
    return data;
  }

  async function selectLecture(lectureId: string) {
    if (recStateRef.current !== "idle") {
      setNotice(t("Hãy dừng ghi âm trước khi chuyển bài giảng.", "Stop the recording before switching lectures.", "切換講座前請先停止錄音。"));
      return;
    }
    setSelectedId(lectureId);
    selectedIdRef.current = lectureId;
    setDetail(null);
    setLoadingDetail(true);
    setListError("");
    setNotesError(""); setChatError(""); setAudioError("");
    try {
      await fetchDetail(lectureId);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Không mở được bài giảng.", "Could not open this lecture.", "無法開啟此講座。"));
    } finally { setLoadingDetail(false); }
  }

  useEffect(() => {
    if (!signedIn) return;
    void loadLectures();
    setPending(readPendingChunks());
    // Retry queued chunks left from an earlier session (for example after a network failure).
    if (readPendingChunks().length && navigator.onLine) void flushQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  useEffect(() => {
    if (!initialLectureId || selectedIdRef.current === initialLectureId || initialAppliedRef.current === initialLectureId) return;
    if (lectures.some((item) => item.id === initialLectureId)) {
      initialAppliedRef.current = initialLectureId;
      void selectLecture(initialLectureId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLectureId, lectures]);

  useEffect(() => {
    const online = () => { setIsOnline(true); if (signedIn) void flushQueue(); };
    const offline = () => setIsOnline(false);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => { window.removeEventListener("online", online); window.removeEventListener("offline", offline); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  /* ------------------------------------------------------------------ */
  /* Upload queue (offline-safe, persisted in IndexedDB + localStorage)  */
  /* ------------------------------------------------------------------ */
  async function flushQueue() {
    if (!signedIn) return;
    if (flushingRef.current) { flushAgainRef.current = true; return; }
    flushingRef.current = true;
    try {
      let stalled = false;
      while (!stalled) {
        flushAgainRef.current = false;
        const items = readPendingChunks();
        if (!items.length) break;
        if (typeof navigator !== "undefined" && navigator.onLine === false) break;
        let removedAny = false;
        for (const item of items) {
          const key = chunkKey(item.lectureId, item.chunkIndex);
          const blob = await getAudioBlob(key);
          if (!blob) {
            setChunkErrors((prev) => ({ ...prev, [key]: t("Thiếu tệp âm thanh trên thiết bị này.", "Audio data is missing on this device.", "此裝置上缺少音訊檔案。") }));
            stalled = true;
            break;
          }
          setUploadingKeys((prev) => new Set(prev).add(key));
          setChunkErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
          try {
            const form = new FormData();
            form.append("audio", blob, `chunk-${item.chunkIndex}.${audioExtension(blob.type)}`);
            form.append("chunkIndex", String(item.chunkIndex));
            form.append("startMs", String(item.startMs));
            form.append("durationMs", String(Math.max(0, Math.round(item.durationMs))));
            await api(`/lectures/${item.lectureId}/chunks`, { method: "POST", body: form });
            removePendingChunk(item);
            removedAny = true;
            setPending(readPendingChunks());
            void deleteAudioBlob(key);
            if (selectedIdRef.current === item.lectureId) void fetchDetail(item.lectureId).catch(() => undefined);
          } catch (error) {
            const rawMessage = error instanceof Error ? error.message : "";
            const friendly = /failed to fetch|networkerror|load failed|network request failed|err_internet_disconnected/i.test(rawMessage)
              ? t("Không kết nối được máy chủ. Đoạn ghi vẫn được lưu trên thiết bị và sẽ tự tải lại khi có mạng.", "Could not reach the server. The chunk is saved on this device and will upload again when online.", "無法連線至伺服器。片段已暫存在本機，恢復連線後會自動上傳。")
              : rawMessage || t("Tải đoạn ghi âm thất bại.", "Chunk upload failed.", "音訊片段上傳失敗。");
            setChunkErrors((prev) => ({ ...prev, [key]: friendly }));
            stalled = true;
            break;
          } finally {
            setUploadingKeys((prev) => { const next = new Set(prev); next.delete(key); return next; });
          }
        }
        setPending(readPendingChunks());
        if (stalled || !removedAny) break;
        if (!flushAgainRef.current && !readPendingChunks().length) break;
      }
    } finally {
      flushingRef.current = false;
      if (flushAgainRef.current) { flushAgainRef.current = false; void flushQueue(); }
    }
  }

  async function queueRecordedChunk(lectureId: string, chunkIndex: number, startMs: number, durationMs: number, blob: Blob) {
    const key = chunkKey(lectureId, chunkIndex);
    const item: PendingAudioChunk = { lectureId, chunkIndex, startMs: Math.max(0, Math.round(startMs)), durationMs: Math.max(0, Math.round(durationMs)) };
    await saveAudioBlob(key, blob);
    addPendingChunk(item);
    setPending(readPendingChunks());
    void flushQueue();
  }

  async function removeQueuedItem(item: PendingAudioChunk) {
    removePendingChunk(item);
    const key = chunkKey(item.lectureId, item.chunkIndex);
    await deleteAudioBlob(key);
    setChunkErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
    setPending(readPendingChunks());
  }

  /* ------------------------------------------------------------------ */
  /* Waveform                                                            */
  /* ------------------------------------------------------------------ */
  function prepareCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(200, canvas.clientWidth || 600);
    const h = Math.max(80, canvas.clientHeight || 112);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawIdleWave() {
    const prepared = prepareCanvas();
    if (!prepared) return Infinity;
    const { ctx, w, h } = prepared;
    const styles = getComputedStyle(canvasRef.current!);
    const line = styles.getPropertyValue("--wave-idle").trim() || "#c9c6bd";
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    const bars = Math.max(24, Math.floor(w / 14));
    ctx.fillStyle = line;
    for (let i = 0; i < bars; i++) {
      const x = (i + 0.5) * (w / bars);
      const amp = i % 9 === 0 ? 12 : i % 4 === 0 ? 6 : 3;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x - 1, h / 2 - amp, 2, amp * 2);
    }
    return h;
  }

  function drawLiveWave() {
    if (recStateRef.current !== "recording") return;
    const prepared = prepareCanvas();
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    if (!prepared || !analyser || !canvas) {
      rafRef.current = requestAnimationFrame(drawLiveWave);
      return;
    }
    const { ctx, w, h } = prepared;
    const styles = getComputedStyle(canvas);
    const primary = styles.getPropertyValue("--wave-a").trim() || "#2f5a4f";
    const accent = styles.getPropertyValue("--wave-b").trim() || "#b26743";
    const idle = styles.getPropertyValue("--wave-idle").trim() || "#c9c6bd";
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    ctx.clearRect(0, 0, w, h);
    const bars = Math.max(32, Math.floor(w / 10));
    const gap = 3;
    const barWidth = Math.max(2, w / bars - gap);
    for (let i = 0; i < bars; i++) {
      const sourceIndex = Math.min(data.length - 1, Math.floor((i / bars) * data.length * 0.72));
      const value = data[sourceIndex] / 255;
      const minH = 3;
      const amplitude = Math.max(minH, value * (h * 0.44));
      const x = i * (w / bars);
      const gradient = ctx.createLinearGradient(0, h / 2 - amplitude, 0, h / 2 + amplitude);
      gradient.addColorStop(0, accent);
      gradient.addColorStop(1, primary);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      const radius = Math.min(barWidth / 2, 3);
      ctx.roundRect(x, h / 2 - amplitude, barWidth, amplitude * 2, radius);
      ctx.fill();
    }
    ctx.strokeStyle = idle;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    rafRef.current = requestAnimationFrame(drawLiveWave);
  }

  function startWaveLoop() {
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(drawLiveWave);
  }
  function stopWaveLoop() {
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
  }

  useEffect(() => {
    if (recState === "idle") {
      const timer = window.setTimeout(drawIdleWave, 30);
      const onResize = () => drawIdleWave();
      window.addEventListener("resize", onResize);
      return () => { window.clearTimeout(timer); window.removeEventListener("resize", onResize); };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recState, language]);

  /* ------------------------------------------------------------------ */
  /* Recorder                                                            */
  /* ------------------------------------------------------------------ */
  function startTicker() {
    if (tickRef.current !== null) return;
    lastTickRef.current = performance.now();
    tickRef.current = window.setInterval(() => {
      const now = performance.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      elapsedRef.current += delta;
      setElapsedMs(elapsedRef.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state === "recording" && streamRef.current && elapsedRef.current - chunkStartRef.current >= CHUNK_MS && !rotatingRef.current) {
        void rotateSegment();
      }
    }, 100);
  }
  function stopTicker() {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
  }

  function startSegment(lectureId: string, index: number, startMs: number, startPaused = false) {
    const stream = streamRef.current;
    if (!stream) return;
    const mime = pickRecorderMime();
    let recorder: MediaRecorder;
    try {
      recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch {
      recorder = new MediaRecorder(stream);
    }
    const parts: Blob[] = [];
    const type = recorder.mimeType || mime || "audio/webm";
    recorder.ondataavailable = (event) => { if (event.data && event.data.size > 0) parts.push(event.data); };
    recorder.onstop = () => {
      const duration = Math.max(250, Math.round(elapsedRef.current - startMs));
      const blob = new Blob(parts, { type });
      if (blob.size > 0) void queueRecordedChunk(lectureId, index, startMs, duration, blob);
    };
    try { recorder.start(1000); } catch { recorder.start(); }
    if (startPaused) recorder.pause();
    recorderRef.current = recorder;
    chunkStartRef.current = startMs;
  }

  async function rotateSegment() {
    if (rotatingRef.current) return;
    const current = recorderRef.current;
    const lectureId = selectedIdRef.current;
    if (!current || current.state === "inactive" || !streamRef.current || !lectureId) return;
    rotatingRef.current = true;
    try {
      const nextIndex = nextChunkIndexRef.current++;
      const nextStart = elapsedRef.current;
      const wasPaused = current.state === "paused";
      current.stop();
      startSegment(lectureId, nextIndex, nextStart, wasPaused);
    } finally {
      rotatingRef.current = false;
    }
  }

  async function startRecording() {
    setRecError("");
    if (!selectedId || !detail) {
      setRecError(t("Hãy tạo hoặc chọn một bài giảng trước khi ghi âm.", "Create or select a lecture before recording.", "錄音前請先建立或選擇講座。"));
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecError(t("Trình duyệt này không hỗ trợ ghi âm trực tiếp. Hãy tải tệp âm thanh lên.", "This browser does not support direct recording. Upload an audio file instead.", "此瀏覽器不支援直接錄音，請改為上傳音訊檔。"));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);
        analyserRef.current = analyser;
      }
      const pendingForLecture = readPendingChunks().filter((item) => item.lectureId === selectedId).map((item) => item.chunkIndex);
      const used = [...detailRef.current!.chunks.map((chunk) => chunk.chunk_index), ...pendingForLecture];
      nextChunkIndexRef.current = used.length ? Math.max(...used) + 1 : 0;
      elapsedRef.current = 0;
      chunkStartRef.current = 0;
      setElapsedMs(0);
      setAudioError("");
      startSegment(selectedId, nextChunkIndexRef.current++, 0);
      recStateRef.current = "recording";
      setRecState("recording");
      startTicker();
      startWaveLoop();
    } catch (error) {
      setRecError(error instanceof Error
        ? t(`Không thể truy cập micro: ${error.message}`, `Could not access the microphone: ${error.message}`, `無法使用麥克風：${error.message}`)
        : t("Không thể truy cập micro.", "Could not access the microphone.", "無法使用麥克風。"));
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      await audioCtxRef.current?.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
  }

  function pauseRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "recording") return;
    recorder.pause();
    stopTicker();
    stopWaveLoop();
    recStateRef.current = "paused";
    setRecState("paused");
    window.setTimeout(drawIdleWave, 20);
  }

  function resumeRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "paused") return;
    recorder.resume();
    recStateRef.current = "recording";
    setRecState("recording");
    startTicker();
    startWaveLoop();
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    stopTicker();
    stopWaveLoop();
    recStateRef.current = "idle";
    setRecState("idle");
    if (recorder && recorder.state !== "inactive") recorder.stop();
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    analyserRef.current = null;
    void audioCtxRef.current?.close().catch(() => undefined);
    audioCtxRef.current = null;
    window.setTimeout(drawIdleWave, 30);
  }

  useEffect(() => {
    return () => {
      stopTicker();
      stopWaveLoop();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try { recorder.stop(); } catch { /* ignore */ }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      analyserRef.current = null;
      void audioCtxRef.current?.close().catch(() => undefined);
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAudioFile(file: File) {
    if (!selectedId || !detailRef.current) {
      setRecError(t("Hãy chọn một bài giảng trước khi tải tệp.", "Select a lecture before uploading a file.", "上傳檔案前請先選擇講座。"));
      return;
    }
    if (recStateRef.current !== "idle") return;
    setRecError(""); setFileBusy(true); setFileProgress("");
    try {
      setFileProgress(t("Đang giải mã tệp âm thanh...", "Decoding audio file...", "正在解碼音訊檔..."));
      const slices = await sliceAudioFile(file, 40);
      const used = [...detailRef.current.chunks.map((chunk) => chunk.chunk_index), ...readPendingChunks().filter((item) => item.lectureId === selectedId).map((item) => item.chunkIndex)];
      let nextIndex = used.length ? Math.max(...used) + 1 : 0;
      for (let i = 0; i < slices.length; i++) {
        const slice = slices[i];
        const index = nextIndex++;
        const item: PendingAudioChunk = { lectureId: selectedId, chunkIndex: index, startMs: slice.startMs, durationMs: slice.durationMs };
        await saveAudioBlob(chunkKey(selectedId, index), slice.blob);
        addPendingChunk(item);
        setFileProgress(t(`Đã xếp hàng ${i + 1}/${slices.length} đoạn · 40 giây/đoạn`, `Queued ${i + 1}/${slices.length} chunks · 40s each`, `已排入 ${i + 1}/${slices.length} 個片段 · 每段 40 秒`));
      }
      setPending(readPendingChunks());
      setFileProgress(t("Đang tải lên và tạo transcript...", "Uploading and transcribing...", "正在上傳並產生逐字稿..."));
      await flushQueue();
      setFileProgress(t("Đã xử lý xong hàng đợi tệp.", "File queue processed.", "檔案佇列已處理完成。"));
    } catch (error) {
      setRecError(error instanceof Error ? error.message : t("Không xử lý được tệp âm thanh.", "Could not process the audio file.", "無法處理音訊檔。"));
      setFileProgress("");
    } finally { setFileBusy(false); }
  }

  /* ------------------------------------------------------------------ */
  /* Lecture CRUD + AI                                                   */
  /* ------------------------------------------------------------------ */
  async function createLecture() {
    const title = newTitle.trim();
    if (!title) { setListError(t("Nhập tên bài giảng.", "Enter a lecture title.", "請輸入講座名稱。")); return; }
    setCreating(true); setListError("");
    try {
      const result = await api<{ lecture: LectureDetail }>("/lectures", {
        method: "POST",
        body: JSON.stringify({ title, projectId: newProjectId || null, language: spokenLanguage }),
      });
      setNewTitle("");
      const summary: LectureSummary = {
        id: result.lecture.id, title: result.lecture.title, project_id: result.lecture.project_id, language: result.lecture.language,
        has_notes: false, notes_updated_at: null, created_at: result.lecture.created_at, updated_at: result.lecture.updated_at, chunk_count: 0,
      };
      setLectures((prev) => [summary, ...prev]);
      setSelectedId(result.lecture.id);
      selectedIdRef.current = result.lecture.id;
      setDetail({ lecture: result.lecture, chunks: [], messages: [] });
      detailRef.current = { lecture: result.lecture, chunks: [], messages: [] };
      setActiveTab("transcript");
      setNotice(t("Đã tạo bài giảng. Bấm Ghi âm để bắt đầu.", "Lecture created. Press Record to start.", "講座已建立，按錄音即可開始。"));
    } catch (error) {
      setListError(error instanceof Error ? error.message : t("Không tạo được bài giảng.", "Could not create the lecture.", "無法建立講座。"));
    } finally { setCreating(false); }
  }

  async function linkProject(projectId: string) {
    if (!selectedId) return;
    try {
      const result = await api<{ lecture: LectureDetail }>(`/lectures/${selectedId}`, { method: "PATCH", body: JSON.stringify({ projectId: projectId || null }) });
      setDetail((prev) => prev ? { ...prev, lecture: { ...prev.lecture, project_id: result.lecture.project_id } } : prev);
      setLectures((prev) => prev.map((item) => item.id === selectedId ? { ...item, project_id: result.lecture.project_id } : item));
      setNotice(t("Đã cập nhật dự án liên kết.", "Linked project updated.", "已更新連結的專案。"));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Không cập nhật được dự án liên kết.", "Could not update linked project.", "無法更新連結的專案。"));
    }
  }

  async function deleteLecture(lectureId: string, title: string) {
    if (recStateRef.current !== "idle") return;
    if (!window.confirm(t(`Xóa bài giảng "${title}" và toàn bộ transcript, ghi chú, bản ghi? Không thể hoàn tác.`, `Delete "${title}" with its transcript, notes and audio? This cannot be undone.`, `刪除「${title}」及其逐字稿、筆記與錄音？此操作無法復原。`))) return;
    try {
      await api(`/lectures/${lectureId}`, { method: "DELETE" });
      const remainingPending = readPendingChunks().filter((item) => item.lectureId !== lectureId);
      for (const item of readPendingChunks().filter((entry) => entry.lectureId === lectureId)) await deleteAudioBlob(chunkKey(item.lectureId, item.chunkIndex));
      writePendingChunks(remainingPending);
      setPending(remainingPending);
      const remaining = lectures.filter((item) => item.id !== lectureId);
      setLectures(remaining);
      if (selectedIdRef.current === lectureId) {
        setDetail(null); setSelectedId(""); selectedIdRef.current = "";
        if (remaining.length) void selectLecture(remaining[0].id);
      }
      setNotice(t("Đã xóa bài giảng.", "Lecture deleted.", "講座已刪除。"));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Không xóa được bài giảng.", "Could not delete the lecture.", "無法刪除講座。"));
    }
  }

  async function generateNotes() {
    if (!selectedId || !detail) return;
    setNotesBusy(true); setNotesError("");
    try {
      const result = await api<{ notes: Notes; notesLanguage: string }>(`/lectures/${selectedId}/notes`, { method: "POST", body: JSON.stringify({ language }) });
      const stamp = new Date().toISOString();
      setDetail((prev) => prev ? { ...prev, lecture: { ...prev.lecture, notes: result.notes, notes_language: result.notesLanguage, notes_updated_at: stamp } } : prev);
      setLectures((prev) => prev.map((item) => item.id === selectedId ? { ...item, has_notes: true, notes_updated_at: stamp } : item));
      setActiveTab((tab) => tab === "transcript" ? "summary" : tab);
    } catch (error) {
      setNotesError(error instanceof Error ? error.message : t("Không tạo được ghi chú.", "Could not generate notes.", "無法產生筆記。"));
    } finally { setNotesBusy(false); }
  }

  async function sendChat() {
    const message = chatInput.trim();
    if (!message || !selectedId || chatBusy) return;
    setChatBusy(true); setChatError("");
    try {
      const result = await api<{ answer: string; language: string }>(`/lectures/${selectedId}/chat`, { method: "POST", body: JSON.stringify({ message, language }) });
      const now = new Date().toISOString();
      setDetail((prev) => prev ? { ...prev, messages: [...prev.messages, { id: `local-u-${Date.now()}`, role: "user", content: message, language: result.language, created_at: now }, { id: `local-a-${Date.now()}`, role: "assistant", content: result.answer, language: result.language, created_at: now }] } : prev);
      setChatInput("");
      window.setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
      void fetchDetail(selectedId).catch(() => undefined);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : t("Không gửi được câu hỏi.", "Could not send the question.", "無法送出問題。"));
    } finally { setChatBusy(false); }
  }

  /* ------------------------------------------------------------------ */
  /* Audio playback                                                      */
  /* ------------------------------------------------------------------ */
  async function playChunk(chunk: Chunk) {
    if (!detail) return;
    setAudioError("");
    const audio = audioRef.current || new Audio();
    audioRef.current = audio;
    if (playingChunkId === chunk.id) {
      audio.pause();
      setPlayingChunkId(null);
      return;
    }
    try {
      let blob = await getAudioBlob(chunkKey(detail.lecture.id, chunk.chunk_index));
      if (!blob) {
        const response = await fetch(apiUrl(`/lectures/${detail.lecture.id}/chunks/${chunk.id}/audio`), {
          headers: token() ? { authorization: `Bearer ${token()}` } : {},
        });
        if (!response.ok) {
          let message = t("Không tải được đoạn ghi âm này.", "Could not load this audio chunk.", "無法載入此音訊片段。");
          try { const body = await response.json(); if (body?.error) message = body.error; } catch { /* keep localized fallback */ }
          throw new Error(message);
        }
        blob = await response.blob();
      }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      audio.src = url;
      audio.onended = () => setPlayingChunkId(null);
      audio.onerror = () => { setPlayingChunkId(null); setAudioError(t("Không phát được đoạn ghi âm này.", "Could not play this audio chunk.", "無法播放此音訊片段。")); };
      await audio.play();
      setPlayingChunkId(chunk.id);
    } catch (error) {
      setPlayingChunkId(null);
      setAudioError(error instanceof Error ? error.message : t("Không phát được đoạn ghi âm này.", "Could not play this audio chunk.", "無法播放此音訊片段。"));
    }
  }

  /* ------------------------------------------------------------------ */
  /* Derived values                                                      */
  /* ------------------------------------------------------------------ */
  const notesVisible = Boolean(detail?.lecture.notes && detail.lecture.notes_language === language);
  const notes = notesVisible ? normalizeNotes(detail?.lecture.notes) : EMPTY_NOTES;
  const visibleMessages = useMemo(
    () => (detail?.messages || []).filter((message) => message.language === language),
    [detail?.messages, language],
  );
  const pendingForSelected = pending.filter((item) => item.lectureId === selectedId);
  const hasCompletedTranscript = Boolean(detail?.chunks.some((chunk) => chunk.status === "completed" && (chunk.transcript.trim() || chunk.segments.length)));
  const noNotesYet = notesVisible && !notes.summary && !(notes.keyPoints?.length) && !(notes.terms?.length) && !(notes.methods?.length) && !(notes.assignments?.length) && !(notes.examPreparation?.length);

  const tabs: Array<{ id: NotesTab; label: string; icon: typeof FileText }> = [
    { id: "transcript", label: t("Toàn bộ transcript", "Full transcript", "完整逐字稿"), icon: FileText },
    { id: "summary", label: t("Ghi chú thông minh", "Smart notes", "智慧筆記"), icon: Sparkles },
    { id: "keyPoints", label: t("Ý chính", "Key points", "重點"), icon: ListChecks },
    { id: "terms", label: t("Thuật ngữ quan trọng", "Important terms", "重要術語"), icon: BookOpen },
    { id: "methods", label: t("Công thức & phương pháp", "Formula & methods", "公式與方法"), icon: Sigma },
    { id: "assignments", label: t("Bài tập được giao", "Assignment detection", "作業偵測"), icon: ClipboardList },
    { id: "exam", label: t("Ôn thi", "Exam preparation", "考試準備"), icon: GraduationCap },
  ];

  const modeLabel = language === "vi" ? "Phòng nghe bài giảng" : language === "zh-TW" ? "講座聆聽工作室" : "Lecture listening studio";
  const basisLabel = (basis?: string) => {
    if (basis === "explicit") return t("Trực tiếp từ bài giảng", "Explicit in lecture", "講座明確提及");
    if (basis === "explicit_emphasis") return t("Giáo viên nhấn mạnh", "Emphasized by teacher", "教師特別強調");
    return t("AI suy luận", "AI inferred", "AI 推論");
  };

  if (!signedIn) {
    return (
      <section className="studio-page lecture-studio">
        <header className="studio-header">
          <div className="studio-eyebrow"><span>Studio 01</span><i />{modeLabel}</div>
          <h1>{t("Nghe bài giảng, hiểu đến từng mốc thời gian.", "Listen to a lecture. Understand every timestamp.", "聆聽講座，掌握每個時間點。")}</h1>
          <p>{t("Ghi âm dài theo từng đoạn 40 giây, nhận transcript có mốc thời gian, tạo ghi chú học thuật và hỏi lại trợ lý AI ngay trên nội dung đã ghi.", "Record long lectures in 40-second chunks, receive timestamped transcripts, build academic notes and ask the AI assistant directly on what was recorded.", "以 40 秒片段錄製長講座，取得含時間戳的逐字稿，建立學術筆記，並直接針對錄音內容詢問 AI 助理。")}</p>
        </header>
        <div className="studio-gate">
          <div className="studio-gate-index">01</div>
          <div>
            <h2>{t("Đăng nhập để mở phòng nghe", "Sign in to open the listening studio", "登入以開啟聆聽工作室")}</h2>
            <p>{t("Bài giảng, bản ghi và ghi chú được lưu riêng theo tài khoản. Ứng dụng không tạo nội dung mẫu thay cho bài giảng thật của bạn.", "Lectures, recordings and notes are stored privately per account. The app never substitutes sample content for your real lecture.", "講座、錄音與筆記依帳號私人儲存，應用程式不會以範例內容取代您的真實講座。")}</p>
            <button className="btn btn-primary" onClick={onSignIn}>{t("Đăng nhập", "Sign in", "登入")} <ChevronRight size={15} /></button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="studio-page lecture-studio">
      <header className="studio-header">
        <div className="studio-eyebrow"><span>Studio 01</span><i />{modeLabel}</div>
        <div className="studio-header-row">
          <div>
            <h1>{t("Phòng nghe bài giảng", "Lecture listening room", "講座聆聽室")}</h1>
            <p>{t("Ghi âm liên tục thành từng đoạn 40 giây, lưu tạm khi mất mạng và tự tải lại khi có kết nối. Mỗi đoạn được nhận diện giọng nói kèm mốc thời gian.", "Records continuously in 40-second chunks, keeps them locally when offline and retries when the connection returns. Each chunk is transcribed with timestamps.", "以 40 秒片段連續錄音，離線時暫存於本機並在恢復連線後重試，每段皆附時間戳轉錄。")}</p>
          </div>
          <div className="studio-status-rail">
            <span className={`status-chip ${isOnline ? "ok" : "warn"}`}>{isOnline ? <Check size={13} /> : <WifiOff size={13} />}{isOnline ? t("Trực tuyến", "Online", "線上") : t("Ngoại tuyến · lưu tạm", "Offline · saved locally", "離線 · 本機暫存")}</span>
            {pending.length > 0 && <span className="status-chip accent"><Upload size={13} />{pending.length} {t("đoạn chờ tải", "chunks queued", "片段待上傳")}</span>}
          </div>
        </div>
      </header>

      {notice && <div className="studio-notice" role="status"><Check size={14} /><span>{notice}</span></div>}

      <div className="lecture-layout">
        <aside className="studio-panel lecture-library">
          <div className="panel-heading"><span className="panel-index">A</span><h2>{t("Thư viện bài giảng", "Lecture index", "講座索引")}</h2></div>
          <form className="lecture-create" onSubmit={(event) => { event.preventDefault(); void createLecture(); }}>
            <label className="field-label" htmlFor="lecture-title">{t("Tên bài giảng", "Lecture title", "講座名稱")}</label>
            <input id="lecture-title" className="text-input" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder={t("VD: Viễn thám – Buổi 04", "e.g. Remote sensing – Session 04", "例如：遙測 – 第 04 講")} maxLength={200} />
            <div className="field-row">
              <div>
                <label className="field-label" htmlFor="lecture-language">{t("Ngôn ngữ nói", "Spoken language", "口說語言")}</label>
                <select id="lecture-language" className="text-input" value={spokenLanguage} onChange={(event) => setSpokenLanguage(event.target.value)}>
                  <option value="vi">Tiếng Việt</option>
                  <option value="zh-TW">繁體中文</option>
                  <option value="zh-CN">简体中文</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="lecture-project">{t("Dự án liên kết", "Linked project", "連結專案")}</label>
                <select id="lecture-project" className="text-input" value={newProjectId} onChange={(event) => setNewProjectId(event.target.value)}>
                  <option value="">{t("Không liên kết", "None", "不連結")}</option>
                  {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
                </select>
              </div>
            </div>
            {listError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{listError}</span></div>}
            <button className="btn btn-primary btn-block" type="submit" disabled={creating || recState !== "idle"}>{creating ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}{creating ? t("Đang tạo...", "Creating...", "建立中...") : t("Tạo bài giảng", "Create lecture", "建立講座")}</button>
          </form>

          <div className="lecture-list-head"><span>{t("Đã lưu", "Saved", "已儲存")}</span><b>{lectures.length.toString().padStart(2, "0")}</b></div>
          {loadingList && <div className="loading-line"><Loader2 size={15} className="spin" />{t("Đang tải...", "Loading...", "載入中...")}</div>}
          {!loadingList && !lectures.length && <p className="panel-empty">{t("Chưa có bài giảng. Tạo bài giảng đầu tiên ở phía trên.", "No lectures yet. Create your first lecture above.", "尚無講座，請在上方建立第一筆。")}</p>}
          <div className="lecture-list">
            {lectures.map((lecture) => (
              <div key={lecture.id} className={`lecture-item ${lecture.id === selectedId ? "active" : ""}`}>
                <button className="lecture-item-main" onClick={() => void selectLecture(lecture.id)} disabled={recState !== "idle" && lecture.id !== selectedId}>
                  <span className="lecture-item-title">{lecture.title}</span>
                  <span className="lecture-item-meta"><Clock3 size={12} />{formatDate(lecture.updated_at, locale)} · {lecture.chunk_count} {t("đoạn", "chunks", "片段")} · {lecture.language}</span>
                  <span className="lecture-item-tags">
                    {lecture.has_notes && <em>{t("có ghi chú", "notes ready", "已有筆記")}</em>}
                    {lecture.project_id && <em className="project">{t("đã liên kết dự án", "project linked", "已連結專案")}</em>}
                  </span>
                </button>
                <button className="icon-action danger" title={t("Xóa bài giảng", "Delete lecture", "刪除講座")} aria-label={t("Xóa bài giảng", "Delete lecture", "刪除講座")} onClick={() => void deleteLecture(lecture.id, lecture.title)} disabled={recState !== "idle"}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </aside>

        <div className="lecture-main">
          <section className="studio-panel recorder-deck">
            <div className="panel-heading"><span className="panel-index">B</span><h2>{t("Bàn ghi âm", "Recording deck", "錄音台")}</h2>{detail && <span className="panel-meta">{detail.lecture.title} · {detail.chunks.length} {t("đoạn đã xử lý", "chunks processed", "片段已處理")}</span>}</div>
            {!detail && !loadingDetail && <p className="panel-empty">{t("Chọn một bài giảng trong thư viện hoặc tạo bài giảng mới để bắt đầu ghi âm.", "Choose a lecture from the index or create a new one to start recording.", "請從索引選擇講座或建立新講座以開始錄音。")}</p>}
            {loadingDetail && <div className="loading-line"><Loader2 size={15} className="spin" />{t("Đang mở bài giảng...", "Opening lecture...", "正在開啟講座...")}</div>}
            {detail && (
              <>
                <div className="recorder-meta">
                  <div>
                    <span className="meta-label">{t("Đang mở", "Open lecture", "目前講座")}</span>
                    <b>{detail.lecture.title}</b>
                  </div>
                  <label className="inline-select">
                    <span className="meta-label">{t("Dự án liên kết", "Linked project", "連結專案")}</span>
                    <select className="text-input" value={detail.lecture.project_id || ""} onChange={(event) => void linkProject(event.target.value)} disabled={recState !== "idle"}>
                      <option value="">{t("Không liên kết", "None", "不連結")}</option>
                      {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
                    </select>
                  </label>
                </div>
                <div className="recorder-stage">
                  <div className="recorder-timer">
                    <span className={`rec-dot ${recState}`} />
                    <strong>{formatTime(elapsedMs)}</strong>
                    <small>{recState === "recording" ? t("Đang ghi · mỗi 40 giây tự chia đoạn", "Recording · auto-split every 40s", "錄音中 · 每 40 秒自動分段") : recState === "paused" ? t("Đã tạm dừng", "Paused", "已暫停") : t("Sẵn sàng ghi âm", "Ready to record", "準備錄音")}</small>
                  </div>
                  <canvas ref={canvasRef} className="waveform-canvas" aria-label={t("Biểu đồ sóng âm", "Live audio waveform", "即時音訊波形")} />
                </div>
                <div className="recorder-controls">
                  {recState === "idle" && <button className="btn btn-primary" onClick={() => void startRecording()} disabled={!selectedId}><Mic size={16} />{t("Bắt đầu ghi âm", "Start recording", "開始錄音")}</button>}
                  {recState === "recording" && <button className="btn btn-secondary" onClick={pauseRecording}><Pause size={16} />{t("Tạm dừng", "Pause", "暫停")}</button>}
                  {recState === "paused" && <button className="btn btn-primary" onClick={resumeRecording}><Play size={16} />{t("Tiếp tục", "Resume", "繼續")}</button>}
                  {recState !== "idle" && <button className="btn btn-secondary" onClick={stopRecording}><Square size={15} />{t("Dừng & lưu", "Stop & save", "停止並儲存")}</button>}
                  <span className="control-divider" />
                  <button className="btn btn-ghost" onClick={() => fileInputRef.current?.click()} disabled={fileBusy || recState !== "idle"}><Upload size={15} />{fileBusy ? t("Đang xử lý tệp...", "Processing file...", "處理檔案中...") : t("Tải tệp âm thanh", "Upload audio file", "上傳音訊檔")}</button>
                  <input ref={fileInputRef} type="file" hidden accept="audio/*,.mp3,.m4a,.wav,.webm,.ogg,.aac" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void handleAudioFile(file); }} />
                </div>
                {fileProgress && <div className="inline-note"><Loader2 size={13} className="spin" /><span>{fileProgress}</span></div>}
                {recError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{recError}</span></div>}
                <p className="recorder-hint">{t("Tệp dài được chia tự động thành các đoạn WAV 16 kHz 40 giây ngay trên thiết bị để vừa giới hạn máy chủ. Bản ghi được lưu cùng bài giảng sau khi xử lý.", "Long files are split on-device into 40-second 16 kHz WAV chunks to respect server request limits. Audio is saved with the lecture once processed.", "長檔案會先在裝置上切成 40 秒、16 kHz 的 WAV 片段以符合伺服器限制，處理完成後音訊會隨講座一併儲存。")}</p>

                {pending.length > 0 && (
                  <div className="queue-box">
                    <div className="queue-head">
                      <div><b>{t("Hàng đợi tải lên", "Upload queue", "上傳佇列")}</b><small>{pendingForSelected.length} {t("đoạn của bài giảng này", "chunks for this lecture", "個此講座片段")} · {pending.length} {t("tổng cộng", "total", "總計")}</small></div>
                      <button className="btn btn-ghost btn-small" onClick={() => void flushQueue()} disabled={!isOnline || uploadingKeys.size > 0}><RefreshCw size={13} />{t("Thử lại", "Retry now", "立即重試")}</button>
                    </div>
                    {pending.map((item) => {
                      const key = chunkKey(item.lectureId, item.chunkIndex);
                      const uploading = uploadingKeys.has(key);
                      const error = chunkErrors[key];
                      const lectureTitle = lectures.find((entry) => entry.id === item.lectureId)?.title || t("Bài giảng chưa rõ", "Unknown lecture", "未知講座");
                      return (
                        <div className={`queue-row ${error ? "error" : ""}`} key={key}>
                          <span className="queue-time">{formatTime(item.startMs)}</span>
                          <span className="queue-copy"><b>{lectureTitle} · {t("đoạn", "chunk", "片段")} #{item.chunkIndex}</b><small>{error || (uploading ? t("Đang tải lên...", "Uploading...", "上傳中...") : isOnline ? t("Đang chờ tải lên", "Queued", "等待上傳") : t("Lưu tạm trên thiết bị, sẽ tự tải khi có mạng", "Saved locally, will upload when online", "已本機暫存，連線後自動上傳"))}</small></span>
                          {uploading ? <Loader2 size={15} className="spin" /> : <button className="icon-action" title={t("Bỏ khỏi hàng đợi", "Remove from queue", "從佇列移除")} aria-label={t("Bỏ khỏi hàng đợi", "Remove from queue", "從佇列移除")} onClick={() => void removeQueuedItem(item)}><Trash2 size={13} /></button>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          {detail && (
            <div className="lecture-workbench">
              <section className="studio-panel transcript-panel">
                <div className="tabs-bar" role="tablist" aria-label={t("Chế độ học bài giảng", "Lecture study modes", "講座學習模式")}>
                  {tabs.map((tab) => (
                    <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} className={`tab-button ${activeTab === tab.id ? "active" : ""}`} onClick={() => setActiveTab(tab.id)}>
                      <tab.icon size={14} /><span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                {activeTab === "transcript" && (
                  <div className="tab-body">
                    <div className="tab-head">
                      <div><h3>{t("Dòng thời gian bài giảng", "Lecture timeline", "講座時間軸")}</h3><p>{t("Bấm mốc thời gian để nghe lại đoạn ghi âm tương ứng. Đoạn không nhận diện được sẽ được đánh dấu rõ.", "Click a timestamp to replay that recorded chunk. Audio that cannot be recognized is explicitly marked.", "點擊時間戳可重播對應錄音；無法辨識的片段會明確標示。")}</p></div>
                      {audioError && <span className="inline-error compact" role="alert"><AlertCircle size={13} />{audioError}</span>}
                    </div>
                    {detail.chunks.length === 0 && (
                      <div className="panel-empty rich"><Mic size={22} /><b>{t("Chưa có transcript", "No transcript yet", "尚無逐字稿")}</b><p>{t("Bắt đầu ghi âm hoặc tải tệp âm thanh. Sau khoảng 40 giây, đoạn đầu tiên sẽ xuất hiện tại đây kèm mốc thời gian.", "Start recording or upload an audio file. After roughly 40 seconds the first chunk appears here with its timestamp.", "開始錄音或上傳音訊檔，約 40 秒後第一段內容會連同時間戳顯示於此。")}</p></div>
                    )}
                    <div className="transcript-list">
                      {detail.chunks.map((chunk) => {
                        const start = chunk.start_ms;
                        const end = chunk.start_ms + chunk.duration_ms;
                        const segments = Array.isArray(chunk.segments) ? chunk.segments : [];
                        const hasText = chunk.transcript.trim().length > 0 || segments.some((segment) => segment.text.trim().length > 0);
                        const isPlaying = playingChunkId === chunk.id;
                        return (
                          <article className={`transcript-chunk ${chunk.status} ${isPlaying ? "playing" : ""}`} key={chunk.id}>
                            <div className="chunk-mark">
                              <button className="time-code" onClick={() => void playChunk(chunk)} disabled={chunk.status !== "completed"} title={isPlaying ? t("Dừng phát", "Pause audio", "暫停播放") : t("Nghe đoạn này", "Play this chunk", "播放此片段")}>
                                {isPlaying ? <Pause size={12} /> : <Volume2 size={12} />}<span>{formatTime(start)}</span>
                              </button>
                              <i />
                              <small>{formatTime(end)}</small>
                            </div>
                            <div className="chunk-copy">
                              {chunk.status === "failed" ? (
                                <p className="chunk-failed"><AlertCircle size={14} />{t("Đoạn này chưa nhận diện được do lỗi tải lên.", "This chunk could not be transcribed because the upload failed.", "此片段因上傳失敗而無法轉錄。")}{chunk.error ? <span> · {chunk.error}</span> : null}</p>
                              ) : chunk.status !== "completed" ? (
                                <p className="chunk-pending"><Loader2 size={14} className="spin" />{t("Đang xử lý đoạn ghi âm...", "Processing chunk...", "正在處理音訊片段...")}</p>
                              ) : !hasText ? (
                                <p className="chunk-unrecognized">[{t("Không nhận diện được", "Unrecognized", "無法辨識")}]</p>
                              ) : segments.length > 0 ? (
                                segments.map((segment, index) => (
                                  <div className="segment-row" key={`${chunk.id}-${index}`}>
                                    <button className="segment-time" onClick={() => void playChunk(chunk)} title={t("Phát từ đoạn này", "Play from this chunk", "從此片段播放")}>{formatTime(segment.startMs)}</button>
                                    <p>{segment.text}</p>
                                  </div>
                                ))
                              ) : (
                                <div className="segment-row"><button className="segment-time" onClick={() => void playChunk(chunk)}>{formatTime(start)}</button><p>{chunk.transcript}</p></div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab !== "transcript" && (
                  <div className="tab-body">
                    <div className="tab-head">
                      <div><h3>{tabs.find((tab) => tab.id === activeTab)?.label}</h3><p>{t("Nội dung được tạo từ transcript hiện tại bằng ngôn ngữ giao diện đang chọn. Không bịa nội dung không có trong bài giảng.", "Generated from the current transcript in the selected interface language, without inventing content absent from the lecture.", "依目前逐字稿與介面語言產生，不會捏造講座中不存在的內容。")}</p></div>
                      <button className="btn btn-secondary btn-small" onClick={() => void generateNotes()} disabled={notesBusy || !hasCompletedTranscript}><Sparkles size={14} />{notesBusy ? t("Đang phân tích...", "Analyzing...", "分析中...") : notesVisible && !noNotesYet ? t("Tạo lại ghi chú", "Regenerate notes", "重新產生筆記") : t("Tạo ghi chú", "Generate notes", "產生筆記")}</button>
                    </div>
                    {!hasCompletedTranscript && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{t("Chưa có transcript hoàn chỉnh. Hãy ghi âm hoặc tải tệp âm thanh trước.", "No completed transcript yet. Record audio or upload a file first.", "尚無完整逐字稿，請先錄音或上傳音訊檔。")}</span></div>}
                    {notesError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{notesError}</span></div>}
                    {notesBusy && <div className="loading-block"><Loader2 size={18} className="spin" /><b>{t("AI đang đọc transcript và soạn ghi chú học thuật...", "AI is reading the transcript and drafting academic notes...", "AI 正在閱讀逐字稿並整理學術筆記...")}</b><span>{t("Quá trình này thường mất vài giây đến dưới một phút tùy độ dài bài giảng.", "This usually takes a few seconds up to about a minute depending on lecture length.", "依講座長度，通常需要數秒至約一分鐘。")}</span></div>}
                    {!notesBusy && detail.lecture.notes && !notesVisible && (
                      <div className="language-gate">
                        <AlertCircle size={18} />
                        <div><b>{t("Ghi chú đã lưu thuộc ngôn ngữ khác.", "Saved notes use a different language.", "已儲存的筆記使用其他語言。")}</b><p>{t("Để giữ một ngôn ngữ duy nhất trên trang, nội dung cũ được ẩn. Hãy tạo lại bằng ngôn ngữ hiện tại.", "To keep one language per page, the old content is hidden. Generate notes again in the current language.", "為維持頁面單一語言，舊內容已隱藏，請以目前語言重新產生。")}</p></div>
                      </div>
                    )}
                    {!notesBusy && notesVisible && noNotesYet && <div className="panel-empty rich"><Sparkles size={22} /><b>{t("Chưa có ghi chú học thuật", "No study notes yet", "尚無學習筆記")}</b><p>{t("Bấm Tạo ghi chú để AI phân tích transcript thành ghi chú thông minh, ý chính, thuật ngữ, phương pháp và gợi ý ôn thi kèm mốc thời gian.", "Click Generate notes to turn the transcript into smart notes, key points, terms, methods and exam guidance with timestamps.", "點擊產生筆記，讓 AI 將逐字稿整理成智慧筆記、重點、術語、方法與考試準備並附時間戳。")}</p></div>}

                    {!notesBusy && notesVisible && !noNotesYet && activeTab === "summary" && (
                      <div className="notes-content">
                        <div className="summary-block"><span className="meta-label">{t("Tóm tắt", "Summary", "摘要")}</span><p>{notes.summary || t("Chưa có tóm tắt.", "No summary provided.", "未提供摘要。")}</p></div>
                        <div className="notes-stat-grid">
                          <div><b>{notes.keyPoints?.length || 0}</b><span>{t("ý chính", "key points", "重點")}</span></div>
                          <div><b>{notes.terms?.length || 0}</b><span>{t("thuật ngữ", "terms", "術語")}</span></div>
                          <div><b>{notes.methods?.length || 0}</b><span>{t("phương pháp", "methods", "方法")}</span></div>
                          <div><b>{notes.assignments?.length || 0}</b><span>{t("bài tập", "assignments", "作業")}</span></div>
                          <div><b>{notes.examPreparation?.length || 0}</b><span>{t("chủ đề ôn thi", "exam topics", "考試主題")}</span></div>
                        </div>
                        <p className="notes-foot">{detail.lecture.notes_updated_at ? `${t("Cập nhật", "Updated", "更新於")} ${new Date(detail.lecture.notes_updated_at).toLocaleString(locale)}` : ""}</p>
                      </div>
                    )}

                    {!notesBusy && notesVisible && !noNotesYet && activeTab === "keyPoints" && (
                      <div className="notes-content">
                        {(notes.keyPoints || []).length === 0 && <p className="panel-empty">{t("Không có ý chính nào được xác định trong transcript.", "No key points were identified in the transcript.", "逐字稿中未辨識出重點。")}</p>}
                        <ol className="note-list">
                          {(notes.keyPoints || []).map((item, index) => (
                            <li key={index}><span className="note-number">{String(index + 1).padStart(2, "0")}</span><div><p>{item.text}</p><div className="note-tags"><span className={`basis-badge ${item.basis === "explicit" ? "explicit" : "inferred"}`}>{basisLabel(item.basis)}</span>{(item.timestamps || []).map((ts) => <code key={ts}>{ts}</code>)}</div></div></li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {!notesBusy && notesVisible && !noNotesYet && activeTab === "terms" && (
                      <div className="notes-content">
                        {(notes.terms || []).length === 0 && <p className="panel-empty">{t("Không có thuật ngữ nào được xác định.", "No terms were identified.", "未辨識出術語。")}</p>}
                        <div className="term-grid">
                          {(notes.terms || []).map((item, index) => (
                            <article key={index} className="term-card"><h4>{item.term}</h4><p>{item.explanation}</p><div className="note-tags"><span className={`basis-badge ${item.basis === "explicit" ? "explicit" : "inferred"}`}>{basisLabel(item.basis)}</span>{(item.timestamps || []).map((ts) => <code key={ts}>{ts}</code>)}</div></article>
                          ))}
                        </div>
                      </div>
                    )}

                    {!notesBusy && notesVisible && !noNotesYet && activeTab === "methods" && (
                      <div className="notes-content">
                        {(notes.methods || []).length === 0 && <p className="panel-empty">{t("Không có công thức hoặc phương pháp nào được xác định.", "No formulas or methods were identified.", "未辨識出公式或方法。")}</p>}
                        <div className="method-list">
                          {(notes.methods || []).map((item, index) => (
                            <article key={index} className="method-card">
                              <div className="method-head"><span className="note-number">{String(index + 1).padStart(2, "0")}</span><h4>{item.name}</h4></div>
                              <p>{item.description}</p>
                              {(item.steps || []).length > 0 && <ol className="method-steps">{(item.steps || []).map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol>}
                              <div className="note-tags"><span className={`basis-badge ${item.basis === "explicit" ? "explicit" : "inferred"}`}>{basisLabel(item.basis)}</span>{(item.timestamps || []).map((ts) => <code key={ts}>{ts}</code>)}</div>
                            </article>
                          ))}
                        </div>
                      </div>
                    )}

                    {!notesBusy && notesVisible && !noNotesYet && activeTab === "assignments" && (
                      <div className="notes-content">
                        {(notes.assignments || []).length === 0 && <p className="panel-empty">{t("Giáo viên chưa giao bài tập nào trong phần transcript này. Không có bài tập nào được tự tạo thêm.", "The teacher did not assign any tasks in this transcript. No assignments are invented.", "此逐字稿中教師尚未指派作業，系統不會自行捏造。")}</p>}
                        <div className="assignment-list">
                          {(notes.assignments || []).map((item, index) => (
                            <article key={index} className="assignment-card">
                              <div className="assignment-head"><ClipboardList size={16} /><b>{item.task}</b></div>
                              <div className="assignment-meta"><span>{t("Hạn nộp:", "Deadline:", "截止：")} <strong>{item.deadline || t("Chưa nêu", "Not stated", "未說明")}</strong></span><span className={`basis-badge ${item.basis === "explicit" ? "explicit" : "inferred"}`}>{basisLabel(item.basis)}</span></div>
                              {item.notes && <p>{item.notes}</p>}
                              {(item.timestamps || []).length > 0 && <div className="note-tags">{(item.timestamps || []).map((ts) => <code key={ts}>{ts}</code>)}</div>}
                            </article>
                          ))}
                        </div>
                      </div>
                    )}

                    {!notesBusy && notesVisible && !noNotesYet && activeTab === "exam" && (
                      <div className="notes-content">
                        {(notes.examPreparation || []).length === 0 && <p className="panel-empty">{t("Không có gợi ý ôn thi nào được xác định.", "No exam preparation topics were identified.", "未辨識出考試準備主題。")}</p>}
                        <ol className="note-list">
                          {(notes.examPreparation || []).map((item, index) => (
                            <li key={index}><span className="note-number">{String(index + 1).padStart(2, "0")}</span><div><p><strong>{item.topic}</strong> — {item.why}</p><div className="note-tags"><span className={`basis-badge ${item.basis === "explicit_emphasis" ? "explicit" : "inferred"}`}>{basisLabel(item.basis)}</span>{(item.timestamps || []).map((ts) => <code key={ts}>{ts}</code>)}</div></div></li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <aside className="studio-panel qa-panel">
                <div className="panel-heading"><span className="panel-index">C</span><h2>{t("Hỏi bài giảng", "Ask the lecture", "詢問講座")}</h2></div>
                <p className="qa-lead"><MessageSquare size={14} />{t("Câu trả lời chỉ dựa trên transcript đã ghi và dẫn mốc thời gian [mm:ss].", "Answers use only the recorded transcript and cite [mm:ss] timestamps.", "回答僅依據已錄製的逐字稿，並標註 [mm:ss] 時間戳。")}</p>
                <div className="qa-thread">
                  {visibleMessages.length === 0 && <p className="panel-empty">{t("Chưa có câu hỏi nào. Hãy hỏi ví dụ: Giáo viên giải thích công thức ở phút nào?", "No questions yet. Try asking: At what minute did the teacher explain the formula?", "尚無提問。例如可問：老師在第幾分鐘講解公式？")}</p>}
                  {visibleMessages.map((message) => (
                    <div className={`qa-message ${message.role}`} key={message.id}>
                      <span className="qa-role">{message.role === "user" ? t("Bạn", "You", "你") : "MAPSTEPS AI"}</span>
                      <p>{message.content}</p>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                {chatError && <div className="inline-error" role="alert"><AlertCircle size={14} /><span>{chatError}</span></div>}
                <div className="qa-compose">
                  <textarea className="text-input" rows={3} value={chatInput} onChange={(event) => setChatInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendChat(); } }} placeholder={hasCompletedTranscript ? t("Đặt câu hỏi về nội dung bài giảng...", "Ask about the lecture content...", "針對講座內容提問...") : t("Cần transcript hoàn chỉnh trước khi hỏi.", "A completed transcript is required before asking.", "需要完整逐字稿後才能提問。")} disabled={!hasCompletedTranscript || chatBusy} maxLength={4000} />
                  <button className="btn btn-primary" onClick={() => void sendChat()} disabled={!hasCompletedTranscript || chatBusy || !chatInput.trim()}>{chatBusy ? <Loader2 size={15} className="spin" /> : <Send size={15} />}{t("Gửi", "Send", "送出")}</button>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
