import type { Filter } from 'mongodb';

import type { Category } from '../../models/category';
import type { Product as ProductDocument } from '../../models/product';
import type { MenuResponse } from '../../../shared/types/menu';

import { getDatabase } from '../../utils/mongodb';

const spanishCollator = new Intl.Collator('es', {
  sensitivity: 'base',
  numeric: true,
});

function sortProducts(
  products: ProductDocument[],
  sortMode: Category['sortMode'] | undefined,
) {
  const mode = sortMode ?? 'name-asc';

  return [...products].sort((a, b) => {
    switch (mode) {
      case 'manual':
        return (
          a.sortOrder - b.sortOrder || spanishCollator.compare(a.name, b.name)
        );

      case 'price-asc':
        return a.price - b.price || spanishCollator.compare(a.name, b.name);

      case 'price-desc':
        return b.price - a.price || spanishCollator.compare(a.name, b.name);

      case 'name-asc':
      default:
        return (
          spanishCollator.compare(a.name, b.name) || a.sortOrder - b.sortOrder
        );
    }
  });
}

export default defineEventHandler(async (): Promise<MenuResponse> => {
  const db = await getDatabase();

  const categories = await db
    .collection<Category>('categories')
    .find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  if (categories.length === 0) {
    return { categories: [] };
  }

  const categoryIds = categories.map((category) => category._id);

  const filter: Filter<ProductDocument> = {
    isActive: true,
    categoryId: { $in: categoryIds },
  };

  const products = await db
    .collection<ProductDocument>('products')
    .find(filter)
    .toArray();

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

        const sortedProducts = sortProducts(
          categoryProducts,
          category.sortMode,
        );

        return {
          id: categoryId,
          name: category.name,
          slug: category.slug,
          products: sortedProducts.map(({ _id, categoryId, ...product }) => ({
            id: _id.toString(),
            categoryId: categoryId.toString(),
            ...product,
          })),
        };
      })
      .filter((category) => category.products.length > 0),
  };
});
