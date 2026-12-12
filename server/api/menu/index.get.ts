import type { Filter } from 'mongodb';

import type { Category } from '../../models/category';
import type { Product as ProductDocument } from '../../models/product';
import type { MenuResponse } from '../../../shared/types/menu';

import { getDatabase } from '../../utils/mongodb';

export default defineEventHandler(async (): Promise<MenuResponse> => {
  const db = await getDatabase();

  // Categorías activas, respetando el orden configurado.
  const categories = await db
    .collection<Category>('categories')
    .find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  if (categories.length === 0) {
    return { categories: [] };
  }

  const categoryIds = categories.map((category) => category._id);

  // Productos activos pertenecientes a las categorías activas.
  const filter: Filter<ProductDocument> = {
    isActive: true,
    categoryId: { $in: categoryIds },
  };

  const products = await db
    .collection<ProductDocument>('products')
    .find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  // Agrupar productos por categoría.
  const productsByCategory = new Map<string, typeof products>();

  for (const product of products) {
    const categoryId = product.categoryId.toString();
    const categoryProducts = productsByCategory.get(categoryId) ?? [];

    categoryProducts.push(product);
    productsByCategory.set(categoryId, categoryProducts);
  }

  return {
    categories: categories
      .map((category) => {
        const categoryId = category._id.toString();
        const categoryProducts = productsByCategory.get(categoryId) ?? [];

        return {
          id: categoryId,
          name: category.name,
          slug: category.slug,
          products: categoryProducts.map(({ _id, categoryId, ...product }) => ({
            id: _id.toString(),
            categoryId: categoryId.toString(),
            ...product,
          })),
        };
      })
      .filter((category) => category.products.length > 0),
  };
});
