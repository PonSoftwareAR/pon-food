import type { Category } from '../../../models/category';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = await getDatabase();

  const categories = await db
    .collection<Category>('categories')
    .find({})
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  return categories.map(({ _id, ...category }) => ({
    id: _id.toString(),
    ...category,
    sortMode: category.sortMode ?? 'name-asc',
  }));
});
