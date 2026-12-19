import { ObjectId } from 'mongodb';
import { z } from 'zod';

import type { Product } from '../../../models/product';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

const schema = z
  .object({
    categoryId: z.string().regex(/^[a-f\d]{24}$/i),
    productIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
  })
  .refine((data) => new Set(data.productIds).size === data.productIds.length, {
    message: 'La lista contiene productos duplicados.',
    path: ['productIds'],
  });

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const body = await readValidatedBody(event, schema.parse);

  const db = await getDatabase();
  const collection = db.collection<Product>('products');

  const categoryId = new ObjectId(body.categoryId);
  const productObjectIds = body.productIds.map((id) => new ObjectId(id));

  // Verificamos que todos los productos pertenezcan a la categoría.
  const products = await collection
    .find({
      _id: { $in: productObjectIds },
      categoryId,
    })
    .toArray();

  if (products.length !== body.productIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'Uno o más productos no pertenecen a la categoría indicada.',
    });
  }

  // Actualizamos el orden según la posición recibida.
  const operations = productObjectIds.map((productId, index) => ({
    updateOne: {
      filter: {
        _id: productId,
        categoryId,
      },
      update: {
        $set: {
          sortOrder: index + 1,
        },
      },
    },
  }));

  await collection.bulkWrite(operations);

  return {
    success: true,
    message: 'Orden de productos actualizado correctamente.',
    categoryId: body.categoryId,
    productIds: body.productIds,
  };
});
