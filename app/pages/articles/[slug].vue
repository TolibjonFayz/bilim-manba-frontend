<template>
  <div>
    <ArticleProgressBar />
    <div class="article-page">
      <div class="container">
        <!-- BREADCRUMB -->
        <nav class="breadcrumb">
          <NuxtLink to="/" class="breadcrumb__item">Bosh sahifa</NuxtLink>
          <span class="breadcrumb__sep">›</span>
          <NuxtLink to="/articles" class="breadcrumb__item">Maqolalar</NuxtLink>
          <span class="breadcrumb__sep">›</span>
          <span class="breadcrumb__item breadcrumb__item--active">
            {{ article?.category?.name }}
          </span>
        </nav>

        <div class="article-page__grid">
          <!-- CHAP: Asosiy kontent -->
          <div class="article-main">
            <!-- Ma'lumot kelguncha (sahifadan sahifaga o'tganda) — skelet -->
            <div v-if="!article" class="article-skeleton" aria-busy="true">
              <span class="sk sk--badge" />
              <span class="sk sk--title" />
              <span class="sk sk--title sk--short" />
              <span class="sk sk--line" />
              <span class="sk sk--cover" />
              <span v-for="i in 6" :key="i" class="sk sk--line" />
            </div>
            <template v-else>
            <!-- HEADER -->
            <div class="article-header">
              <div class="article-header__badges">
                <span class="badge badge--category">
                  💻 {{ article?.category?.name }}
                </span>
                <!-- Maktab o'quvchilari uchun: sinf va fan -->
                <NuxtLink
                  v-if="article?.school"
                  :to="schoolPath(article.school.subject, article.school.grade)"
                  class="badge badge--school"
                >
                  🎒 O'quvchilar uchun<template v-if="article.school.grade">
                    · {{ article.school.grade }}-sinf</template
                  >
                  · {{ article.school.subject }}
                </NuxtLink>
              </div>

              <h1 class="article-header__title">{{ article?.title }}</h1>
              <p v-if="article?.excerpt" class="article-header__excerpt">
                {{ article.excerpt }}
              </p>

              <div class="article-header__meta">
                <div class="article-header__author">
                  <div class="article-header__author-date">
                    ⌛
                    {{
                      article?.createdAt
                        ? formatDate(article?.createdAt)
                        : ""
                    }}
                  </div>
                </div>

                <div class="article-header__stats">
                  <span>🕐 {{ readTime }} daqiqa</span>
                  <span>👁 {{ article?.viewCount }}</span>
                </div>

                <div class="article-header__actions">
                  <button
                    class="article-header__action-btn"
                    @click="handleShare"
                  >
                    <span>⤴</span> Ulashish
                  </button>
                  <button
                    class="article-header__action-btn article-header__action-btn--like"
                    :class="{ 'article-header__action-btn--liked': isLiked }"
                    @click="toggleLike"
                  >
                    {{ isLiked ? "❤️" : "🤍" }} {{ likeCount }}
                  </button>
                  <button
                    class="article-header__action-btn"
                    :class="{
                      'article-header__action-btn--bookmarked': isBookmarked,
                    }"
                    @click="toggleBookmark"
                  >
                    <Icon
                      :name="
                        isBookmarked
                          ? 'lucide:bookmark-check'
                          : 'lucide:bookmark'
                      "
                      size="1em"
                      mode="css"
                    />
                    {{ isBookmarked ? "Saqlangan" : "Saqlash" }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Seriya: nechanchi qism va qismlar ro'yxati -->
            <ArticleSeries
              v-if="article?.series"
              data-track-area="seriya"
              :series="article.series"
              mode="top"
            />

            <!-- Audio: maqolani tinglash (bo'lsa) -->
            <ArticleAudio
              v-if="article?.audio?.url"
              :audio="article.audio"
              :title="article.title"
              :slug="article.slug"
              :cover="article.coverImage ? cldImg(article.coverImage, 512) : null"
            />

            <!-- COVER IMAGE -->
            <div class="article-cover">
              <img
                v-if="article?.coverImage"
                :src="cldImg(article?.coverImage, 960)"
                :srcset="cldSrcset(article?.coverImage, [640, 960, 1280])"
                sizes="(max-width: 768px) 100vw, 860px"
                :alt="article?.title"
                class="article-cover__img"
                width="1200"
                height="630"
                fetchpriority="high"
              />
              <div
                v-else
                class="article-cover__placeholder"
                :style="{ background: articleGradient }"
              />
            </div>

            <!-- CONTENT -->
            <div class="article-content-wrap">
              <div class="article-content" data-track-read v-html="articleHtml" />
              <!--
                Faqat Telegram Instant View uchun (saytda yashirin): IV shabloni
                buni maqola oxiriga qo'shadi — o'quvchini saytga chaqiradi.
                Shablon: backend docs/instant-view.txt
              -->
              <p class="iv-site-cta" hidden>
                <a :href="`${articleUrl}?utm_source=telegram&utm_medium=iv`"
                  ><b>🧠 Bilimingizni sinang!</b> Shu maqola bo'yicha test, ball
                  to'plash, reyting va o'xshash maqolalar — Bilim Manba saytida
                  →</a
                >
              </p>
            </div>

            <!-- Ilova fayllar: kitob, qo'llanma, jadval -->
            <ArticleAttachments
              v-if="article?.attachments?.length"
              :files="article.attachments"
            />

            <!-- O'zingizni sinang: AI maqola matnidan tuzgan 3 ta savol -->
            <ArticleQuiz
              v-if="article?.quiz?.length"
              :key="article.slug"
              :questions="article.quiz"
              :slug="article.slug"
            />
            <!-- O'qituvchi: shu testni sinfiga havola bilan berish -->
            <ClientOnly v-if="article?.quiz?.length">
              <ClassQuizInvite
                :key="`sinf-${article.slug}`"
                :slug="article.slug"
                :title="article.title"
              />
            </ClientOnly>

            <!-- Seriyaning keyingi qismi -->
            <ArticleSeries
              v-if="article?.series"
              data-track-area="seriya"
              :series="article.series"
              mode="bottom"
            />

            <!-- Maktab: shu sinf-fanning boshqa mavzulari -->
            <ArticleSchoolMore v-if="article?.school" :school="article.school" />

            <!-- Telegram kanalga taklif -->
            <TelegramSubscribe />

            <!-- ARTICLE FOOTER -->
            <div class="article-footer">
              <!-- Teglar -->
              <div class="article-footer__tags">
                <span v-for="tag in tags" :key="tag" class="tag-chip">
                  #{{ tag }}
                </span>
              </div>

              <!-- Share -->
              <div class="article-footer__share">
                <span class="article-footer__share-label">Ulashish:</span>
                <button
                  class="share-btn"
                  title="Havolani nusxalash"
                  @click="handleShare"
                >
                  🔗
                </button>
              </div>
            </div>

            <CommentsSection v-if="article?.id" :article-id="article.id" />
            </template>

            <!-- RELATED ARTICLES -->
            <div class="related-section" data-track-area="oxshash-maqolalar">
              <div class="related-section__header">
                <h2 class="related-section__title">O'xshash maqolalar</h2>
                <NuxtLink
                  :to="`/categories/${article?.category?.name}`"
                  class="related-section__link"
                >
                  Barchasini ko'rish →
                </NuxtLink>
              </div>
              <div class="related-grid">
                <NuxtLink
                  v-for="rel in relatedArticles"
                  :key="rel.id"
                  :to="`/articles/${rel.slug}`"
                  class="related-card"
                >
                  <div class="related-card__cover">
                    <img
                      :src="cldImg(rel?.coverImage, 480)"
                      :alt="rel?.title"
                      loading="lazy"
                      decoding="async"
                      class="related-card__cover-img"
                    />
                  </div>

                  <div class="related-card__body">
                    <span class="related-card__date">
                      {{
                        rel.createdAt
                          ? formatDate(rel.createdAt)
                          : ""
                      }}
                    </span>
                    <h3 class="related-card__title">{{ rel?.title }}</h3>
                  </div>
                </NuxtLink>
              </div>
            </div>
          </div>

          <!-- O'NG: Sidebar -->
          <aside class="article-sidebar">
            <!-- Manba -->
            <div v-if="source.name" class="sidebar-card">
              <div class="author-card">
                <div class="author-card__source">Manba</div>
                <div class="author-card__avatar">
                  {{ source.name[0] }}
                </div>
                <div class="author-card__info">
                  <h4 class="author-card__name">{{ source.name }}</h4>
                  <p v-if="source.author" class="author-card__bio">
                    {{ source.author }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Mashhur maqolalar -->
            <div class="sidebar-card" data-track-area="mashhur-maqolalar">
              <h3 class="sidebar-card__title">🔥 Mashhur maqolalar</h3>
              <div class="popular-items-list">
                <NuxtLink
                  v-for="item in popularArticles"
                  :key="item?.id"
                  :to="`/articles/${item?.slug}`"
                  class="popular-item"
                >
                  <div class="popular-item__cover">
                    <img
                      v-if="item?.coverImage"
                      :src="cldImg(item?.coverImage, 120)"
                      :alt="item?.title"
                      class="popular-item__cover-img"
                      loading="lazy"
                      decoding="async"
                      width="60"
                      height="60"
                    />
                    <div
                      v-else
                      class="popular-item__cover-placeholder"
                      :style="{ background: item?.gradient }"
                    />
                  </div>
                  <div class="popular-item__info">
                    <p class="popular-item__title">{{ item?.title }}</p>
                    <span class="popular-item__views">
                      👁 {{ item?.viewCount }}
                    </span>
                  </div>
                </NuxtLink>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <!-- AI CHAT BUTTON -->
      <div class="ai-fab-wrap">
        <button class="ai-fab" @click="showAiPanel = !showAiPanel">
          🤖 AI tushuntirsin
        </button>

        <!-- AI Panel -->
        <div v-if="showAiPanel" class="ai-panel">
          <div class="ai-panel__header">
            <span>🤖 AI tushuntirma</span>
            <button class="ai-panel__close" @click="showAiPanel = false">
              ✕
            </button>
          </div>

          <div ref="messagesEl" class="ai-panel__messages">
            <div
              v-for="msg in aiMessages"
              :key="msg.id"
              class="ai-msg"
              :class="{ 'ai-msg--user': msg.role === 'user' }"
            >
              <div class="ai-msg__bubble">{{ msg?.content }}</div>
            </div>
            <div v-if="aiLoading" class="ai-msg">
              <div class="ai-msg__bubble ai-msg__bubble--loading">
                <span class="ai-typing"> <span /><span /><span /> </span>
              </div>
            </div>
          </div>

          <div v-if="aiLimitReached" class="ai-panel__limit">
            <NuxtLink to="/register" class="btn btn--primary ai-panel__limit-btn">
              Ro'yxatdan o'tish
            </NuxtLink>
            <NuxtLink to="/login" class="ai-panel__limit-login">
              Hisobingiz bormi? Kiring
            </NuxtLink>
          </div>
          <div v-else class="ai-panel__input-wrap">
            <input
              v-model="aiQuestion"
              type="text"
              placeholder="Savolingizni yozing..."
              class="ai-panel__input"
              @keyup.enter="askAi"
            />
            <button class="ai-panel__send" @click="askAi">→</button>
          </div>
          <p v-if="guestRemaining !== null && !aiLimitReached" class="ai-panel__hint">
            Mehmon sifatida bugun yana {{ guestRemaining }} ta savol
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElNotification } from "element-plus";

const categoryStore = useCategoryStore();
const articleStore = useArticleStore();
const likeStore = useLikeStore();
const authStore = useAuthStore();
const route = useRoute();

const isLiked = ref(false);
const likeCount = ref(0);
const showAiPanel = ref(false);
const aiQuestion = ref("");
const aiLoading = ref(false);
const aiLimitReached = ref(false);
const guestRemaining = ref<number | null>(null);
const messagesEl = ref<HTMLElement | null>(null);
const tags = ref<string[]>([]);
const bookmarkStore = useBookmarkStore();
const isBookmarked = ref(false);

const toggleBookmark = async () => {
  if (!authStore.isLoggedIn) {
    ElNotification({
      title: "Diqqat",
      message: "Saqlash uchun avval kiring",
      type: "warning",
    });
    navigateTo("/login");
    return;
  }
  if (!article.value?.id) return;

  isBookmarked.value = !isBookmarked.value; // optimistic
  const res = await bookmarkStore.toggle(article.value.id);

  if (!res.success) {
    isBookmarked.value = !isBookmarked.value; // rollback
    ElNotification({ title: "Xato", message: res.message, type: "error" });
  } else {
    isBookmarked.value = res.data.isBookmarked;
    forgetArticle(slug);
    track("bookmark", { slug, on: res.data.isBookmarked });
    ElNotification({
      title: res.data.isBookmarked ? "Saqlandi" : "O'chirildi",
      message: res.data.isBookmarked
        ? "Maqola o'qish ro'yxatiga qo'shildi"
        : "Maqola ro'yxatdan o'chirildi",
      type: "success",
    });
  }
};

const gradients = [
  "linear-gradient(135deg, #667eea, #764ba2)",
  "linear-gradient(135deg, #4facfe, #00f2fe)",
  "linear-gradient(135deg, #fa709a, #fee140)",
  "linear-gradient(135deg, #43e97b, #38f9d7)",
  "linear-gradient(135deg, #a18cd1, #fbc2eb)",
];

// SSR — SEO uchun: maqola va matni (R2 dagi JSON) serverda yuklanadi,
// aks holda Google sahifani bo'sh ko'radi.
// Brauzerda (sahifadan sahifaga o'tish) esa KUTMAYMIZ: sahifa darhol ochiladi,
// ma'lumot kelguncha skelet turadi. Ma'lumot ko'pincha allaqachon keshda —
// havolaga barmoq tekkanda oldindan yuklangan (plugins/prefetch.client.ts).
const slug = route.params.slug as string;
const apiBase = useRuntimeConfig().public.apiBase as string;
let bundlePromise: ReturnType<typeof getArticleBundle> | undefined;
const getBundle = () => (bundlePromise ??= getArticleBundle(slug, apiBase));

const articleData = useAsyncData(
  `article-${slug}`,
  async () => {
    const b = await getBundle();
    if (!b.ok) {
      // Maqola yo'q — haqiqiy 404 (bo'sh sahifa + 200 = "soft 404").
      // Backend ishlamasa — 503, Google sahifani o'chirmay keyinroq qaytadi
      throw createError({
        statusCode: b.status === 404 ? 404 : 503,
        statusMessage:
          b.status === 404 ? "Maqola topilmadi" : "Vaqtincha mavjud emas",
      });
    }
    return { article: b.article, content: b.content ?? null };
  },
  { lazy: import.meta.client },
);

// O'xshash va mashhur maqolalar SSR'da tanlanadi — maqolalar bir-biriga
// havola bersin (Google ichki havolalar orqali sahifalarni bog'laydi).
// Payload yengil bo'lishi uchun hamma maqolani emas, faqat 3+5 tasining
// kerakli maydonlarini qaytaramiz. Brauzerda ro'yxat keshdan olinadi.
const linksData = useAsyncData(
  `article-links-${slug}`,
  async () => {
    const [all, b] = await Promise.all([
      import.meta.client
        ? articleStore.getAllArticles().then((r) => (r.success ? r.data : null))
        : $fetch<any[]>("/articles/all", { baseURL: apiBase }).catch(
            () => null,
          ),
      getBundle(),
    ]);
    if (!all) return null;
    const current = b.ok ? b.article : null;
    const slim = (a: any) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      coverImage: a.coverImage,
      createdAt: a.createdAt,
      viewCount: a.viewCount,
    });
    const others = (all ?? []).filter((a: any) => a.id !== current?.id);
    return {
      related: others
        .filter((a: any) => a.category?.id === current?.category?.id)
        .slice(0, 3)
        .map(slim),
      popular: [...others]
        .sort((a: any, b: any) => b.viewCount - a.viewCount)
        .slice(0, 5)
        .map(slim),
    };
  },
  { lazy: import.meta.client },
);

