<!--
  Saytga Google/Yandex orqali kelganlarni Telegram kanalga taklif qilish.
  Maqola oxirida (test va seriya blokidan keyin) chiqadi.
-->
<template>
  <a
    class="tg-sub"
    :href="href"
    target="_blank"
    rel="noopener"
    data-track-area="tg-obuna"
  >
    <span class="tg-sub__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="28" height="28">
        <path
          fill="currentColor"
          d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"
        />
      </svg>
    </span>
    <span class="tg-sub__text">
      <b>Har kuni bitta qiziq maqola — Telegram'da</b>
      <small>🎧 audio · 🧠 kun savoli · ⚡ Telegram ichida o'qish</small>
    </span>
    <span class="tg-sub__btn">Obuna bo'lish</span>
  </a>
</template>

<script setup lang="ts">
const href = "https://t.me/bilim_manba";
</script>

<style lang="scss" scoped>
.tg-sub {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 28px 0;
  padding: 16px 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(42, 171, 238, 0.14), rgba(42, 171, 238, 0.05));
  border: 1px solid rgba(42, 171, 238, 0.35);
  color: inherit;
  text-decoration: none;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(42, 171, 238, 0.18);
  }

  &__icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: #2aabee;
    color: #fff;
  }

  &__text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;

    b {
      font-size: 1rem;
      line-height: 1.3;
    }
    small {
      opacity: 0.75;
      font-size: 0.85rem;
    }
  }

  &__btn {
    flex: none;
    padding: 9px 16px;
    border-radius: 999px;
    background: #2aabee;
    color: #fff;
    font-weight: 600;
    font-size: 0.9rem;
    white-space: nowrap;
  }

  @media (max-width: 560px) {
    flex-wrap: wrap;
    &__btn {
      width: 100%;
      text-align: center;
    }
  }
}
</style>
