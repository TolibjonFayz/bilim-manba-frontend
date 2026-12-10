/**
 * Taklif havolasi (?ref=KOD): kimdir do'stini olib kelsa va do'sti BIRINCHI
 * testini yechsa — taklif qilganga +20 ball (backend: QuizPointsService).
 * Birinchi kelgan havola 30 kun eslab qolinadi.
 */
const KEY = "bm_ref";
const TTL = 30 * 24 * 3600 * 1000;
const CODE = /^[A-HJ-NP-Z2-9]{7}$/;

export function captureRef(v: unknown) {
  const code = String(Array.isArray(v) ? v[0] : (v ?? "")).trim().toUpperCase();
  if (!CODE.test(code)) return;
  try {
    if (storedRef()) return; // birinchi taklif qolsin
    localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {}
}

export function storedRef(): string | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    const { code, at } = JSON.parse(raw);
    if (!CODE.test(code) || Date.now() - Number(at) > TTL) return undefined;
    return code;
  } catch {
    return undefined;
  }
}

export type RefStats = { code: string | null; invited: number; points: number; bonus?: number };

/** O'z taklif kodim (kirgan bo'lsa — akkaunt, aks holda mehmon ID bo'yicha) */
export async function fetchMyRef(): Promise<RefStats | null> {
  const authStore = useAuthStore();
  const guest = authStore.isLoggedIn ? undefined : quizGuestId();
  try {
    return await $fetch<RefStats>("/quiz/ref", {
      baseURL: useRuntimeConfig().public.apiBase,
      headers: authStore.token ? { Authorization: `Bearer ${authStore.token}` } : undefined,
      query: guest ? { guest } : undefined,
    });
  } catch {
    return null;
  }
}
