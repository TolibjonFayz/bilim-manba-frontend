<!--
  O'qituvchi: "Mening sinflarim" — yaratilgan sinf havolalari, har birida
  nechta o'quvchi yechgani va o'rtacha natija.
-->
<template>
  <div class="my container">
    <header class="my__head">
      <h1 class="my__h1">👩‍🏫 Mening sinflarim</h1>
      <p class="my__muted">
        Istalgan maqolaning testini sinfingizga havola bilan bering: maqola
        oxiridagi <b>"O'qituvchimisiz?"</b> blokida sinf nomini yozing. O'quvchilar
        ro'yxatdan o'tmasdan yechadi, natijalar shu yerda.
      </p>
      <div class="my__actions">
        <NuxtLink to="/maktab" class="btn btn--primary my__small">📚 Maktab maqolalari</NuxtLink>
        <NuxtLink to="/articles" class="btn btn--outline my__small">Barcha maqolalar</NuxtLink>
      </div>
    </header>

    <!-- Kirmagan o'qituvchi: avval tushuntirish, keyin kirish -->
    <div v-if="!authStore.isLoggedIn" class="my__card my__empty">
      <ol class="my__how">
        <li>📖 Maqolani tanlang (masalan, <NuxtLink to="/maktab">Maktab</NuxtLink> bo'limidan)</li>
        <li>✍️ Maqola oxirida sinf nomini yozing — havola tayyor</li>
        <li>📤 Havolani sinf guruhiga yuboring</li>
        <li>📊 Kim nechta to'g'ri topganini shu sahifada ko'ring</li>
      </ol>
      <p>Sinflaringiz saqlanishi uchun kiring (Google bilan — bir bosishda):</p>
      <div class="my__actions my__center">
        <NuxtLink to="/login?next=/sinf" class="btn btn--primary my__small">Kirish</NuxtLink>
        <NuxtLink to="/register?next=/sinf" class="btn btn--outline my__small">Ro'yxatdan o'tish</NuxtLink>
      </div>
    </div>
    <div v-else-if="loading" class="my__card">⏳ Yuklanmoqda…</div>
    <div v-else-if="error" class="my__card">⚠️ {{ error }}</div>
    <div v-else-if="!list.length" class="my__card my__empty">
      <p class="my__big">📝</p>
      <p>Hali sinf havolasi yo'q. Maqolani oching va oxiridagi testning tagida
        "Havola olish" tugmasini bosing.</p>
    </div>

    <ul v-else class="my__list">
      <li v-for="c in list" :key="c.code" class="my__card my__item">
        <NuxtLink :to="`/sinf/${c.code}/natijalar`" class="my__main">
          <span class="my__name">{{ c.name }}</span>
          <span class="my__title">{{ c.article.title }}</span>
          <span class="my__muted">{{ formatDate(c.createdAt) }} · kod: {{ c.code }}</span>
        </NuxtLink>
        <div class="my__nums">
          <span><b>{{ c.students }}</b> o'quvchi</span>
          <span v-if="c.students"><b>{{ c.avg }}%</b> o'rtacha</span>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
useHead({ title: "Sinf bilan test — o'qituvchilar uchun", meta: [{ name: "robots", content: "noindex" }] });
const authStore = useAuthStore();

interface Row {
  code: string;
  name: string;
  createdAt: string;
  article: { title: string; slug: string };
  students: number;
  avg: number;
}

const apiBase = useRuntimeConfig().public.apiBase as string;
const list = ref<Row[]>([]);
const loading = ref(true);
const error = ref("");

onMounted(async () => {
  authStore.initAuth();
  if (!authStore.isLoggedIn) {
    loading.value = false;
    return;
  }
  const res = await classApi<Row[]>(apiBase, "GET", "/mine");
  loading.value = false;
  if (res.ok) list.value = res.data;
  else error.value = res.message;
});
</script>

<style lang="scss" scoped>
.my {
  max-width: 820px;
  padding-top: 2rem;
  padding-bottom: 3rem;

  &__head {
    margin-bottom: 1.5rem;
  }
  &__h1 {
    font-size: 1.6rem;
    font-weight: 800;
    margin-bottom: 0.5rem;
  }
  &__muted {
    color: $text-secondary;
    font-size: 0.9rem;
    line-height: 1.55;
  }
  &__actions {
    display: flex;
    gap: 0.6rem;
    flex-wrap: wrap;
    margin-top: 1rem;
  }
  &__small {
    padding: 0.55rem 1.1rem;
    font-size: 0.88rem;
  }
  &__card {
    background: $bg-primary;
    border: 1px solid $border-color;
    border-radius: $border-radius;
    padding: 1.25rem 1.5rem;
    margin-bottom: 0.9rem;
  }
  &__empty {
    text-align: center;
    color: $text-secondary;
  }
  &__big {
    font-size: 2.2rem;
  }
  &__how {
    text-align: left;
    max-width: 30rem;
    margin: 0 auto 1rem;
    padding-left: 1.2rem;
    line-height: 1.9;
    color: $text-primary;

    a {
      color: $primary;
      font-weight: 600;
    }
  }
  &__center {
    justify-content: center;
  }
  &__list {
    list-style: none;
  }
  &__item {
    display: flex;
    gap: 1rem;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    transition: border-color 0.15s;

    &:hover {
      border-color: $primary;
    }
  }
  &__main {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    flex: 1 1 300px;
    color: inherit;
  }
  &__name {
    font-weight: 800;
    color: $primary;
  }
  &__title {
    font-weight: 600;
  }
  &__nums {
    display: flex;
    gap: 1rem;
    font-size: 0.9rem;
    color: $text-secondary;

    b {
      color: $text-primary;
    }
  }
}
</style>
