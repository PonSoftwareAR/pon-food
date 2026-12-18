import { ObjectId } from 'mongodb';
import { z } from 'zod';

import type { Category } from '../../../models/category';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';
import { generateCategorySlug } from '../../../utils/category';

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  isActive: z.boolean(),
  sortMode: z
    .enum(['manual', 'price-asc', 'price-desc', 'name-asc'])
    .optional(),
});

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const id = getRouterParam(event, 'id');

  if (!id || !/^[a-f\d]{24}$/i.test(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'ID de categoría inválido.',
    });
  }

  const body = await readValidatedBody(event, schema.parse);
  const db = await getDatabase();

  const collection = db.collection<Category>('categories');
  const categoryId = new ObjectId(id);

  const existingCategory = await collection.findOne({
    _id: categoryId,
  });

  if (!existingCategory) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Categoría no encontrada.',
    });
  }

  const slug = generateCategorySlug(body.name);

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El nombre no permite generar un slug válido.',
    });
  }

  const slugConflict = await collection.findOne({
    slug,
    _id: { $ne: categoryId },
  });

  if (slugConflict) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Ya existe una categoría con ese nombre.',
    });
  }

  const sortMode = body.sortMode ?? existingCategory.sortMode ?? 'name-asc';

  await collection.updateOne(
    { _id: categoryId },
    {
      $set: {
        name: body.name,
        slug,
        isActive: body.isActive,
        sortMode,
      },
    },
  );

  return {
    id,
    name: body.name,
    slug,
    isActive: body.isActive,
    sortOrder: existingCategory.sortOrder,
    sortMode,
  };
});
