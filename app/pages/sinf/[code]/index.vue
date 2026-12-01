<!--
  O'quvchi sahifasi: o'qituvchi bergan havola (bilimmanba.uz/sinf/ABC123).
  Maqolani o'qiydi, ismini yozadi, 3 ta savolga javob beradi — javoblar
  hammasi birdaniga tekshiriladi va natija o'qituvchiga boradi.
-->
<template>
  <div class="sinf container">
    <div v-if="loading" class="sinf__card sinf__center">⏳ Yuklanmoqda…</div>

    <div v-else-if="loadError" class="sinf__card sinf__center">
      <p class="sinf__big">🔍</p>
      <h1 class="sinf__h1">Havola topilmadi</h1>
      <p class="sinf__muted">
        Havolani to'liq ko'chirganingizni tekshiring yoki o'qituvchingizdan
        qayta so'rang.
      </p>
      <NuxtLink to="/" class="btn btn--outline">Bosh sahifa</NuxtLink>
    </div>

    <template v-else-if="info">
      <header class="sinf__card sinf__head">
        <span class="sinf__badge">👩‍🏫 {{ info.teacher }} · {{ info.name }}</span>
        <h1 class="sinf__h1">{{ info.article.title }}</h1>
        <p v-if="info.article.excerpt" class="sinf__muted">{{ info.article.excerpt }}</p>
        <ol class="sinf__steps">
          <li>
            Avval maqolani diqqat bilan o'qing:
            <a :href="articleHref" target="_blank" rel="noopener">📖 Maqolani ochish</a>&nbsp;<span class="sinf__muted">(yangi oynada)</span>
          </li>
          <li>Keyin shu sahifaga qaytib, ismingizni yozing va {{ info.questions.length }} ta savolga javob bering.</li>
        </ol>
      </header>

      <!-- Natija -->
      <section v-if="result" class="sinf__card">
        <div class="sinf__score">
          <span>{{ result.correct }}/{{ result.total }}</span>
          <p>{{ verdict }}</p>
          <p v-if="result.already" class="sinf__muted">
            Siz bu testni avval topshirgansiz ({{ result.student }}) — o'qituvchiga
            birinchi natija bordi.
          </p>
          <p v-else class="sinf__muted">✅ Natijangiz o'qituvchiga yuborildi.</p>
        </div>
        <ol class="sinf__list">
          <li v-for="(q, i) in info.questions" :key="i" class="sinf__item">
            <p class="sinf__q"><span class="sinf__num">{{ i + 1 }}</span>{{ q.q }}</p>
            <ul class="sinf__opts">
              <li
                v-for="(opt, j) in q.options"
                :key="j"
                class="sinf__opt"
                :class="{
                  'is-right': result.review[i]?.answer === j,
                  'is-wrong': result.answers[i] === j && result.review[i]?.answer !== j,
                }"
              >
                <span class="sinf__letter">{{ LETTERS[j] }}</span>{{ opt }}
              </li>
            </ul>
            <p v-if="result.review[i]?.explain" class="sinf__muted sinf__explain">
              {{ result.review[i]!.explain }}
            </p>
          </li>
        </ol>
        <div class="sinf__after">
          <p v-if="result.points" class="sinf__muted">
            🏆 Siz <b>+{{ result.points }} ball</b> oldingiz —
            <NuxtLink to="/reyting">haftalik reyting</NuxtLink>
          </p>
          <NuxtLink to="/" class="btn btn--outline">Boshqa maqolalar</NuxtLink>
        </div>
      </section>

      <!-- Test -->
      <form v-else class="sinf__card" @submit.prevent="submit">
        <label class="sinf__field">
          <span>Ism va familiyangiz</span>
          <input
            v-model="student"
            class="sinf__input"
            maxlength="60"
            autocomplete="name"
            placeholder="Masalan: Aziz Rahimov"
            required
          />
        </label>

        <ol class="sinf__list">
          <li v-for="(q, i) in info.questions" :key="i" class="sinf__item">
            <p class="sinf__q"><span class="sinf__num">{{ i + 1 }}</span>{{ q.q }}</p>
            <div class="sinf__grid" role="radiogroup" :aria-label="`${i + 1}-savol`">
              <label
                v-for="(opt, j) in q.options"
                :key="j"
                class="sinf__choice"
                :class="{ 'is-picked': answers[i] === j }"
              >
                <input
                  v-model="answers[i]"
                  type="radio"
                  :name="`q${i}`"
                  :value="j"
                  :aria-label="`${LETTERS[j]}: ${opt}`"
                />
                <span class="sinf__letter">{{ LETTERS[j] }}</span>
                <span>{{ opt }}</span>
              </label>
            </div>
          </li>
        </ol>

        <p v-if="error" class="sinf__error" role="alert">⚠️ {{ error }}</p>
        <button class="btn btn--primary sinf__submit" :disabled="busy || !ready">
          {{ busy ? "⏳ Yuborilmoqda…" : ready ? "✅ Javoblarni yuborish" : `Hamma savolga javob bering (${answered}/${info.questions.length})` }}
        </button>
        <p class="sinf__muted sinf__note">
          Javoblarni faqat bir marta yuborish mumkin — shoshilmang.
        </p>
      </form>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "default" });

