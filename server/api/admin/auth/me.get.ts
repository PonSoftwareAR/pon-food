import { requireSession } from '../../../utils/admin-auth';

export default defineEventHandler(async (event) => {
  const session = await requireSession(event);

  return {
    user: session,
  };
});
