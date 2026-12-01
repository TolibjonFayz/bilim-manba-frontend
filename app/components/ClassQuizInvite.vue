<!--
  Maqola testi ostida: o'qituvchi shu testni sinfiga havola bilan beradi.
  O'quvchilar ro'yxatdan o'tmasdan, ismi bilan yechadi; natijalar
  o'qituvchining /sinf sahifasida (kirish talab qilinadi).
-->
<template>
  <section id="sinf" class="cqi" :class="{ 'is-open': open }" data-track-area="sinf-taklif">
    <!-- Yig'ma: oddiy o'quvchiga xalaqit bermasin, o'qituvchi bosib ochadi -->
    <button
      type="button"
      class="cqi__head"
      :aria-expanded="open"
      aria-controls="sinf-body"
      @click="open = !open"
    >
      <span class="cqi__icon" aria-hidden="true">👩‍🏫</span>
      <span class="cqi__title">O'qituvchimisiz? Bu testni sinfingizga bering</span>
      <span class="cqi__chev" aria-hidden="true">{{ open ? "▲" : "▼" }}</span>
    </button>

    <div v-if="open" id="sinf-body" class="cqi__body">
    <p class="cqi__sub">
      O'quvchilar ro'yxatdan o'tmasdan, ismini yozib yechadi. Kim nechta
      to'g'ri topganini va qaysi savol qiyin bo'lganini bitta sahifada
      ko'rasiz. Bepul.
    </p>

    <!-- Havola tayyor -->
    <div v-if="created" class="cqi__done">
      <p class="cqi__label">
        ✅ <b>{{ created.name }}</b> uchun havola tayyor — o'quvchilarga yuboring:
      </p>
      <div class="cqi__link">
        <code>{{ link }}</code>
        <button type="button" class="btn btn--outline cqi__small" @click="copy">
          {{ copied ? "✓ Nusxalandi" : "📋 Nusxalash" }}
        </button>
      </div>
      <div class="cqi__actions">
        <a
          class="btn btn--primary cqi__small"
          :href="telegramShare(link, shareText)"
          target="_blank"
          rel="noopener"
          >📤 Telegram guruhiga yuborish</a
        >
        <NuxtLink class="btn btn--outline cqi__small" :to="`/sinf/${created.code}/natijalar`"
          >📊 Natijalar</NuxtLink
        >
        <button type="button" class="cqi__again" @click="reset">+ Boshqa sinf</button>
      </div>
      <p class="cqi__hint">
        Barcha sinflaringiz: <NuxtLink to="/sinf">Mening sinflarim</NuxtLink>
      </p>
    </div>

    <!-- Kirmagan: avval kirish -->
    <div v-else-if="!authStore.isLoggedIn" class="cqi__actions">
      <NuxtLink
        class="btn btn--primary cqi__small"
        :to="`/login?next=${encodeURIComponent(route.path + '#sinf')}`"
        >Kirib, havola olish</NuxtLink
      >
      <span class="cqi__hint"
        >Hisobingiz yo'qmi?
        <NuxtLink :to="`/register?next=${encodeURIComponent(route.path + '#sinf')}`"
          >Ro'yxatdan o'ting</NuxtLink
        >
        — 30 soniya.</span
      >
    </div>

    <!-- Sinf nomi -->
    <form v-else class="cqi__form" @submit.prevent="create">
      <label class="cqi__field">
        <span>Sinf nomi</span>
        <input
          v-model="name"
          class="input"
          maxlength="80"
          placeholder="Masalan: 7-B sinf"
          :disabled="busy"
        />
      </label>
      <button class="btn btn--primary cqi__small" :disabled="busy || !name.trim()">
        {{ busy ? "⏳ Yaratilmoqda…" : "🔗 Havola olish" }}
      </button>
    </form>
    <p v-if="error" class="cqi__error" role="alert">⚠️ {{ error }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{ slug: string; title: string }>();
const authStore = useAuthStore();
const route = useRoute();
const apiBase = useRuntimeConfig().public.apiBase as string;

// Kirishdan qaytganda (…#sinf) — darhol ochiq
const open = ref(false);
onMounted(() => {
  if (route.hash === "#sinf") {
    open.value = true;
    nextTick(() => document.getElementById("sinf")?.scrollIntoView({ block: "center" }));
  }
});
watch(open, (v) => v && track("class_quiz_open", { slug: props.slug }));

const name = ref("");
const busy = ref(false);
const error = ref("");
const copied = ref(false);
const created = ref<{ code: string; name: string } | null>(null);

const link = computed(() => (created.value ? classLink(created.value.code) : ""));
const shareText = computed(
  () =>
    `📚 "${props.title}" — maqolani o'qing va 3 ta savolli testni yeching. Ismingizni to'liq yozing!`,
);

const create = async () => {
  busy.value = true;
  error.value = "";
  const res = await classApi<{ code: string; name: string }>(apiBase, "POST", "", {
    slug: props.slug,
    name: name.value.trim(),
  });
  busy.value = false;
  if (!res.ok) {
    error.value =
      res.status === 401 ? "Qaytadan kiring — sessiya tugagan" : res.message;
    return;
  }
  created.value = res.data;
  track("class_quiz_create", { slug: props.slug });
};

const copy = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    error.value = "Nusxalab bo'lmadi — havolani qo'lda belgilang";
  }
};

