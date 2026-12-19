import { ObjectId } from 'mongodb';

import type { Product } from '../../../models/product';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const id = getRouterParam(event, 'id');

  if (!id || !/^[a-f\d]{24}$/i.test(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El ID del producto no es válido.',
    });
  }

  const db = await getDatabase();
  const collection = db.collection<Product>('products');

  const productId = new ObjectId(id);

  const product = await collection.findOne({
    _id: productId,
  });

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'El producto no existe.',
    });
  }

  await collection.deleteOne({
    _id: productId,
  });

  return {
    success: true,
    message: 'Producto eliminado correctamente.',
    id,
  };
});
