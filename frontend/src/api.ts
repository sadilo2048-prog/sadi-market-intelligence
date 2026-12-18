const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL?.trim().replace(/\/$/, "");
const BASE = BACKEND_URL ? `${BACKEND_URL}/api` : null;

export async function api<T = any>(path: string, opts: { method?: string; body?: any; signal?: AbortSignal } = {}): Promise<T> {
  if (!BASE) throw new Error("نشانی سرور تنظیم نشده است؛ EXPO_PUBLIC_BACKEND_URL را در تنظیمات build وارد کنید.");
  const res = await fetch(`${BASE}${path.startsWith("/") ? path : `/${path}`}`, {
    method: opts.method ?? "GET",
    headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = (data as any)?.detail;
    throw new Error(typeof detail === "string" ? detail : `خطا در ارتباط با سرور (${res.status})`);
  }
  return data as T;
}
