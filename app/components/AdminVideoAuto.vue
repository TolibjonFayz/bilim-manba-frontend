<!--
  Admin bosh sahifa: avtomatik qisqa video. Yangi maqolaning audiosi tayyor
  bo'lgach server 45 soniyalik vertikal video yasaydi va Telegram kanal
  hamda Instagram Reels'ga o'zi joylaydi.
-->
<template>
  <section class="cq">
    <div class="cq__head">
      <div>
        <h2 class="cq__title">🎬 Avtomatik video (Reels)</h2>
        <p class="cq__sub">
          Yangi maqola audiosi tayyor bo'lgach, server GitHub'ni chaqiradi va u
          ~45 soniyalik video yasaydi (muqova, subtitr, ovoz), server esa uni
          Telegram kanal va Instagram Reels'ga joylaydi. Har maqola uchun bir marta.
        </p>
      </div>
      <label v-if="st" class="switch" :class="{ 'is-on': st.enabled }">
        <input
          type="checkbox"
          :checked="st.enabled"
          :disabled="busy"
          @change="update({ enabled: !st.enabled })"
        />
        <span class="switch__track"><span class="switch__dot" /></span>
        <span>{{ st.enabled ? "Yoqilgan" : "O'chirilgan" }}</span>
      </label>
    </div>

    <p v-if="!st" class="cq__last">⏳ Yuklanmoqda…</p>
    <template v-else>
      <div class="cq__row">
        <label
          class="switch"
          :class="{ 'is-on': st.telegram && st.telegramConfigured }"
        >
          <input
            type="checkbox"
            :checked="st.telegram"
            :disabled="busy || !st.telegramConfigured"
            @change="update({ telegram: !st.telegram })"
          />
          <span class="switch__track"><span class="switch__dot" /></span>
          <span>Telegram kanal</span>
        </label>
        <label
          class="switch"
          :class="{ 'is-on': st.instagram && st.instagramConfigured }"
        >
          <input
            type="checkbox"
            :checked="st.instagram"
            :disabled="busy || !st.instagramConfigured"
            @change="update({ instagram: !st.instagram })"
          />
          <span class="switch__track"><span class="switch__dot" /></span>
          <span>Instagram Reels</span>
        </label>
      </div>
      <p v-if="!st.instagramConfigured" class="cq__warn">
        Instagram ulanmagan — video faqat Telegram'ga chiqadi.
      </p>
      <p v-if="!st.workerConfigured" class="cq__warn">
        ⚠️ Render'da VIDEO_WORKER_TOKEN yo'q — video yasovchi (GitHub) ulana olmaydi.
      </p>
      <p v-else-if="workerStale" class="cq__warn">
        ⚠️ GitHub video yasovchisi {{ st.workerSeenAt ? `oxirgi marta ${fmt(st.workerSeenAt)} da` : "hali" }}
        ulanmagan. GitHub → bilim-manba-backend → Settings → Secrets'da
        VIDEO_WORKER_TOKEN borligini tekshiring.
      </p>
      <p v-else class="cq__last">
        ✅ GitHub video yasovchisi ulangan (oxirgi tekshiruv {{ fmt(st.workerSeenAt!) }}).
      </p>

      <p v-if="!st.dispatchConfigured" class="cq__warn">
        ⚠️ Render'da GITHUB_DISPATCH_TOKEN yo'q — video faqat GitHub jadvali bilan
        yasaladi (bir necha soat kechikishi mumkin).
      </p>
      <p v-else-if="st.dispatchError" class="cq__warn">
        ⚠️ GitHub'ni chaqirib bo'lmadi: {{ st.dispatchError }}
      </p>

      <div class="cq__row vid-run">
        <p class="cq__last">
          <template v-if="st.lastTick">
            Oxirgi tekshiruv: {{ fmt(st.lastTick.at) }} —
            <b>{{ RESULT[st.lastTick.result] ?? st.lastTick.result }}</b>
            ({{ st.lastTick.reason }}<template v-if="st.lastTick.articleId">,
              maqola #{{ st.lastTick.articleId }}</template>)
          </template>
          <template v-else>
            <template v-if="st.pending">🆕 Navbatda yangi maqola bor — 15–20 daqiqa ichida video yasaladi.</template>
            <template v-else>Navbat bo'sh.</template>
          </template>
        </p>
        <button
          v-if="hasUnposted"
          class="btn btn--outline cq__send"
          :disabled="busy || !st.enabled"
          @click="runNow"
        >
          🔁 Qayta joylash
        </button>
      </div>

      <ul v-if="st.recent.length" class="vid-list">
        <li v-for="v in st.recent" :key="v.articleId">
          <a v-if="v.url" :href="v.url" target="_blank" rel="noopener">🎬 {{ v.title }}</a>
          <span v-else>🎬 {{ v.title }}</span>
          <small>
            <template v-if="v.seconds">{{ v.seconds }} s · </template>
            <template v-if="v.tgPostedAt">✅ Telegram </template>
            <template v-if="v.igPostedAt">✅ Instagram </template>
            <span v-if="v.error" class="vid-err">⚠️ {{ v.error }} ({{ v.fails }}/3)</span>
          </small>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ElMessage } from "element-plus";