if (import.meta.server) await Promise.all([articleData, linksData]);
const { data: bundle, error: articleError } = articleData;
const { data: links } = linksData;

if (import.meta.server && articleError.value) {
  // 404/503 sahifa CDN keshiga tushmasin
  useNoStoreUnless(false);
  throw createError({ ...articleError.value, fatal: true });
}
// Brauzerda: maqola topilmasa — xato sahifasi
watch(
  articleError,
  (err) => {
    if (import.meta.client && err) showError({ ...err, fatal: true });
  },
  { immediate: true },
);

const article = computed(() => bundle.value?.article ?? null);
// Matn localhost'da R2 CORS sabab brauzerda kelmasligi mumkin — SSR'dan yoki keyin yuklanadi
const lateContent = ref<any>(null);
const content = computed(() => bundle.value?.content ?? lateContent.value);
// Ba'zi eski maqolalar HTML emas, oddiy matn/markdown bo'lib yuklangan — chiroyli ko'rinsin
const articleHtml = computed(() => toArticleHtml(content.value?.message));

const articleGradient = computed(
  () => gradients[(article.value?.id ?? 0) % gradients.length],
);

if (import.meta.server) {
  useNoStoreUnless(
    !!links.value && (!article.value?.content || !!content.value),
  );
}

const withGradient = (list: any[] = []) =>
  list.map((a: any, i: number) => ({
    ...a,
    gradient: gradients[i % gradients.length],
  }));