const reset = () => {
  created.value = null;
  name.value = "";
};
</script>

<style lang="scss" scoped>
.cqi {
  scroll-margin-top: 90px;
  border: 1px dashed rgba(var(--c-primary-rgb), 0.45);
  border-radius: $border-radius;
  background: rgba(var(--c-primary-rgb), 0.04);
  padding: 0.85rem 1.25rem;
  margin-bottom: 1.5rem;

  &.is-open {
    padding-bottom: 1.25rem;
  }
  &__head {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    width: 100%;
    background: none;
    border: none;
    padding: 0;
    color: inherit;
    text-align: left;
    cursor: pointer;
    font: inherit;
  }
  &__icon {
    font-size: 1.4rem;
    line-height: 1;
  }
  &__title {
    flex: 1;
    font-size: 0.98rem;
    font-weight: 700;
  }
  &__chev {
    color: $primary;
    font-size: 0.75rem;
  }
  &__body {
    margin-top: 0.9rem;
  }
  &__sub {
    color: $text-secondary;
    font-size: 0.88rem;
    line-height: 1.5;
    margin-bottom: 1rem;
  }
  &__form {
    display: flex;
    gap: 0.75rem;
    align-items: flex-end;
    flex-wrap: wrap;
  }
  &__field {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    font-size: 0.82rem;
    font-weight: 600;
    color: $text-secondary;
    flex: 1 1 220px;

    .input {
      width: 100%;
      padding: 0.6rem 0.85rem;
      border-radius: $border-radius-sm;
      border: 1px solid $border-color;
      background: $bg-primary;
      color: $text-primary;
      font: inherit;
      font-size: 0.95rem;
    }
  }
  &__small {
    padding: 0.6rem 1.1rem;
    font-size: 0.88rem;
  }
  &__actions {
    display: flex;
    gap: 0.6rem;
    flex-wrap: wrap;
    align-items: center;
  }
  &__label {
    font-size: 0.92rem;
    margin-bottom: 0.5rem;
  }
  &__link {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 0.75rem;

    code {
      padding: 0.5rem 0.75rem;
      border-radius: $border-radius-sm;
      background: $bg-primary;
      border: 1px solid $border-color;
      font-size: 0.95rem;
      font-weight: 700;
      color: $primary;
      user-select: all;
      max-width: 100%;
      overflow-wrap: anywhere;
    }
  }
  &__again {
    background: none;
    border: none;
    color: $primary;
    font-weight: 600;
    cursor: pointer;
  }
  &__hint {
    margin-top: 0.6rem;
    font-size: 0.85rem;
    color: $text-secondary;

    a {
      color: $primary;
      font-weight: 600;
    }
  }
  &__error {
    margin-top: 0.6rem;
    color: var(--c-danger-text);
    font-size: 0.88rem;
  }
}
</style>
