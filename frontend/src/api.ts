const BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;

export async function api<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? "GET",
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = (data as any)?.detail;
    throw new Error(typeof d === "string" ? d : "خطا در ارتباط با سرور");
  }
  return data as T;
}
