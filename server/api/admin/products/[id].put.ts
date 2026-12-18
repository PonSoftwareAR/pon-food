import { ObjectId } from 'mongodb';
import { z } from 'zod';

import type { Category } from '../../../models/category';
import type { Product } from '../../../models/product';
import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

const optionSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  price: z.number().finite().min(0),
  isAvailable: z.boolean(),
});

const optionGroupSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().min(1).max(100),
    type: z.enum(['addon', 'side-dish']),
    required: z.boolean(),
    minSelections: z.number().int().min(0),
    maxSelections: z.number().int().min(0),
    options: z.array(optionSchema),
  })
  .refine((group) => group.minSelections <= group.maxSelections, {
    message: 'La selección mínima no puede superar la máxima.',
    path: ['minSelections'],
  });

const schema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000).default(''),
  price: z.number().finite().min(0),
  image: z.string().url().optional(),
  imageFileId: z.string().min(1).optional(),
  categoryId: z.string().regex(/^[a-f\d]{24}$/i),
  isAvailable: z.boolean(),
  isActive: z.boolean(),
  optionGroups: z.array(optionGroupSchema).default([]),
});

function generateProductSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const id = getRouterParam(event, 'id');

  if (!id || !/^[a-f\d]{24}$/i.test(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El ID del producto no es válido.',
    });
  }

  const body = await readValidatedBody(event, schema.parse);

  const db = await getDatabase();
  const collection = db.collection<Product>('products');

  const productId = new ObjectId(id);

  const existingProduct = await collection.findOne({
    _id: productId,
  });

  if (!existingProduct) {
    throw createError({
      statusCode: 404,
      statusMessage: 'El producto no existe.',
    });
  }

  const categoryId = new ObjectId(body.categoryId);

  const category = await db.collection<Category>('categories').findOne({
    _id: categoryId,
  });

  if (!category) {
    throw createError({
      statusCode: 400,
      statusMessage: 'La categoría seleccionada no existe.',
    });
  }

  const baseSlug = generateProductSlug(body.name);

  if (!baseSlug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El nombre no permite generar un slug válido.',
    });
  }

  let slug = baseSlug;
  let suffix = 2;

  while (
    await collection.findOne({
      slug,
      _id: { $ne: productId },
    })
  ) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  const updateFields: Partial<Product> = {
    name: body.name,
    slug,
    description: body.description,
    price: body.price,
    categoryId,
    isAvailable: body.isAvailable,
    isActive: body.isActive,
    optionGroups: body.optionGroups,
  };

  if (body.image) {
    updateFields.image = body.image;
  }

  if (body.imageFileId) {
    updateFields.imageFileId = body.imageFileId;
  }

  await collection.updateOne(
    { _id: productId },
    {
      $set: updateFields,
      $unset: {
        ...(!body.image ? { image: '' } : {}),
        ...(!body.imageFileId ? { imageFileId: '' } : {}),
      },
    },
  );

  const updatedProduct = await collection.findOne({
    _id: productId,
  });

  if (!updatedProduct) {
    throw createError({
      statusCode: 500,
      statusMessage: 'No se pudo recuperar el producto actualizado.',
    });
  }

  const { _id, categoryId: updatedCategoryId, ...product } = updatedProduct;

  return {
    id: _id.toString(),
    ...product,
    categoryId: updatedCategoryId.toString(),
  };
});
