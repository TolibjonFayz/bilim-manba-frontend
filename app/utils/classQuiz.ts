/**
 * "Sinf bilan test" API yordamchisi (backend: /class-quiz). apiBase setup
 * ichida olinib beriladi — await'dan keyin Nuxt konteksti yo'qolishi mumkin.
 */
export const SITE = "https://bilimmanba.uz";

export const classLink = (code: string) => `${SITE}/sinf/${code}`;

export async function classApi<T = any>(
  apiBase: string,
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; message: string; status?: number }> {
  let token: string | null = null;
  try {
    token = localStorage.getItem("access_token");
  } catch {}
  try {
    const data = await $fetch<T>(`/class-quiz${path}`, {
      method,
      baseURL: apiBase,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body,
    });
    return { ok: true, data };
  } catch (err: any) {
    const m = err?.data?.message;
    return {
      ok: false,
      status: err?.statusCode ?? err?.status,
      message:
        (Array.isArray(m) ? m[0] : m) ||
        "Internet bilan muammo — qayta urinib ko'ring",
    };
  }
}

/** Telegram'da yuborish havolasi (sinf guruhiga) */
export const telegramShare = (url: string, text: string) =>
  `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