const relatedArticles = computed(() => withGradient(links.value?.related));

const readTime = computed(() => calcReadTime(content.value?.message ?? ""));

const popularArticles = computed(() => withGradient(links.value?.popular));

const fallbackImage =
  "https://res.cloudinary.com/dne7ddv2a/image/upload/q_auto/f_auto/v1776925677/Untitled_design_kn3uhe.png";

const articleUrl = computed(
  () => `https://bilimmanba.uz/articles/${article.value?.slug ?? ""}`,
);

const source = computed(() => splitSource(article.value?.source));

// Meta description: admin yozgan qisqa tavsif, bo'lmasa maqola matnining boshi
const description = computed(() => {
  const excerpt = article.value?.excerpt?.trim();
  if (excerpt) return excerpt;
  const text = (content.value?.message ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return article.value?.title ?? "";
  if (text.length <= 160) return text;
  return text.slice(0, 157).replace(/\s+\S*$/, "") + "…";
});

const jsonLd = computed(() =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.value?.title,
    description: description.value,
    image: [article.value?.coverImage ?? fallbackImage],
    datePublished: article.value?.createdAt,
    dateModified: article.value?.updatedAt ?? article.value?.createdAt,
    mainEntityOfPage: articleUrl.value,
    articleSection: article.value?.category?.name,
    keywords: article.value?.tags,
    inLanguage: "uz",
    author: { "@type": "Organization", name: "Bilim Manba", url: "https://bilimmanba.uz" },
    publisher: {
      "@type": "Organization",
      name: "Bilim Manba",
      url: "https://bilimmanba.uz",
      logo: { "@type": "ImageObject", url: fallbackImage },
      // Bilim Manba — TONG INC mahsuloti
      parentOrganization: {
        "@type": "Organization",
        name: "TONG INC",
        url: "https://tong-inc.pages.dev",
      },
    },
  }).replace(/</g, "\\u003c"),
);

