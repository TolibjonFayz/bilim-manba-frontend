/** Taklif havolasidagi ?ref=KOD — eslab qolinadi (utils/referral.ts) */
export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter();
  nuxtApp.hook("app:mounted", () => captureRef(router.currentRoute.value.query.ref));
  router.afterEach((to) => captureRef(to.query.ref));
});
