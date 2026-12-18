import { ObjectId } from 'mongodb';
import { z } from 'zod';

import type { Category } from '../../../models/category';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';
import { generateCategorySlug } from '../../../utils/category';

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  sortMode: z
    .enum(['manual', 'price-asc', 'price-desc', 'name-asc'])
    .default('name-asc'),
});

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const body = await readValidatedBody(event, schema.parse);
  const db = await getDatabase();

  const collection = db.collection<Category>('categories');

  const baseSlug = generateCategorySlug(body.name);

  if (!baseSlug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El nombre no permite generar un slug válido.',
    });
  }

  let slug = baseSlug;
  let suffix = 2;

  while (await collection.findOne({ slug })) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  const lastCategory = await collection
    .find({})
    .sort({ sortOrder: -1 })
    .limit(1)
    .next();

  const category: Category = {
    _id: new ObjectId(),
    name: body.name,
    slug,
    isActive: true,
    sortOrder: (lastCategory?.sortOrder ?? 0) + 1,
    sortMode: body.sortMode,
  };

  await collection.insertOne(category);

  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    sortMode: category.sortMode,
  };
});