useHead({
  title: () => `${article.value?.title ?? "Maqola"} — Bilim Manba`,
  link: [{ rel: "canonical", href: () => articleUrl.value }],
  script: [{ type: "application/ld+json", innerHTML: () => jsonLd.value }],
  meta: [
    { name: "description", content: () => description.value },
    {
      property: "og:title",
      content: () => article.value?.title ?? "Bilim Manba",
    },
    {
      property: "og:description",
      content: () => description.value,
    },
    {
      property: "og:image",
      content: () => article.value?.coverImage ?? fallbackImage,
    },
    { property: "og:url", content: () => articleUrl.value },
    { property: "og:type", content: "article" },
    { name: "twitter:card", content: "summary_large_image" },
    {
      name: "twitter:image",
      content: () => article.value?.coverImage ?? fallbackImage,
    },
  ],
});

const toggleLike = async () => {
  if (!authStore.isLoggedIn) {
    ElNotification({
      title: "Diqqat",
      message: "Like bosish uchun avval kiring",
      type: "warning",
    });
    navigateTo("/login");
    return;
  }

  if (!article.value?.id) return;

  // Optimistic update
  isLiked.value = !isLiked.value;
  likeCount.value += isLiked.value ? 1 : -1;

  const res = await likeStore.toggle(article.value.id);

  if (!res.success) {
    // Rollback
    isLiked.value = !isLiked.value;
    likeCount.value += isLiked.value ? 1 : -1;
    ElNotification({ title: "Xato", message: res.message, type: "error" });
  } else {
    isLiked.value = res.data.isLiked;
    likeCount.value = res.data.likeCount;
    forgetArticle(slug);
    track("like", { slug, on: res.data.isLiked });
  }
};

