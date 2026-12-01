export default defineNuxtRouteMiddleware((to) => {
  if (process.server) return;

  const authStore = useAuthStore();
  authStore.initAuth();

  if (!authStore.isLoggedIn) {
    // Kirgach o'sha sahifaga qaytsin (login sahifasi safeNext bilan tekshiradi)
    return navigateTo({ path: "/login", query: { next: to.fullPath } });
  }
});
