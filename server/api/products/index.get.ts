import type { Product } from '../../models/product';
import type { Category } from '../../models/category';
import type { Filter } from 'mongodb';
import { getDatabase } from '../../utils/mongodb';

export default defineEventHandler(async (event) => {
  const db = await getDatabase();
  const query = getQuery(event);

  const filter: Filter<Product> = {
    isActive: true,
  };

  if (typeof query.slug === 'string' && query.slug.trim()) {
    filter.slug = query.slug.trim();
  }

  if (typeof query.category === 'string' && query.category.trim()) {
    const category = await db.collection<Category>('categories').findOne({
      slug: query.category.trim(),
      isActive: true,
    });

    if (!category) {
      return [];
    }

    filter.categoryId = category._id;
  }

  const products = await db
    .collection<Product>('products')
    .find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  return products.map(({ _id, categoryId, ...product }) => ({
    id: _id.toString(),
    categoryId: categoryId.toString(),
    ...product,
  }));
});