const handleShare = () => {
  track("share", { slug });
  if (process.client) {
    navigator.clipboard.writeText(window.location.href);
    ElNotification({
      title: "Muvaffaqiyatli",
      message: "Havola nusxalandi",
      type: "success",
    });
  }
};

const aiMessages = ref([
  {
    id: 1,
    role: "assistant",
    content: "Salom! Ushbu maqola bo'yicha savollaringizni bering.",
  },
]);

const askAi = async () => {
  if (!aiQuestion.value.trim() || aiLoading.value) return;

  aiMessages.value.push({
    id: Date.now(),
    role: "user",
    content: aiQuestion.value,
  });

  const question = aiQuestion.value;
  aiQuestion.value = "";
  track("ai_question", { slug, len: question.length });
  aiLoading.value = true;

  try {
    const token = process.client ? localStorage.getItem("access_token") : null;

    const history = aiMessages.value
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(0, -1)
      .map((m) => ({ role: m.role, content: m.content }));

    const res = await $fetch<any>("/ai/explain", {
      method: "POST",
      baseURL: useRuntimeConfig().public.apiBase,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: {
        // Backend 6000 belgigacha qabul qiladi — AI butun maqolani ko'rsin
        text:
          content.value?.message
            ?.replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 6000) ?? "",
        question,
        history,
      },
    });

    aiMessages.value.push({
      id: Date.now() + 1,
      role: "assistant",
      content: res.explanation,
    });
    // Mehmon bo'lsa backend qolgan bepul savollar sonini qaytaradi
    guestRemaining.value = res.guestRemaining ?? null;
  } catch (err: any) {
    const data = err?.data;
    if (err?.status === 429 && data?.code === "GUEST_LIMIT") {
      aiLimitReached.value = true;
    }
    aiMessages.value.push({
      id: Date.now() + 1,
      role: "assistant",
      content:
        typeof data?.message === "string"
          ? data.message
          : "Xato yuz berdi. Qayta urinib ko'ring.",
    });
  } finally {
    aiLoading.value = false;
    await nextTick();
    if (messagesEl.value)
      messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
  }
};

// Maqola kelganda (SSR'dan yoki keyinroq brauzerda) — like holati, teglar
watch(
  article,
  async (a) => {
    if (!a) return;
    likeCount.value = a.likeCount ?? 0;
    isLiked.value = a.isLiked ?? false;
    isBookmarked.value = a.isBookmarked ?? false;
    tags.value = a.tags
      ? String(a.tags)
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean)
      : [];
    // Matn — odatda SSR/keshdan keladi, faqat bo'sh qolsa qayta yuklaymiz
    if (import.meta.client && !bundle.value?.content && a.content) {
      lateContent.value = await fetchArticleContent(a.content);
    }
  },
  { immediate: true },
);

onMounted(async () => {
  const token = localStorage.getItem("access_token");
  $fetch(`/articles/view/${slug}`, {
    method: "POST",
    baseURL: apiBase,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }).catch(() => {});

  // Kirgan foydalanuvchi: like/saqlash holati uning tokeni bilan (SSR tokenni
  // bilmaydi). Fonda — sahifa kutib turmaydi
  if (token) {
    const res = await articleStore.getArticleBySlug(slug);
    if (res.success) {
      isLiked.value = res.data?.isLiked ?? false;
      isBookmarked.value = res.data?.isBookmarked ?? false;
      likeCount.value = res.data?.likeCount ?? likeCount.value;
    }
  }
});
</script>

<style lang="scss" scoped>
.article-page {
  padding: 2rem 0 4rem;
}

// Skelet — ma'lumot kelguncha
.article-skeleton {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  min-height: 70vh;
}
.sk {
  display: block;
  border-radius: 8px;
  height: 1rem;
  background: linear-gradient(
    90deg,
    rgba(var(--c-primary-rgb), 0.06) 25%,
    rgba(var(--c-primary-rgb), 0.13) 50%,
    rgba(var(--c-primary-rgb), 0.06) 75%
  );
  background-size: 200% 100%;
  animation: sk-shine 1.2s ease-in-out infinite;

  &--badge { width: 7rem; height: 1.6rem; border-radius: 999px; }
  &--title { height: 2.2rem; width: 92%; }
  &--short { width: 60%; }
  &--cover { height: clamp(180px, 40vw, 420px); margin: 0.6rem 0; border-radius: 16px; }
  &--line:nth-of-type(odd) { width: 96%; }
}
@keyframes sk-shine {
  to { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .sk { animation: none; }
}

// BREADCRUMB
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;

  &__item {
    color: $text-secondary;
    transition: color 0.15s;
    &:hover {
      color: $primary;
    }
    &--active {
      color: $primary;
      font-weight: 600;
    }
  }

  &__sep {
    color: $text-muted;
  }
}

