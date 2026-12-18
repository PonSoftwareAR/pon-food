import { requireAdmin } from '../../../utils/admin-auth';
import { getStoreConfigDocument } from '../../../utils/store-config';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const document = await getStoreConfigDocument();

  const { _id, updatedAt, ...config } = document;

  return {
    config,
    updatedAt,
  };
});
