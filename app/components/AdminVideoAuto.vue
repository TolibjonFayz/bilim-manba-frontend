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
          Yangi maqola audiosi tayyor bo'lgach, server undan ~45 soniyalik video
          yasaydi (muqova, subtitr, ovoz) va Telegram kanal hamda Instagram
          Reels'ga o'zi joylaydi. Har maqola uchun bir marta.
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

      <div class="cq__row vid-run">
        <p class="cq__last">
          <template v-if="st.running">⏳ Video yasalmoqda (serverda 2–6 daqiqa)…</template>
          <template v-else-if="st.lastTick">
            Oxirgi tekshiruv: {{ fmt(st.lastTick.at) }} —
            <b>{{ RESULT[st.lastTick.result] ?? st.lastTick.result }}</b>
            ({{ st.lastTick.reason }}<template v-if="st.lastTick.articleId">,
              maqola #{{ st.lastTick.articleId }}</template>)
          </template>
          <template v-else>
            Har 15 daqiqada tekshiriladi.
            <template v-if="st.pending">🆕 Navbatda yangi maqola bor.</template>
          </template>
        </p>
        <button
          class="btn btn--outline cq__send"
          :disabled="busy || st.running || !st.enabled || !st.pending"
          @click="runNow"
        >
          ▶ Hozir yasash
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
  running: boolean;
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
      ? "Boshlandi — 2–6 daqiqadan keyin natija shu kartada chiqadi"
      : res.data.reason,
    duration: 6000,
  });
  let n = 0;
  const t = setInterval(async () => {
    await load();
    if (++n >= 24 || (st.value && !st.value.running && n > 1)) clearInterval(t);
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