// GRID
.article-page__grid {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 2.5rem;
  align-items: start;

  @media (max-width: $desktop) {
    grid-template-columns: 1fr;
  }
}

// ARTICLE MAIN
.article-main {
  min-width: 0;
}

// HEADER
.article-header {
  background: $bg-primary;
  border: 1px solid $border-color;
  border-radius: $border-radius;
  padding: 2rem;
  margin-bottom: 1.5rem;

  &__badges {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }

  &__title {
    font-size: clamp(1.5rem, 3vw, 2rem);
    font-weight: 800;
    line-height: 1.3;
    letter-spacing: -0.02em;
    margin-bottom: 0.75rem;
  }

  &__excerpt {
    font-size: 1rem;
    color: $text-secondary;
    line-height: 1.6;
    margin-bottom: 1.5rem;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    flex-wrap: wrap;
    padding-top: 1.25rem;
    border-top: 1px solid $border-color;
  }

  &__author {
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }

  &__avatar {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: $primary;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 0.9rem;
    flex-shrink: 0;
  }

  &__author-name {
    font-size: 0.9rem;
    font-weight: 700;
    color: $text-primary;
  }

  &__author-date {
    font-size: 0.78rem;
    color: $text-muted;
  }

  &__stats {
    display: flex;
    gap: 1rem;
    font-size: 0.825rem;
    color: $text-muted;
  }

  &__actions {
    display: flex;
    gap: 0.75rem;
    margin-left: auto;
  }

  &__action-btn {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.4rem 0.85rem;
    border: 1.5px solid $border-color;
    border-radius: $border-radius-pill;
    font-size: 0.825rem;
    font-weight: 600;
    color: $text-secondary;
    background: $bg-primary;
    cursor: pointer;
    font-family: $font-primary;
    transition: all 0.2s;

    &:hover {
      border-color: $primary;
      color: $primary;
    }

    &--liked {
      border-color: $secondary;
      color: $secondary;
    }
  }

  &__action-btn--bookmarked {
    border-color: var(--color-primary);
    color: var(--color-primary);
    background: rgba(var(--c-primary-rgb), 0.08);
  }
}

// Badge overrides
.badge {
  &--category {
    background: rgba(var(--c-primary-rgb), 0.1);
    color: $primary;
    padding: 0.3rem 0.85rem;
    border-radius: $border-radius-pill;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
}

// COVER
.article-cover {
  border-radius: $border-radius;
  overflow: hidden;
  margin-bottom: 1.5rem;

  // Joy rasm yuklanishidan oldin ajratiladi — matn pastga "sakramaydi" (CLS).
  // Muqovalarning 58/71 tasi aynan 1200x630
  &__img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1200 / 630;
    object-fit: cover;
  }

  &__placeholder {
    height: 380px;
    width: 100%;

    @media (max-width: $tablet) {
      height: 240px;
    }
  }
}

// CONTENT
.article-content-wrap {
  position: relative;
  background: $bg-primary;
  border: 1px solid $border-color;
  border-radius: $border-radius;
  padding: 2rem;
  margin-bottom: 1.5rem;
  overflow: hidden;
}

.article-content {
  font-size: 1rem;
  line-height: 1.85;
  color: $text-primary;

  &--blurred {
    max-height: 320px;
    overflow: hidden;
    mask-image: linear-gradient(to bottom, black 40%, transparent 100%);
    -webkit-mask-image: linear-gradient(to bottom, black 40%, transparent 100%);
  }

  :deep(p) {
    margin-bottom: 1.25rem;
  }

  :deep(h2) {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 2rem 0 1rem;
    padding-left: 1rem;
    border-left: 4px solid $primary;
    color: $text-primary;
  }

  :deep(h3) {
    font-size: 1.2rem;
    font-weight: 700;
    margin: 1.75rem 0 0.75rem;
    color: $text-primary;
  }

  :deep(blockquote) {
    border-left: 4px solid $primary;
    background: $primary-light;
    padding: 1rem 1.25rem;
    border-radius: 0 $border-radius-sm $border-radius-sm 0;
    margin: 1.5rem 0;
    font-style: italic;
    color: $text-secondary;
  }

  :deep(pre) {
    background: #1a1a2e;
    border-radius: $border-radius;
    padding: 1.25rem;
    overflow-x: auto;
    margin: 1.5rem 0;

    code {
      color: #e2e8f0;
      font-family: $font-mono;
      font-size: 0.875rem;
      line-height: 1.7;
      background: none;
      padding: 0;
    }
  }

  :deep(code) {
    background: rgba(var(--c-primary-rgb), 0.1);
    color: $primary;
    padding: 0.15rem 0.45rem;
    border-radius: 4px;
    font-size: 0.875em;
    font-family: $font-mono;
  }

  :deep(ol),
  :deep(ul) {
    padding-left: 1.5rem;
    margin-bottom: 1.25rem;

    li {
      margin-bottom: 0.5rem;
      line-height: 1.7;
    }
  }

  :deep(ol) {
    li::marker {
      color: $primary;
      font-weight: 700;
    }
  }

  :deep(ul) {
    li::marker {
      color: $primary;
    }
  }
}