const LETTERS = ["A", "B", "C", "D"];
const route = useRoute();
const apiBase = useRuntimeConfig().public.apiBase as string;
const code = computed(() => String(route.params.code ?? "").toUpperCase());

interface Info {
  code: string;
  name: string;
  teacher: string;
  article: { title: string; slug: string; excerpt?: string };
  questions: { q: string; options: string[] }[];
}
interface Result {
  already: boolean;
  student: string;
  correct: number;
  total: number;
  answers: number[];
  review: { answer: number; explain: string }[];
  points?: number;
}

const info = ref<Info | null>(null);
const loading = ref(true);
const loadError = ref(false);
const student = ref("");
const answers = ref<(number | null)[]>([]);
const busy = ref(false);
const error = ref("");
const result = ref<Result | null>(null);

useHead({
  title: computed(() =>
    info.value ? `${info.value.name}: ${info.value.article.title} — test` : "Sinf testi",
  ),
  meta: [{ name: "robots", content: "noindex" }],
});

const articleHref = computed(
  () => `/articles/${info.value?.article.slug}?utm_source=sinf&utm_medium=class_quiz`,
);
const answered = computed(() => answers.value.filter((a) => a !== null).length);
const ready = computed(
  () =>
    !!info.value &&
    student.value.trim().length >= 2 &&
    answered.value === info.value.questions.length,
);
const verdict = computed(() => {
  const r = result.value;
  if (!r) return "";
  if (r.correct === r.total) return "A'lo! Hammasi to'g'ri 🎉";
  if (r.correct >= r.total - 1) return "Yaxshi natija 👍";
  if (r.correct > 0) return "Maqolani yana bir bor o'qib chiqing 📖";
  return "Qayta o'qib chiqing — keyingi safar albatta uddalaysiz 💪";
});

// Ism shu qurilmada eslab qolinadi (keyingi sinf testlarida qayta yozmaslik uchun)
const NAME_KEY = "bm_student_name";

onMounted(async () => {
  try {
    student.value = localStorage.getItem(NAME_KEY) ?? "";
  } catch {}
  const res = await classApi<Info>(apiBase, "GET", `/${encodeURIComponent(code.value)}`);
  loading.value = false;
  if (!res.ok) {
    loadError.value = true;
    return;
  }
  info.value = res.data;
  answers.value = res.data.questions.map(() => null);
});

const submit = async () => {
  if (!ready.value || busy.value) return;
  busy.value = true;
  error.value = "";
  const name = student.value.trim();
  const res = await classApi<Result>(apiBase, "POST", `/${encodeURIComponent(code.value)}/submit`, {
    student: name,
    device: quizGuestId(),
    answers: answers.value,
  });
  busy.value = false;
  if (!res.ok) {
    error.value = res.message;
    return;
  }
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {}
  result.value = res.data;
  track("class_quiz_submit", { code: code.value, correct: res.data.correct });
  window.scrollTo({ top: 0, behavior: "smooth" });
};
</script>

