import type { ObjectId } from 'mongodb';

export interface Category {
  _id: ObjectId;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
}

export type CreateCategoryInput = Pick<Category, 'name' | 'slug'>;
