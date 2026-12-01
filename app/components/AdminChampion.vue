<!--
  Admin bosh sahifa: "Haftaning bilimdoni" — har dushanba 10:00 da o'tgan
  hafta test reytingidagi TOP-3 Telegram kanalga e'lon qilinadi.
-->
<template>
  <section v-if="st" class="cq">
    <div class="cq__head">
      <div>
        <h2 class="cq__title">🏆 Haftaning bilimdoni — Telegram kanal</h2>
        <p class="cq__sub">
          Har dushanba {{ String(st.hour).padStart(2, "0") }}:00 da o'tgan hafta
          test reytingidagi TOP-3 kanalga e'lon qilinadi ("To'liq reyting" va
          "Yangi testni yechish" tugmalari bilan). Qatnashchi bo'lmasa — e'lon
          chiqmaydi.
        </p>
      </div>
      <label class="switch" :class="{ 'is-on': st.enabled }">
        <input
          type="checkbox"
          :checked="st.enabled"
          :disabled="busy || !st.configured"
          @change="update(!st.enabled)"
        />
        <span class="switch__track"><span class="switch__dot" /></span>
        <span>{{ st.enabled ? "Yoqilgan" : "O'chirilgan" }}</span>
      </label>
    </div>

    <p v-if="!st.configured" class="cq__warn">
      Telegram kanal sozlanmagan (Render'da TELEGRAM_BOT_TOKEN va TELEGRAM_CHANNEL_ID).
    </p>

    <template v-else>
      <div class="cq__row">
        <div class="cq__stat">
          <span>O'tgan hafta ({{ st.preview.range }})</span>
          <strong>{{ st.preview.participants }} qatnashchi</strong>
        </div>
        <button class="btn btn--outline cq__send" :disabled="busy" @click="preview">
          {{ busy ? "⏳ Yuborilmoqda…" : "📨 O'zimga sinov" }}
        </button>
      </div>

      <ol v-if="st.preview.top.length" class="ch-top">
        <li v-for="(p, i) in st.preview.top" :key="i">
          {{ ["🥇", "🥈", "🥉"][i] }} <b>{{ p.name }}</b> — {{ p.points }} ball
          <span v-if="p.guest" class="ch-guest">mehmon</span>
        </li>
      </ol>

      <p v-if="st.last" class="cq__last">
        Oxirgi e'lon ({{ st.last.week }}):
        <template v-if="st.last.sent">✅ yuborildi — g'olib <b>{{ st.last.winner }}</b>, {{ st.last.participants }} qatnashchi</template>
        <template v-else>yuborilmadi — {{ st.last.reason }}</template>
      </p>
      <p v-else class="cq__last">Hali e'lon qilinmagan — birinchisi keyingi dushanba.</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ElMessage } from "element-plus";

interface Status {
  configured: boolean;
  enabled: boolean;
  hour: number;
  last: {
    week: string;
    sent: boolean;
    winner?: string;
    participants?: number;
    reason?: string;
  } | null;
  preview: {
    range: string;
    participants: number;
    top: { name: string; points: number; guest: boolean }[];
  };
}

const adminStore = useAdminStore();
const st = ref<Status | null>(null);
const busy = ref(false);

const load = async () => {
  const res = await adminStore.adminApi("GET", "/champion");
  if (res.success) st.value = res.data;
};

const update = async (enabled: boolean) => {
  busy.value = true;
  const res = await adminStore.adminApi("PUT", "/champion", { enabled });
  busy.value = false;
  if (!res.success) return ElMessage({ type: "error", message: res.message });
  st.value = res.data;
  ElMessage({ type: "success", message: "💾 Saqlandi" });
};

const preview = async () => {
  busy.value = true;
  const res = await adminStore.adminApi("POST", "/champion/preview");
  busy.value = false;
  if (!res.success)
    return ElMessage({ type: "error", message: res.message, duration: 8000 });
  ElMessage({
    type: "success",
    message: "📨 Sinov e'loni shaxsiy chatingizga yuborildi (kanalga emas)",
    duration: 6000,
  });
};

onMounted(load);
</script>

<style lang="scss" scoped>
@use "~/assets/scss/admin-card" as *;

.ch-top {
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;
  display: grid;
  gap: 0.3rem;
  font-size: 0.92rem;
}
.ch-guest {
  margin-left: 0.4rem;
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  background: rgba(var(--c-primary-rgb), 0.1);
  color: var(--c-primary);
  font-size: 0.72rem;
  font-weight: 700;
}
</style>
