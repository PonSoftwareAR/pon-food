import { ObjectId } from 'mongodb';
import { z } from 'zod';

import type { Category } from '../../../models/category';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

const schema = z.object({
  categoryIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)),
});

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const body = await readValidatedBody(event, schema.parse);

  if (new Set(body.categoryIds).size !== body.categoryIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'La lista contiene categorías duplicadas.',
    });
  }

  const db = await getDatabase();
  const collection = db.collection<Category>('categories');

  const categoryIds = body.categoryIds.map((id) => new ObjectId(id));

  const existingCategories = await collection
    .find({}, { projection: { _id: 1 } })
    .toArray();

  const existingIds = new Set(
    existingCategories.map((category) => category._id.toString()),
  );

  const receivedIds = new Set(body.categoryIds);

  // Verificar que se hayan enviado todas las categorías existentes.
  if (
    existingIds.size !== receivedIds.size ||
    [...existingIds].some((id) => !receivedIds.has(id))
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'La lista de categorías no coincide con las existentes.',
    });
  }

  if (categoryIds.length > 0) {
    await collection.bulkWrite(
      categoryIds.map((id, index) => ({
        updateOne: {
          filter: { _id: id },
          update: {
            $set: { sortOrder: index + 1 },
          },
        },
      })),
    );
  }

  return { success: true };
});
