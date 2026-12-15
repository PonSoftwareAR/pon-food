import { requireAdmin } from '../../../utils/admin-auth';

export default defineEventHandler((event) => {
  const session = requireAdmin(event);

  return {
    user: session,
  };
});
