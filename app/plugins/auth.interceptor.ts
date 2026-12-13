/**
 * Server 401 qaytarsa (token muddati o'tgan yoki bekor qilingan) — chiqarib,
 * kirish sahifasiga. Avval bu "app:created" hook'ida edi — u plaginlardan
 * OLDIN ishlaydi, shuning uchun hech qachon ulanmagan (2026-12-13: admin
 * panel eskirgan token bilan bo'sh ochilardi).
 */
export default defineNuxtPlugin(() => {
  // Faqat brauzerda (serverda globalThis hamma so'rovlar uchun umumiy) va bir marta
  if (import.meta.server || (globalThis as any).__bm401) return;
  (globalThis as any).__bm401 = true;
  const authStore = useAuthStore();
  const userStore = useUserStore();
  const route = useRoute();
  const apiBase = String(useRuntimeConfig().public.apiBase ?? "");

  globalThis.$fetch = $fetch.create({
    onResponseError({ request, response }) {
      if (response.status !== 401 || !authStore.token) return;
      // Faqat o'z API'miz (tashqi so'rovlar emas)
      const url = typeof request === "string" ? request : String((request as any)?.url ?? "");
      if (apiBase && url.startsWith("http") && !url.startsWith(apiBase)) return;
      authStore.logout();
      userStore.oneUserInfo = null;
      const next = route.fullPath.startsWith("/admin") || route.fullPath.startsWith("/profile")
        ? `?next=${encodeURIComponent(route.fullPath)}`
        : "";
      navigateTo(`/login${next}`);
    },
  }) as typeof $fetch;
});
