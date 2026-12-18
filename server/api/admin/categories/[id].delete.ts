import { ObjectId } from 'mongodb';

import type { Category } from '../../../models/category';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const id = getRouterParam(event, 'id');

  if (!id || !/^[a-f\d]{24}$/i.test(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'ID de categoría inválido.',
    });
  }

  const db = await getDatabase();
  const categoryId = new ObjectId(id);

  const categories = db.collection<Category>('categories');

  const category = await categories.findOne({
    _id: categoryId,
  });

  if (!category) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Categoría no encontrada.',
    });
  }

  const productsCount = await db
    .collection('products')
    .countDocuments({ categoryId });

  if (productsCount > 0) {
    throw createError({
      statusCode: 409,
      statusMessage:
        'No se puede eliminar esta categoría porque tiene productos asociados.',
    });
  }

  await categories.deleteOne({ _id: categoryId });

  return { success: true };
});
