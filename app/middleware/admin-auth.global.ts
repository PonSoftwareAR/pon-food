export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/admin')) {
    return;
  }

  if (to.path === '/admin/login') {
    return;
  }

  try {
    const requestFetch = useRequestFetch();

    const response = await requestFetch<{
      user: {
        id: string;
        username: string;
        role: 'admin' | 'seller';
        mustChangePassword: boolean;
      };
    }>('/api/admin/auth/me');

    const mustChangePassword = response.user.mustChangePassword;
    const isChangePasswordPage = to.path === '/admin/cambiar-password';

    if (mustChangePassword && !isChangePasswordPage) {
      return navigateTo('/admin/cambiar-password');
    }

    if (!mustChangePassword && isChangePasswordPage) {
      return navigateTo('/admin');
    }
  } catch {
    return navigateTo('/admin/login');
  }
});
