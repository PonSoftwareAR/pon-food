import type { Category } from '../../models/category';
import { getDatabase } from '../../utils/mongodb';

export default defineEventHandler(async () => {
  const db = await getDatabase();

  const categories = await db
    .collection<Category>('categories')
    .find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  return categories.map(({ _id, ...category }) => ({
    id: _id.toString(),
    ...category,
  }));
});