type Status = {
  enabled: boolean;
  telegram: boolean;
  instagram: boolean;
  telegramConfigured: boolean;
  instagramConfigured: boolean;
  workerConfigured: boolean;
  workerSeenAt: string | null;
  dispatchConfigured: boolean;
  dispatchAt: string | null;
  dispatchError: string | null;
  pending: boolean;
  lastTick: { at: string; result: string; reason: string; articleId?: number } | null;
  recent: {
    articleId: number;
    title: string;
    url: string | null;
    seconds: number | null;
    tgPostedAt: string | null;
    igPostedAt: string | null;
    fails: number;
    error: string | null;
  }[];
};

const adminStore = useAdminStore();
const st = ref<Status | null>(null);
const busy = ref(false);
const fmt = (iso: string) => formatDateTime(iso);
// Ishchi har 30 daqiqada ulanadi; 2 soatdan ko'p jim bo'lsa — ogohlantirish
const workerStale = computed(
  () =>
    !st.value?.workerSeenAt ||
    Date.now() - Date.parse(st.value.workerSeenAt) > 2 * 3600 * 1000,
);
const hasUnposted = computed(
  () => st.value?.recent.some((v) => v.url && v.error && v.fails < 3) ?? false,
);
const RESULT: Record<string, string> = {
  done: "✅ joylandi",
  failed: "⚠️ xato",
  skipped: "o'tkazildi",
  idle: "navbat bo'sh",
};

const load = async () => {
  const res = await adminStore.adminApi("GET", "/video-auto");
  if (res.success) st.value = res.data;
};

const update = async (body: Record<string, boolean>) => {
  busy.value = true;
  const res = await adminStore.adminApi("PUT", "/video-auto", body);
  busy.value = false;
  if (res.success) st.value = res.data;
  else ElMessage({ type: "error", message: res.message });
};

const runNow = async () => {
  busy.value = true;
  const res = await adminStore.adminApi("POST", "/video-auto/run", {});
  busy.value = false;
  if (!res.success) return ElMessage({ type: "error", message: res.message });
  ElMessage({
    type: res.data.started ? "success" : "warning",
    message: res.data.started
      ? "Qayta joylanmoqda — 1–2 daqiqadan keyin natija shu kartada"
      : res.data.reason,
    duration: 6000,
  });
  let n = 0;
  const t = setInterval(async () => {
    await load();
    if (++n >= 6) clearInterval(t);
  }, 20000);
};

onMounted(load);
</script>

<style lang="scss" scoped>
@use "~/assets/scss/admin-card" as *;

.vid-run {
  align-items: center;
  justify-content: space-between;
}
.vid-list {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;

  li {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  a {
    color: var(--c-primary);
    text-decoration: none;
    font-weight: 600;
  }
  small {
    opacity: 0.8;
  }
}
.vid-err {
  color: var(--c-danger-text, #dc2626);
}
</style>