<style lang="scss" scoped>
.sinf {
  max-width: 760px;
  padding-top: 2rem;
  padding-bottom: 3rem;

  &__card {
    background: $bg-primary;
    border: 1px solid $border-color;
    border-radius: $border-radius;
    padding: 1.75rem;
    margin-bottom: 1.25rem;

    @media (max-width: $mobile) {
      padding: 1.25rem;
    }
  }
  &__center {
    text-align: center;
  }
  &__big {
    font-size: 2.5rem;
  }
  &__badge {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    border-radius: $border-radius-pill;
    background: rgba(var(--c-primary-rgb), 0.1);
    color: $primary;
    font-size: 0.82rem;
    font-weight: 700;
    margin-bottom: 0.75rem;
  }
  &__h1 {
    font-size: 1.5rem;
    font-weight: 800;
    line-height: 1.3;
    margin-bottom: 0.5rem;
  }
  &__muted {
    color: $text-secondary;
    font-size: 0.9rem;
    line-height: 1.5;
    margin-bottom: 0.5rem;

    a {
      color: $primary;
      font-weight: 600;
    }
  }
  &__steps {
    margin: 1rem 0 0 1.2rem;
    line-height: 1.7;

    a {
      color: $primary;
      font-weight: 700;
    }
  }
  &__field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-weight: 700;
    margin-bottom: 1.5rem;
  }
  &__input {
    padding: 0.75rem 0.9rem;
    border-radius: $border-radius-sm;
    border: 1.5px solid $border-color;
    background: $bg-secondary;
    color: $text-primary;
    font: inherit;
    font-weight: 500;

    &:focus {
      outline: none;
      border-color: $primary;
    }
  }
  &__list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    margin-bottom: 1.5rem;
  }
  &__q {
    display: flex;
    gap: 0.6rem;
    font-weight: 700;
    line-height: 1.5;
    margin-bottom: 0.75rem;
  }
  &__num {
    flex-shrink: 0;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    background: $primary-light;
    color: $primary;
    font-size: 0.8rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;

    @media (max-width: $tablet) {
      grid-template-columns: 1fr;
    }
  }
  &__choice,
  &__opt {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.75rem 0.9rem;
    border: 1.5px solid $border-color;
    border-radius: $border-radius-sm;
    background: $bg-secondary;
    font-size: 0.92rem;
    line-height: 1.4;
  }
  &__choice {
    position: relative;
    cursor: pointer;

    input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
    &:hover,
    &:focus-within {
      border-color: $primary;
    }
    &.is-picked {
      border-color: $primary;
      background: rgba(var(--c-primary-rgb), 0.1);
    }
  }
  &__opts {
    list-style: none;
    display: grid;
    gap: 0.5rem;
  }
  &__opt {
    &.is-right {
      border-color: var(--c-success-strong);
      background: rgba(67, 217, 139, 0.12);
    }
    &.is-wrong {
      border-color: $danger;
      background: rgba($danger, 0.1);
    }
  }
  &__letter {
    flex-shrink: 0;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 6px;
    background: $bg-primary;
    border: 1px solid $border-color;
    color: $text-secondary;
    font-size: 0.78rem;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  &__explain {
    margin-top: 0.5rem;
  }
  &__submit {
    width: 100%;
  }
  &__note {
    text-align: center;
    margin-top: 0.75rem;
  }
  &__error {
    color: var(--c-danger-text);
    margin-bottom: 0.75rem;
  }
  &__score {
    text-align: center;
    margin-bottom: 1.5rem;

    span {
      font-size: 2.4rem;
      font-weight: 800;
      color: $primary;
    }
    p:first-of-type {
      font-weight: 700;
      margin: 0.25rem 0 0.5rem;
    }
  }
  &__after {
    text-align: center;
  }
}
</style>
