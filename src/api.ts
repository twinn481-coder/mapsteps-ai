const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";
export const isStaticPreview = import.meta.env.VITE_STATIC_PREVIEW === "true";
export function token() { return isStaticPreview ? null : localStorage.getItem("mapsteps_token"); }
export function apiUrl(path: string) { return `${API_BASE}${path}`; }
export function clearToken() { localStorage.removeItem("mapsteps_token"); }
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isStaticPreview) {
    throw new Error("This is a read-only GitHub Pages preview. Accounts, project data, file uploads and AI require the hosted API.");
  }
  const headers = new Headers(options.headers);
  if (token()) headers.set("authorization", `Bearer ${token()}`);
  if (options.body && !(options.body instanceof FormData)) headers.set("content-type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    if (body.error) {
      const details = Array.isArray(body.details)
        ? body.details.map((item: { path?: string; message?: string }) => item?.message).filter(Boolean).join(" ")
        : "";
      throw new Error(details ? `${String(body.error)} ${details}` : String(body.error));
    }
    if (response.status === 429) {
      const retry = response.headers.get("retry-after");
      throw new Error(retry ? `Too many requests. Please try again in ${retry} seconds.` : "Too many requests. Please wait a moment and try again.");
    }
    throw new Error(`Request failed (${response.status}).`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}
