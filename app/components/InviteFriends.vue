<!--
  Taklif havolasi: do'st shu havola orqali kelib birinchi testini yechsa —
  sizga +20 ball. Test natijasi va reyting sahifasida chiqadi.
-->
<template>
  <div v-if="stats?.code" class="invite">
    <p class="invite__title">🎁 Do'stingizni taklif qiling — <b>+{{ stats.bonus ?? 20 }} ball</b></p>
    <p class="invite__text">
      Do'stingiz havolangiz orqali kelib, birinchi testini yechsa, sizga
      {{ stats.bonus ?? 20 }} ball qo'shiladi.
      <template v-if="stats.invited">
        Siz taklif qilganlar: <b>{{ stats.invited }}</b> (+{{ stats.points }} ball).
      </template>
    </p>
    <div v-if="!hintOnly" class="invite__row">
      <a class="btn btn--primary invite__btn" :href="tgHref" target="_blank" rel="noopener" @click="onShare('telegram')">
        📤 Telegram'da yuborish
      </a>
      <button type="button" class="btn btn--outline invite__btn" @click="copy">
        {{ copied ? "✅ Nusxalandi" : "🔗 Havolani nusxalash" }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ path?: string; text?: string; hintOnly?: boolean }>();
const emit = defineEmits<{ code: [string] }>();

const stats = ref<RefStats | null>(null);
const copied = ref(false);

const link = computed(() => {
  const base = `https://bilimmanba.uz${props.path ?? "/"}`;
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}ref=${stats.value?.code ?? ""}`;
});
const tgHref = computed(() => {
  const text =
    props.text ?? "🧠 Bilim Manba'da qiziq maqolalar va testlar bor — keling, bellashamiz! 👇";
  return `https://t.me/share/url?url=${encodeURIComponent(link.value)}&text=${encodeURIComponent(text)}`;
});

const onShare = (via: string) => track("invite_share", { via, path: props.path ?? "/" });

const copy = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    copied.value = true;
    onShare("copy");
    setTimeout(() => (copied.value = false), 2500);
  } catch {}
};

onMounted(async () => {
  stats.value = await fetchMyRef();
  if (stats.value?.code) emit("code", stats.value.code);
});
defineExpose({ link });
</script>

<style lang="scss" scoped>
.invite {
  margin-top: 1rem;
  padding: 1rem 1.1rem;
  border-radius: $border-radius;
  border: 1px dashed rgba(var(--c-primary-rgb), 0.45);
  background: rgba(var(--c-primary-rgb), 0.06);
  text-align: left;

  &__title {
    font-weight: 700;
    margin-bottom: 0.3rem;
  }
  &__text {
    font-size: 0.9rem;
    color: $text-secondary;
    margin-bottom: 0.75rem;
    line-height: 1.5;
  }
  &__row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  &__btn {
    font-size: 0.9rem;
  }
}
</style>
