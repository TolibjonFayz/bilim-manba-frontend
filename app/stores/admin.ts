import { defineStore } from "pinia";

export const useAdminStore = defineStore("admin", () => {
  const stats = ref<any>(null);
  const articles = ref<any[]>([]);
  const categories = ref<any[]>([]);
  const users = ref<any[]>([]);

  const getToken = () => {
    try {
      return localStorage.getItem("access_token");
    } catch {
      return null;
    }
  };

  const getAuthHeaders = () => {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Stats
  async function getStats() {
    try {
      const res = await $fetch<any>("/admin/stats", {
        method: "GET",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      stats.value = res;
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Articles
  async function getArticles() {
    try {
      const res = await $fetch<any>("/admin/articles", {
        method: "GET",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      articles.value = res;
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function createArticle(payload: any) {
    try {
      const res = await $fetch<any>("/admin/articles", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: payload,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function updateArticle(id: number, payload: any) {
    try {
      const res = await $fetch<any>(`/admin/articles/${id}`, {
        method: "PUT",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: payload,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function deleteArticle(id: number) {
    try {
      await $fetch(`/admin/articles/${id}`, {
        method: "DELETE",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      articles.value = articles.value.filter((a) => a.id !== id);
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Categories
  async function getCategories() {
    try {
      const res = await $fetch<any>("/admin/categories", {
        method: "GET",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      categories.value = res;
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function createCategory(payload: any) {
    try {
      const res = await $fetch<any>("/admin/categories", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: payload,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function updateCategory(id: number, payload: any) {
    try {
      const res = await $fetch<any>(`/admin/categories/${id}`, {
        method: "PUT",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: payload,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function deleteCategory(id: number) {
    try {
      await $fetch(`/admin/categories/${id}`, {
        method: "DELETE",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      categories.value = categories.value.filter((c) => c.id !== id);
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Users
  async function getUsers() {
    try {
      const res = await $fetch<any>("/admin/users", {
        method: "GET",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      users.value = res;
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function uploadImage(file: File) {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await $fetch<any>("/admin/upload/image", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: {
          // Content-Type qo'shmaymiz — FormData o'zi qo'shadi
          ...(() => {
            const token = (() => {
              try {
                return localStorage.getItem("access_token");
              } catch {
                return null;
              }
            })();
            return token ? { Authorization: `Bearer ${token}` } : {};
          })(),
        },
        body: formData,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function uploadContent(text: string, filename: string) {
    try {
      const token = (() => {
        try {
          return localStorage.getItem("access_token");
        } catch {
          return null;
        }
      })();
      const res = await $fetch<any>("/admin/upload/content", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: { text, filename },
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Maqolani Telegram kanalga (qayta) yuborish
  async function postToTelegram(id: number) {
    try {
      const res = await $fetch<any>(`/admin/articles/${id}/telegram`, {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Maqolani Instagram'ga (qayta) yuborish: post + story
  async function postToInstagram(id: number) {
    try {
      const res = await $fetch<any>(`/admin/articles/${id}/instagram`, {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Instagram kartochkasi (JPEG) — oldindan ko'rish uchun blob URL
  async function getSocialPreview(id: number, format: "feed" | "story") {
    try {
      const blob = await $fetch<Blob>(`/admin/articles/${id}/social-preview`, {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        query: { format },
        responseType: "blob",
      });
      return { success: true, data: URL.createObjectURL(blob) };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Avtomatik nashr holati: Telegram sozlanganmi, keyingi rejali maqola vaqti
  async function getPublishingStatus() {
    try {
      const res = await $fetch<any>("/admin/publishing/status", {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // AI qoralama: mavzu yoki Wikipedia havolasi (bo'sh — AI bo'lim uchun o'zi mavzu tanlaydi)
  // categoryId "search" — mavzusiz, Google qidiruvidagi talabdan;
  // "school" — maktab o'quvchilari uchun (mavzusiz bo'lsa maktab navbatidan)
  async function generateDraft(topic: string, categoryId?: number | string) {
    const special =
      categoryId === "search" || categoryId === "school" ? categoryId : null;
    try {
      const res = await $fetch<any>("/admin/drafts/generate", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: {
          topic,
          categoryId: special ? undefined : categoryId || undefined,
          source: special ?? undefined,
        },
      });
      return { success: true, data: res };
    } catch (error: any) {
      return {
        success: false,
        message: error?.data?.message || "AI qoralama yozilmadi",
      };
    }
  }

  // Statistika hisoboti: day | week | month | year
  async function getStatsReport(period: string) {
    try {
      const res = await $fetch<any>("/admin/stats/report", {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        query: { period },
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Google Search Console
  async function getSearchConsole(days: number) {
    try {
      const res = await $fetch<any>("/admin/search-console", {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        query: { days },
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function getSearchConsoleIndexing(refresh = false) {
    try {
      const res = await $fetch<any>("/admin/search-console/indexing", {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        query: refresh ? { refresh: 1 } : {},
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Muqovani AI bilan qayta tanlash (xavfsizlik tekshiruvi bilan)
  async function regenerateCover(id: number) {
    try {
      const res = await $fetch<any>(`/admin/articles/${id}/cover/regenerate`, {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Fonda yozilayotgan AI qoralama holati
  async function getDraftJob() {
    try {
      const res = await $fetch<any>("/admin/drafts/job", {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res?.job ?? null };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function getDraftSettings() {
    try {
      const res = await $fetch<any>("/admin/drafts/settings", {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function updateDraftSettings(body: {
    daily?: boolean;
    topics?: string[];
    autoSeries?: boolean;
    autoPublish?: boolean;
  }) {
    try {
      const res = await $fetch<any>("/admin/drafts/settings", {
        method: "PUT",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Maqola matnidan AI bilan qisqa tavsif (faqat admin)
  async function generateExcerpt(title: string, text: string) {
    try {
      const res = await $fetch<any>("/ai/excerpt", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: { title, text },
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Adminga shaxsiy Telegram xabarlari: action — "" (holat) | link | check | test | unlink
  async function telegramAlerts(action: "" | "link" | "check" | "test" | "unlink" = "") {
    try {
      const res = await $fetch<any>(
        `/admin/alerts/telegram${action && action !== "unlink" ? `/${action}` : ""}`,
        {
          method: action === "" ? "GET" : action === "unlink" ? "DELETE" : "POST",
          baseURL: useRuntimeConfig().public.apiBase,
          headers: getAuthHeaders(),
        },
      );
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Seriyalar (admin): path — "" | "/:id" | "/:id/plan" | "/:id/enqueue"
  async function seriesApi(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path = "",
    body?: Record<string, unknown>,
  ) {
    try {
      const res = await $fetch<any>(`/admin/series${path}`, {
        method,
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // AI fakt-tekshiruvi: GET — natija, POST — qayta tekshirish (fonda)
  async function factCheckApi(id: number, method: "GET" | "POST") {
    try {
      const res = await $fetch<any>(`/admin/articles/${id}/fact-check`, {
        method,
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Telegram kanalda "Kun savoli": GET holat, PUT sozlash, POST /send hozir yuborish
  async function channelQuizApi(
    method: "GET" | "PUT" | "POST",
    path = "",
    body?: Record<string, unknown>,
  ) {
    try {
      const res = await $fetch<any>(`/admin/channel-quiz${path}`, {
        method,
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  /** Umumiy admin so'rovi: adminApi("GET", "/mail"), adminApi("PUT", "/audio", {...}) */
  async function adminApi(
    method: "GET" | "PUT" | "POST" | "DELETE",
    path: string,
    body?: Record<string, unknown>,
  ) {
    try {
      const res = await $fetch<any>(`/admin${path}`, {
        method,
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body,
      });
      return { success: true, data: res };
    } catch (error: any) {
      const m = error?.data?.message;
      return { success: false, message: (Array.isArray(m) ? m[0] : m) || "Xato" };
    }
  }

  /** Maqolaga biriktiriladigan fayl (kitob, hujjat) → { name, url, size, ext } */
  async function uploadFile(file: File) {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await $fetch<any>("/admin/upload/file", {
        method: "POST",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body: formData,
      });
      return { success: true, data: res };
    } catch (error: any) {
      const m = error?.data?.message;
      return {
        success: false,
        message:
          error?.status === 413
            ? "Fayl juda katta (ko'pi bilan 40 MB)"
            : (Array.isArray(m) ? m[0] : m) || "Fayl yuklanmadi",
      };
    }
  }

  // Saytning o'z statistikasi: GET ?period= | /live | /session/:id
  async function analyticsApi(path = "", query?: Record<string, string>) {
    try {
      const res = await $fetch<any>(`/admin/analytics${path}`, {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        query,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Kino navbati: GET — holat, PUT — navbat/yoqish, POST /run — hozir yozish
  async function kinoApi(
    method: "GET" | "PUT" | "POST",
    path = "",
    body?: Record<string, unknown>,
  ) {
    try {
      const res = await $fetch<any>(`/admin/kino${path}`, {
        method,
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  // Maktab bo'limi: GET — ro'yxat, PUT /:articleId — fan, sinf, yashirish
  async function schoolApi(
    method: "GET" | "PUT" | "POST",
    path = "",
    body?: Record<string, unknown>,
  ) {
    try {
      const res = await $fetch<any>(`/admin/school${path}`, {
        method,
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
        body,
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  async function getArticle(id: number) {
    try {
      const res = await $fetch<any>(`/admin/articles/${id}`, {
        method: "GET",
        baseURL: useRuntimeConfig().public.apiBase,
        headers: getAuthHeaders(),
      });
      return { success: true, data: res };
    } catch (error: any) {
      return { success: false, message: error?.data?.message || "Xato" };
    }
  }

  return {
    stats,
    articles,
    categories,
    users,
    getStats,
    getArticles,
    createArticle,
    updateArticle,
    deleteArticle,
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getUsers,
    uploadImage,
    uploadFile,
    adminApi,
    uploadContent,
    getArticle,
    generateExcerpt,
    postToTelegram,
    postToInstagram,
    generateDraft,
    getDraftJob,
    regenerateCover,
    getStatsReport,
    getSearchConsole,
    getSearchConsoleIndexing,
    getDraftSettings,
    updateDraftSettings,
    telegramAlerts,
    seriesApi,
    schoolApi,
    channelQuizApi,
    analyticsApi,
    kinoApi,
    factCheckApi,
    getSocialPreview,
    getPublishingStatus,
  };
});
