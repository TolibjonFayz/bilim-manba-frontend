<!--
  O'qituvchi: bitta sinf havolasi natijalari — har o'quvchi bali, sinf
  o'rtachasi, qaysi savol qiyin bo'lgani (to'g'ri javoblar bilan).
-->
<template>
  <div class="res container">
    <NuxtLink to="/sinf" class="res__back">← Mening sinflarim</NuxtLink>

    <div v-if="loading" class="res__card">⏳ Yuklanmoqda…</div>
    <div v-else-if="error" class="res__card">
      <p>⚠️ {{ error }}</p>
    </div>

    <template v-else-if="data">
      <header class="res__card">
        <span class="res__badge">👩‍🏫 {{ data.name }}</span>
        <h1 class="res__h1">{{ data.article?.title }}</h1>
        <div class="res__link">
          <span>O'quvchilar havolasi:</span>
          <code>{{ link }}</code>
          <button type="button" class="btn btn--outline res__small" @click="copy">
            {{ copied ? "✓ Nusxalandi" : "📋 Nusxalash" }}
          </button>
          <a
            class="btn btn--outline res__small"
            :href="telegramShare(link, `📚 ${data.article?.title} — maqolani o'qing va testni yeching`)"
            target="_blank"
            rel="noopener"
            >📤 Telegram</a
          >
        </div>
        <div class="res__stats">
          <div class="res__stat">
            <b>{{ data.students }}</b><span>o'quvchi yechdi</span>
          </div>
          <div class="res__stat">
            <b>{{ data.avg }}%</b><span>o'rtacha natija</span>
          </div>
          <div v-if="hardest" class="res__stat">
            <b>{{ hardest.index + 1 }}-savol</b><span>eng qiyini ({{ hardest.rightPercent }}% topdi)</span>
          </div>
        </div>
        <button type="button" class="res__refresh" :disabled="loading" @click="load">
          🔄 Yangilash
        </button>
      </header>

      <section class="res__card">
        <div class="res__row">
          <h2 class="res__h2">O'quvchilar</h2>
          <button
            v-if="data.results.length"
            type="button"
            class="btn btn--outline res__small"
            @click="downloadCsv"
          >
            ⬇️ Excel'ga yuklab olish
          </button>
        </div>
        <p v-if="!data.results.length" class="res__muted">
          Hali hech kim yechmagan. Havolani sinf guruhiga yuboring — natijalar
          shu yerda paydo bo'ladi.
        </p>
        <div v-else class="res__table-wrap">
          <table class="res__table">
            <thead>
              <tr>
                <th>#</th>
                <th>O'quvchi</th>
                <th>Natija</th>
                <th v-for="(q, i) in data.questions" :key="i" :title="q.q">{{ i + 1 }}</th>
                <th>Vaqt</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in data.results" :key="i">
                <td>{{ i + 1 }}</td>
                <td class="res__name">{{ r.student }}</td>
                <td>
                  <span class="res__pill" :class="pillClass(r.percent)">{{ r.correct }}/{{ r.total }}</span>
                </td>
                <td v-for="(q, j) in data.questions" :key="j" class="res__mark">
                  {{ r.answers[j] === q.answer ? "✅" : "❌" }}
                </td>
                <td class="res__muted">{{ formatDateTime(r.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="res__card">
        <h2 class="res__h2">Savollar va to'g'ri javoblar</h2>
        <ol class="res__qs">
          <li v-for="(q, i) in data.questions" :key="i">
            <p class="res__q">
              {{ i + 1 }}. {{ q.q }}
              <span class="res__pct" :class="pillClass(q.rightPercent)">{{ q.rightPercent }}% topdi</span>
            </p>
            <ul>
              <li v-for="(opt, j) in q.options" :key="j" :class="{ 'is-right': j === q.answer }">
                {{ LETTERS[j] }}) {{ opt }}<b v-if="j === q.answer"> ✓</b>
              </li>
            </ul>
            <p v-if="q.explain" class="res__muted">💡 {{ q.explain }}</p>
          </li>
        </ol>
      </section>

      <button type="button" class="res__delete" @click="remove">
        🗑 Bu sinf havolasini o'chirish
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ElMessageBox } from "element-plus";

definePageMeta({ middleware: "auth" });
useHead({ title: "Sinf natijalari", meta: [{ name: "robots", content: "noindex" }] });

const LETTERS = ["A", "B", "C", "D"];
const route = useRoute();
const apiBase = useRuntimeConfig().public.apiBase as string;
const code = computed(() => String(route.params.code ?? "").toUpperCase());
const link = computed(() => classLink(code.value));

interface Data {
  code: string;
  name: string;
  article: { title: string; slug: string } | null;
  students: number;
  avg: number;
  questions: { q: string; options: string[]; answer: number; explain: string; rightPercent: number }[];
  results: { student: string; correct: number; total: number; percent: number; answers: number[]; createdAt: string }[];
}

const data = ref<Data | null>(null);
const loading = ref(true);
const error = ref("");
const copied = ref(false);

const hardest = computed(() => {
  const d = data.value;
  if (!d?.results.length || !d.questions.length) return null;
  let best = { index: 0, rightPercent: 101 };
  d.questions.forEach((q, i) => {
    if (q.rightPercent < best.rightPercent) best = { index: i, rightPercent: q.rightPercent };
  });
  return best;
});

const pillClass = (p: number) => (p >= 80 ? "is-good" : p >= 50 ? "is-mid" : "is-low");

const load = async () => {
  loading.value = true;
  const res = await classApi<Data>(apiBase, "GET", `/${encodeURIComponent(code.value)}/results`);
  loading.value = false;
  if (!res.ok) {
    error.value =
      res.status === 403
        ? "Bu sinf natijalari boshqa o'qituvchiga tegishli."
        : res.status === 404
          ? "Sinf havolasi topilmadi (o'chirilgan bo'lishi mumkin)."
          : res.message;
    return;
  }
  data.value = res.data;
};

/**
 * Natijalar CSV (Excel ochadi): o'quvchi, ball, foiz, har savol, vaqt.
 * Excel o'zbekcha harflarni to'g'ri o'qishi uchun BOM; ajratkich ";"
 * (Excel'ning mahalliy sozlamasida vergul o'nlik belgisi bo'lishi mumkin).
 * "=,+,-,@" bilan boshlangan ism formula bo'lib ishlamasligi uchun "'" qo'shiladi.
 */
const downloadCsv = () => {
  const d = data.value;
  if (!d) return;
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["#", "O'quvchi", "To'g'ri", "Jami", "Foiz", ...d.questions.map((_, i) => `${i + 1}-savol`), "Vaqt"];
  const rows = d.results.map((r, i) => [
    i + 1,
    r.student,
    r.correct,
    r.total,
    `${r.percent}%`,
    // 1 — to'g'ri, 0 — xato (Excel'da yig'ish/o'rtacha hisoblash oson)
    ...d.questions.map((q, j) => (r.answers[j] === q.answer ? 1 : 0)),
    formatDateTime(r.createdAt),
  ]);
  const csv = [head, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${d.name.replace(/[^\p{L}\p{N}-]+/gu, "_")}-natijalar.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

const copy = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {}
};

const remove = async () => {
  try {
    await ElMessageBox.confirm(
      "Havola va barcha o'quvchi natijalari butunlay o'chadi. Davom etamizmi?",
      "O'chirish",
      { confirmButtonText: "Ha, o'chirish", cancelButtonText: "Bekor", type: "warning" },
    );
  } catch {
    return;
  }
  const res = await classApi(apiBase, "DELETE", `/${encodeURIComponent(code.value)}`);
  if (res.ok) await navigateTo("/sinf");
  else error.value = res.message;
};

onMounted(load);
</script>

<style lang="scss" scoped>
.res {
  max-width: 900px;
  padding-top: 1.5rem;
  padding-bottom: 3rem;

  &__back {
    display: inline-block;
    color: $primary;
    font-weight: 600;
    margin-bottom: 1rem;
  }
  &__card {
    background: $bg-primary;
    border: 1px solid $border-color;
    border-radius: $border-radius;
    padding: 1.5rem;
    margin-bottom: 1.25rem;
    position: relative;
  }
  &__badge {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    border-radius: $border-radius-pill;
    background: rgba(var(--c-primary-rgb), 0.1);
    color: $primary;
    font-size: 0.82rem;
    font-weight: 700;
    margin-bottom: 0.6rem;
  }
  &__h1 {
    font-size: 1.4rem;
    font-weight: 800;
    line-height: 1.3;
    margin-bottom: 1rem;
  }
  &__h2 {
    font-size: 1.1rem;
    font-weight: 800;
    margin-bottom: 1rem;
  }
  &__row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin-bottom: 1rem;

    .res__h2 {
      margin-bottom: 0;
    }
  }
  &__link {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    font-size: 0.88rem;
    color: $text-secondary;
    margin-bottom: 1.25rem;

    code {
      padding: 0.4rem 0.7rem;
      border-radius: $border-radius-sm;
      background: $bg-secondary;
      border: 1px solid $border-color;
      color: $primary;
      font-weight: 700;
      user-select: all;
      max-width: 100%;
      overflow-wrap: anywhere;
    }
  }
  &__small {
    padding: 0.45rem 0.9rem;
    font-size: 0.85rem;
  }
  &__stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  &__stat {
    flex: 1 1 150px;
    padding: 0.9rem 1rem;
    border-radius: $border-radius-sm;
    background: $bg-secondary;

    b {
      display: block;
      font-size: 1.4rem;
      color: $primary;
    }
    span {
      font-size: 0.82rem;
      color: $text-secondary;
    }
  }
  &__refresh {
    position: absolute;
    top: 1.25rem;
    right: 1.25rem;
    background: none;
    border: 1px solid $border-color;
    border-radius: $border-radius-pill;
    padding: 0.3rem 0.8rem;
    color: $text-secondary;
    cursor: pointer;
    font-size: 0.82rem;
  }
  &__table-wrap {
    overflow-x: auto;
  }
  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;

    th,
    td {
      padding: 0.6rem 0.5rem;
      border-bottom: 1px solid $border-color;
      text-align: left;
      white-space: nowrap;
    }
    th {
      font-size: 0.78rem;
      color: $text-secondary;
      text-transform: uppercase;
    }
  }
  &__name {
    font-weight: 600;
  }
  &__mark {
    text-align: center !important;
  }
  &__pill,
  &__pct {
    display: inline-block;
    padding: 0.15rem 0.55rem;
    border-radius: $border-radius-pill;
    font-weight: 700;
    font-size: 0.82rem;

    &.is-good {
      background: rgba(67, 217, 139, 0.15);
      color: var(--c-success-text);
    }
    &.is-mid {
      background: rgba(255, 179, 71, 0.18);
      color: var(--c-warning-text, #b45309);
    }
    &.is-low {
      background: rgba($danger, 0.12);
      color: var(--c-danger-text);
    }
  }
  &__pct {
    margin-left: 0.4rem;
  }
  &__qs {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;

    ul {
      list-style: none;
      margin: 0.4rem 0;
      display: grid;
      gap: 0.25rem;
      font-size: 0.9rem;

      .is-right {
        color: var(--c-success-text);
        font-weight: 700;
      }
    }
  }
  &__q {
    font-weight: 700;
    line-height: 1.5;
  }
  &__muted {
    color: $text-secondary;
    font-size: 0.88rem;
  }
  &__delete {
    background: none;
    border: none;
    color: var(--c-danger-text);
    cursor: pointer;
    font-size: 0.88rem;
  }
}
</style>
