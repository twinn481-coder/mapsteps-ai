export type UiLang = "en" | "vi" | "zh-TW";

export function tx(language: UiLang, vi: string, en: string, zh: string) {
  return language === "vi" ? vi : language === "zh-TW" ? zh : en;
}

/* ---------------------------------------------------------------------------
 * Local audio chunk persistence (IndexedDB, fallback to memory).
 * Blobs stay on the user's device for click-to-play and offline retry.
 * ------------------------------------------------------------------------- */
const DB_NAME = "mapsteps-learning-audio";
const STORE = "chunks";
const memoryBlobs = new Map<string, Blob>();
export const PENDING_KEY = "mapsteps_pending_audio_chunks";

export type PendingAudioChunk = {
  lectureId: string;
  chunkIndex: number;
  startMs: number;
  durationMs: number;
};

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB unavailable")); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open audio storage"));
  });
}

export async function saveAudioBlob(key: string, blob: Blob) {
  memoryBlobs.set(key, blob);
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch { /* memory fallback keeps the current session usable */ }
}

export function chunkKey(lectureId: string, chunkIndex: number) {
  return `${lectureId}:${chunkIndex}`;
}

export async function deleteAudioBlob(key: string) {
  memoryBlobs.delete(key);
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch { /* memory fallback only */ }
}

export async function getAudioBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openAudioDb();
    const blob = await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => resolve((request.result as Blob) || null);
      request.onerror = () => resolve(null);
    });
    db.close();
    if (blob) return blob;
  } catch { /* fallback below */ }
  return memoryBlobs.get(key) || null;
}

export function readPendingChunks(): PendingAudioChunk[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(PENDING_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.lectureId === "string" && Number.isInteger(item.chunkIndex)) : [];
  } catch { return []; }
}
export function writePendingChunks(items: PendingAudioChunk[]) {
  localStorage.setItem(PENDING_KEY, JSON.stringify(items));
}
export function addPendingChunk(item: PendingAudioChunk) {
  const list = readPendingChunks().filter((entry) => !(entry.lectureId === item.lectureId && entry.chunkIndex === item.chunkIndex));
  list.push(item);
  writePendingChunks(list);
}
export function removePendingChunk(item: PendingAudioChunk) {
  writePendingChunks(readPendingChunks().filter((entry) => !(entry.lectureId === item.lectureId && entry.chunkIndex === item.chunkIndex)));
}

/* ---------------------------------------------------------------------------
 * Audio file decoding + WAV chunk slicing (16 kHz mono, 16-bit PCM).
 * Long files are split client-side so each upload stays below serverless limits.
 * ------------------------------------------------------------------------- */
function encodeWav(samples: Float32Array, sampleRate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export type WavSlice = { blob: Blob; startMs: number; durationMs: number };

export async function sliceAudioFile(file: File, segmentSeconds = 40): Promise<WavSlice[]> {
  const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextCtor) throw new Error("This browser cannot decode audio files.");
  const context = new AudioContextCtor();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await context.decodeAudioData(arrayBuffer);
    const targetRate = 16000;
    const totalSeconds = decoded.duration;
    const durationSec = Math.max(1, Math.floor(totalSeconds / segmentSeconds) + (totalSeconds % segmentSeconds > 0.5 ? 1 : 0));
    const slices: WavSlice[] = [];
    for (let seg = 0; seg < durationSec; seg++) {
      const startSec = seg * segmentSeconds;
      const endSec = Math.min(totalSeconds, startSec + segmentSeconds);
      const outputLength = Math.max(1, Math.round((endSec - startSec) * targetRate));
      const samples = new Float32Array(outputLength);
      const channels = decoded.numberOfChannels;
      const ratio = decoded.sampleRate / targetRate;
      for (let i = 0; i < outputLength; i++) {
        const sourcePos = (startSec * decoded.sampleRate) + i * ratio;
        const idx = Math.floor(sourcePos);
        if (idx >= decoded.length) break;
        let value = 0;
        for (let ch = 0; ch < channels; ch++) {
          const data = decoded.getChannelData(ch);
          value += data[Math.min(idx, data.length - 1)];
        }
        samples[i] = value / channels;
      }
      slices.push({ blob: encodeWav(samples, targetRate), startMs: Math.round(startSec * 1000), durationMs: Math.round((endSec - startSec) * 1000) });
    }
    return slices;
  } finally {
    await context.close().catch(() => undefined);
  }
}
