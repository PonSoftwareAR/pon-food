import { getStoreConfigDocument } from '../../utils/store-config';

export default defineEventHandler(async () => {
  const document = await getStoreConfigDocument();

  const { _id, updatedAt, ...config } = document;

  return { config };
});
