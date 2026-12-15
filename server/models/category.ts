import type { ObjectId } from 'mongodb';
import type { ProductSortMode } from '../../shared/types/category';

export interface Category {
  _id: ObjectId;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
  sortMode: ProductSortMode;
}

export type CreateCategoryInput = Pick<Category, 'name' | 'slug' | 'sortMode'>;