// PAYWALL
.paywall {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 2rem;
  padding-top: 6rem;
  background: linear-gradient(to bottom, transparent, rgba(#f8f7ff, 0.98) 40%);

  &__card {
    background: $bg-primary;
    border: 1px solid $border-color;
    border-radius: $border-radius-lg;
    padding: 2.5rem 2rem;
    text-align: center;
    max-width: 420px;
    width: 100%;
    box-shadow: $shadow-lg;
  }

  &__lock {
    font-size: 2.5rem;
    margin-bottom: 1rem;
  }

  &__title {
    font-size: 1.25rem;
    font-weight: 700;
    margin-bottom: 0.75rem;
  }

  &__desc {
    font-size: 0.875rem;
    color: $text-secondary;
    line-height: 1.6;
    margin-bottom: 1.25rem;
  }

  &__price {
    font-size: 1.75rem;
    font-weight: 800;
    color: $text-primary;
    margin-bottom: 1.25rem;

    span {
      font-size: 0.9rem;
      color: $text-muted;
      font-weight: 400;
    }
  }

  &__btn {
    width: 100%;
    padding: 0.85rem;
    font-size: 1rem;
    margin-bottom: 0.85rem;
  }

  &__login {
    display: block;
    font-size: 0.875rem;
    color: $text-secondary;
    text-decoration: underline;

    span {
      color: $primary;
      font-weight: 600;
    }

    &:hover {
      color: $primary;
    }
  }
}

// ARTICLE FOOTER
.article-footer {
  background: $bg-primary;
  border: 1px solid $border-color;
  border-radius: $border-radius;
  padding: 1.25rem 1.5rem;
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  &__share {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    color: $text-secondary;
  }

  &__share-label {
    font-weight: 500;
  }
}

.tag-chip {
  padding: 0.3rem 0.75rem;
  background: $bg-secondary;
  border: 1px solid $border-color;
  border-radius: $border-radius-pill;
  font-size: 0.8rem;
  font-weight: 500;
  color: $text-secondary;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: $primary-light;
    border-color: $primary;
    color: $primary;
  }
}

.share-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1.5px solid $border-color;
  background: $bg-primary;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: $primary;
    transform: translateY(-1px);
  }
}

// RELATED
.related-section {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.25rem;
  }

  &__title {
    font-size: 1.25rem;
    font-weight: 700;
  }

  &__link {
    font-size: 0.875rem;
    color: $primary;
    font-weight: 600;
    &:hover {
      text-decoration: underline;
    }
  }
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;

  @media (max-width: $tablet) {
    grid-template-columns: 1fr;
  }
}

.related-card {
  background: $bg-primary;
  border: 1px solid $border-color;
  border-radius: $border-radius;
  overflow: hidden;
  transition: all 0.2s;

  &:hover {
    transform: translateY(-3px);
    box-shadow: $shadow-lg;
    border-color: rgba(var(--c-primary-rgb), 0.3);
  }

  &:hover .related-card__cover-img {
    transform: scale(1.05);
  }

  &__cover {
    position: relative;
    height: 160px;
    display: flex;
    align-items: flex-end;
    padding: 0.75rem;
    overflow: hidden;
  }

  &__cover-img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
    z-index: 1;
  }

  &__cover-placeholder {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
  }

  &__cat {
    position: relative;
    z-index: 2;
    background: rgba(var(--c-bg-rgb), 0.95);
    color: $primary;
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.3rem 0.7rem;
    border-radius: $border-radius-pill;
    text-transform: uppercase;
    backdrop-filter: blur(4px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  &__body {
    padding: 1rem;
  }

  &__date {
    font-size: 0.75rem;
    color: $text-muted;
    display: block;
    margin-bottom: 0.35rem;
  }

  &__title {
    font-size: 0.875rem;
    font-weight: 700;
    line-height: 1.4;
    color: $text-primary;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

// SIDEBAR
.article-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  position: sticky;
  top: 80px;
}

.sidebar-card {
  background: $bg-primary;
  border: 1px solid $border-color;
  border-radius: $border-radius;
  padding: 1.25rem;

  &__title {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: $text-secondary;
    margin-bottom: 1rem;
  }
}

// AUTHOR CARD
.author-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.75rem;

  &__source {
    font-size: 0.8rem;
    font-weight: 600;
    color: $text-muted;
  }

  &__avatar {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: linear-gradient(135deg, $primary, $secondary);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 1.25rem;
  }

  &__name {
    font-size: 1rem;
    font-weight: 700;
  }

  &__bio {
    font-size: 0.825rem;
    color: $text-secondary;
    line-height: 1.5;
  }

  &__link {
    font-size: 0.825rem;
    color: $primary;
    font-weight: 600;
    &:hover {
      text-decoration: underline;
    }
  }
}

// TABLE OF CONTENTS
.toc {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;

  &__item {
    display: block;
    font-size: 0.85rem;
    color: $text-secondary;
    padding: 0.3rem 0.5rem;
    border-radius: $border-radius-sm;
    border-left: 2px solid transparent;
    transition: all 0.15s;
    line-height: 1.4;

    &:hover {
      color: $primary;
      border-left-color: $primary;
      background: $primary-light;
    }

    &--h3 {
      padding-left: 1.25rem;
      font-size: 0.8rem;
    }

    &--active {
      color: $primary;
      border-left-color: $primary;
      background: $primary-light;
      font-weight: 600;
    }
  }
}

// POPULAR
.popular-items-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.popular-item {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  transition: all 0.15s;
  border-radius: $border-radius-sm;
  padding: 0.5rem;
  margin: -0.5rem;

  &:hover {
    background: $bg-secondary;
  }

  &:hover .popular-item__cover-img {
    transform: scale(1.05);
  }

  &__cover {
    position: relative;
    width: 60px;
    height: 60px;
    border-radius: $border-radius-sm;
    overflow: hidden;
    flex-shrink: 0;
  }

  &__cover-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }

  &__cover-placeholder {
    width: 100%;
    height: 100%;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__title {
    font-size: 0.825rem;
    font-weight: 600;
    color: $text-primary;
    line-height: 1.4;
    transition: color 0.15s;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;

    &:hover {
      color: $primary;
    }
  }

  &__views {
    font-size: 0.75rem;
    color: $text-muted;
    display: block;
    margin-top: 0.25rem;
  }
}

.popular-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  &__item {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
  }

  &__num {
    font-size: 0.8rem;
    font-weight: 700;
    color: $text-muted;
    flex-shrink: 0;
    min-width: 24px;
  }

  &__title {
    font-size: 0.875rem;
    font-weight: 500;
    color: $text-primary;
    line-height: 1.4;
    transition: color 0.15s;

    &:hover {
      color: $primary;
    }
  }
}

