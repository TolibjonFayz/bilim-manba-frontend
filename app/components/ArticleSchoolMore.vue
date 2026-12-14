<!--
  Maktab maqolasi oxirida: shu sinf-fanning boshqa mavzulari va sinf sahifasi.
  O'quvchiga keyingi mavzu, Google'ga — sinf sahifasi bilan ichki bog'lanish.
-->
<template>
  <nav class="smore" aria-labelledby="smore-title" data-track-area="maktab-boshqa">
    <h2 id="smore-title" class="smore__title">
      🎒 {{ heading }}: boshqa mavzular
    </h2>
    <ol v-if="school.siblings?.length" class="smore__list">
      <li v-for="s in school.siblings" :key="s.slug">
        <NuxtLink :to="`/articles/${s.slug}`">{{ s.title }}</NuxtLink>
        <span v-if="s.grade && s.grade !== school.grade" class="smore__grade">{{ s.grade }}-sinf</span>
      </li>
    </ol>
    <NuxtLink :to="schoolPath(school.subject, school.grade)" class="smore__all">
      Hamma {{ heading.toLowerCase() }} mavzulari →
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
const props = defineProps<{
  school: {
    subject: string;
    grade: number | null;
    siblings?: { slug: string; title: string; grade: number | null }[];
  };
}>();
const heading = computed(() =>
  props.school.grade ? `${props.school.grade}-sinf ${props.school.subject}` : props.school.subject,
);
</script>

<style lang="scss" scoped>
.smore {
  margin: 1.5rem 0;
  padding: 1.25rem 1.5rem;
  border: 1px solid $border-color;
  border-radius: $border-radius;
  background: $bg-primary;

  &__title {
    font-size: 1.1rem;
    font-weight: 800;
    margin-bottom: 0.75rem;
  }
  &__list {
    margin: 0 0 0.9rem 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;

    a {
      color: $primary;
      font-weight: 600;
      text-decoration: none;
      &:hover {
        text-decoration: underline;
      }
    }
  }
  &__grade {
    margin-left: 0.4rem;
    font-size: 0.8rem;
    color: $text-secondary;
  }
  &__all {
    font-weight: 700;
    color: $primary;
    text-decoration: none;
  }
}
</style>
