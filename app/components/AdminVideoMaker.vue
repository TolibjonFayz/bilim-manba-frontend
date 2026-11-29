<!--
  Maqoladan qisqa vertikal video (TikTok / Instagram Reels / YouTube Shorts):
  muqova + audio boshi + subtitrlar + "bilimmanba.uz" yakuniy kadr. Brauzerda
  real vaqtda yoziladi (30 s video ≈ 35 s kutish), keyin yuklab olinadi.
-->
<template>
  <section class="cq">
    <div class="cq__head">
      <div>
        <h2 class="cq__title">🎬 Qisqa video (TikTok · Reels · Shorts)</h2>
        <p class="cq__sub">
          Muqova, audio boshi va subtitrlar bilan vertikal video. Yuklab olib
          TikTok va Instagram'ga joylang. Yasalayotganda bu sahifani yopmang.
        </p>
      </div>
    </div>

    <p v-if="error" class="cq__warn">{{ error }}</p>

    <template v-else-if="src">
      <div class="cq__row vm-controls">
        <label class="cq__field">
          Uzunligi
          <select v-model.number="target" :disabled="busy">
            <option :value="30">~30 soniya</option>
            <option :value="45">~45 soniya</option>
            <option :value="60">~60 soniya</option>
          </select>
        </label>
        <button class="btn btn--primary cq__send" :disabled="busy" @click="make">
          {{ busy ? `⏳ Yozilmoqda… ${Math.round(progress * 100)}%` : "🎬 Video yasash" }}
        </button>
      </div>

      <div class="vm-body">
        <div class="vm-stage">
          <canvas ref="canvasEl" :width="VIDEO_W" :height="VIDEO_H" class="vm-canvas" />
        </div>
        <div v-if="videoUrl" class="vm-result">
          <video :src="videoUrl" controls playsinline class="vm-video" />
          <a :href="videoUrl" :download="fileName" class="btn btn--primary">
            ⬇️ Yuklab olish ({{ sizeMb }} MB, {{ ext.toUpperCase() }})
          </a>
          <p v-if="ext === 'webm'" class="cq__warn">
            Brauzeringiz MP4 yoza olmadi (WEBM chiqdi). TikTok qabul qiladi,
            Instagram uchun Chrome'ning yangi versiyasidan foydalaning.
          </p>
          <label class="cq__field vm-caption">
            Post matni (nusxalab joylang)
            <textarea :value="caption" rows="5" readonly />
          </label>
          <button class="btn btn--outline" @click="copyCaption">📋 Matnni nusxalash</button>
        </div>
      </div>
    </template>

    <p v-else class="cq__last">⏳ Yuklanmoqda…</p>
  </section>
</template>

<script setup lang="ts">
import { ElMessage } from "element-plus";
import {
  VIDEO_W,
  VIDEO_H,
  buildSegments,
  clipEnd,
  drawFrame,
  loadImage,
  recordVideo,
} from "~/utils/shortVideo";

const props = defineProps<{ articleId: number }>();
const adminStore = useAdminStore();

const src = ref<any>(null);
const error = ref("");
const busy = ref(false);
const progress = ref(0);
const target = ref(45);
const canvasEl = ref<HTMLCanvasElement | null>(null);
const videoUrl = ref("");
const ext = ref("mp4");
const size = ref(0);
let img: HTMLImageElement | null = null;
let audio: ArrayBuffer | null = null;

const segments = computed(() =>
  src.value ? buildSegments(src.value.text, src.value.seconds) : [],
);
const clip = computed(() =>
  src.value ? clipEnd(segments.value, target.value, src.value.seconds) : 0,
);
const sizeMb = computed(() => (size.value / 1024 / 1024).toFixed(1));
const fileName = computed(() => `${src.value?.slug ?? "video"}.${ext.value}`);
const caption = computed(() => {
  if (!src.value) return "";
  const tag = (s: string) => "#" + s.replace(/['ʻʼ‘’`]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
  const tags = ["bilimmanba", "qiziqarli", "bilim", "uzbekistan"];
  if (src.value.category) tags.unshift(tag(src.value.category).slice(1).toLowerCase());
  return (
    `${src.value.title}\n\n` +
    `To'liq maqola, audio va test — bilimmanba.uz (havola profilda)\n` +
    `Telegram: @bilim_manba\n\n` +
    tags.map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" ")
  );
});

const preview = () => {
  const ctx = canvasEl.value?.getContext("2d");
  if (!ctx || !src.value) return;
  drawFrame(ctx, {
    img,
    title: src.value.title,
    category: src.value.category,
    segments: segments.value,
    clip: clip.value,
    t: 0.3,
  });
};

onMounted(async () => {
  const res = await adminStore.adminApi("GET", `/video/${props.articleId}`);
  if (!res.success) {
    error.value = res.message;
    return;
  }
  src.value = res.data;
  img = await loadImage(
    res.data.coverImage
      ? cldImg(res.data.coverImage, 1400)
      : null,
  );
  // Shrift yuklangach chizilsin
  await document.fonts?.ready;
  await nextTick();
  preview();
});

watch(target, preview);

const make = async () => {
  if (!canvasEl.value || !src.value) return;
  busy.value = true;
  progress.value = 0;
  try {
    if (!audio) {
      audio = await $fetch<ArrayBuffer>(`/admin/video/${props.articleId}/audio`, {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
        responseType: "arrayBuffer",
      });
    }
    const { blob, mime } = await recordVideo({
      canvas: canvasEl.value,
      audio,
      frame: {
        img,
        title: src.value.title,
        category: src.value.category,
        segments: segments.value,
        clip: clip.value,
      },
      onProgress: (p) => (progress.value = p),
    });
    if (videoUrl.value) URL.revokeObjectURL(videoUrl.value);
    videoUrl.value = URL.createObjectURL(blob);
    ext.value = mime.includes("mp4") ? "mp4" : "webm";
    size.value = blob.size;
    ElMessage({ type: "success", message: "🎬 Video tayyor — yuklab oling" });
  } catch (err: any) {
    ElMessage({
      type: "error",
      message: err?.data?.message ?? err?.message ?? "Video yasalmadi",
      duration: 8000,
    });
  } finally {
    busy.value = false;
    preview();
  }
};

const copyCaption = async () => {
  await navigator.clipboard.writeText(caption.value);
  ElMessage({ type: "success", message: "Nusxalandi" });
};

onBeforeUnmount(() => {
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value);
});
</script>

<style lang="scss" scoped>
@use "~/assets/scss/admin-card" as *;

.vm-controls {
  align-items: flex-end;
}
.vm-body {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 14px;
}
.vm-canvas,
.vm-video {
  width: 270px;
  height: 480px;
  border-radius: 14px;
  background: #0b1020;
  display: block;
}
.vm-result {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 420px;
}
.vm-caption textarea {
  width: 100%;
  font: inherit;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--c-border, #ddd);
  background: var(--c-surface, #fff);
  color: inherit;
}
</style>