// AI FAB
.ai-fab-wrap {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1rem;
}

.ai-fab {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: $primary;
  color: #fff;
  border: none;
  border-radius: $border-radius-pill;
  font-size: 0.9rem;
  font-weight: 600;
  font-family: $font-primary;
  cursor: pointer;
  box-shadow: $shadow-lg;
  transition: all 0.2s;
  position: relative;
  overflow: hidden;
  animation: ai-bounce 2s ease-in-out infinite;

  &:hover {
    background: $primary-dark;
    transform: translateY(-2px);
  }

  &::after {
    content: "";
    position: absolute;
    top: 0;
    left: -100%;
    width: 60%;
    height: 100%;
    background: linear-gradient(
      120deg,
      transparent 0%,
      rgba(#fff, 0.4) 50%,
      transparent 100%
    );
    animation: ai-shimmer 2.5s ease-in-out infinite;
  }
}

@keyframes ai-bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

/* Shimmer o'tish */
@keyframes ai-shimmer {
  0% {
    left: -100%;
  }
  50% {
    left: 150%;
  }
  100% {
    left: 150%;
  }
}

// AI PANEL
.ai-panel {
  width: 340px;
  background: $bg-primary;
  border: 1px solid $border-color;
  border-radius: $border-radius-lg;
  box-shadow: $shadow-lg;
  display: flex;
  flex-direction: column;
  max-height: 420px;

  @media (max-width: $mobile) {
    width: calc(100vw - 2rem);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid $border-color;
    font-weight: 700;
    font-size: 0.9rem;
    color: $primary;
  }

  &__close {
    background: none;
    border: none;
    font-size: 1rem;
    cursor: pointer;
    color: $text-muted;
    font-family: $font-primary;
    transition: color 0.15s;

    &:hover {
      color: $danger;
    }
  }

  &__messages {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  &__input-wrap {
    display: flex;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border-top: 1px solid $border-color;
  }

  &__limit {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 0.85rem 1rem 1rem;
    border-top: 1px solid $border-color;
  }

  &__limit-btn {
    width: 100%;
    text-align: center;
  }

  &__limit-login {
    font-size: 0.8rem;
    color: $text-secondary;
    text-decoration: underline;

    &:hover {
      color: $primary;
    }
  }

  &__hint {
    margin: 0;
    padding: 0 1rem 0.65rem;
    font-size: 0.72rem;
    color: $text-muted;
    text-align: center;
  }

  &__input {
    flex: 1;
    border: 1.5px solid $border-color;
    border-radius: $border-radius-pill;
    padding: 0.5rem 0.85rem;
    font-size: 0.875rem;
    outline: none;
    font-family: $font-primary;
    transition: border-color 0.2s;

    &:focus {
      border-color: $primary;
    }
  }

  &__send {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: $primary;
    color: #fff;
    border: none;
    font-size: 1rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;

    &:hover {
      background: $primary-dark;
    }
  }
}

// AI Messages
.ai-msg {
  display: flex;
  justify-content: flex-start;

  &--user {
    justify-content: flex-end;
  }

  &__bubble {
    max-width: 85%;
    padding: 0.65rem 0.9rem;
    border-radius: $border-radius;
    font-size: 0.825rem;
    line-height: 1.5;
    background: $bg-secondary;
    color: $text-primary;
    border: 1px solid $border-color;

    .ai-msg--user & {
      background: $primary;
      color: #fff;
      border-color: $primary;
    }

    &--loading {
      padding: 0.85rem 1rem;
    }
  }
}

// Typing animation
.ai-typing {
  display: flex;
  gap: 4px;
  align-items: center;

  span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $text-muted;
    animation: typing 1.2s infinite;

    &:nth-child(2) {
      animation-delay: 0.2s;
    }
    &:nth-child(3) {
      animation-delay: 0.4s;
    }
  }
}

@keyframes typing {
  0%,
  60%,
  100% {
    opacity: 0.3;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}
</style>
