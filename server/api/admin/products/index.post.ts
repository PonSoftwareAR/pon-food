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

  const body = await readValidatedBody(event, schema.parse);
  const db = await getDatabase();

  const categoryId = new ObjectId(body.categoryId);

  const category = await db
    .collection<Category>('categories')
    .findOne({ _id: categoryId });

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

  const collection = db.collection<Product>('products');

  let slug = baseSlug;
  let suffix = 2;

  while (await collection.findOne({ slug })) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  const lastProduct = await collection
    .find({ categoryId })
    .sort({ sortOrder: -1 })
    .limit(1)
    .next();

  const product: Product = {
    _id: new ObjectId(),
    name: body.name,
    slug,
    description: body.description,
    price: body.price,
    ...(body.image ? { image: body.image } : {}),
    ...(body.imageFileId ? { imageFileId: body.imageFileId } : {}),
    categoryId,
    isAvailable: true,
    isActive: true,
    sortOrder: (lastProduct?.sortOrder ?? 0) + 1,
    optionGroups: body.optionGroups,
  };

  await collection.insertOne(product);

  return {
    id: product._id.toString(),
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    image: product.image,
    imageFileId: product.imageFileId,
    categoryId: product.categoryId.toString(),
    isAvailable: product.isAvailable,
    isActive: product.isActive,
    sortOrder: product.sortOrder,
    optionGroups: product.optionGroups,
  };
});
