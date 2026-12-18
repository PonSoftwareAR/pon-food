import type { Product } from '../../../models/product';

import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = await getDatabase();

  const products = await db
    .collection<Product>('products')
    .find({})
    .sort({ categoryId: 1, sortOrder: 1, name: 1 })
    .toArray();

  return products.map(({ _id, categoryId, ...product }) => ({
    id: _id.toString(),
    categoryId: categoryId.toString(),
    ...product,
  }));
});
