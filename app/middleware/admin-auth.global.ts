export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/admin')) {
    return;
  }

  if (to.path === '/admin/login') {
    return;
  }

  try {
    const requestFetch = useRequestFetch();

    await requestFetch('/api/admin/auth/me');
  } catch {
    return navigateTo('/admin/login');
  }
});
