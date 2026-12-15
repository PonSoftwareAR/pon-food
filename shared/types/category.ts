export type ProductSortMode =
  | 'manual'
  | 'price-asc'
  | 'price-desc'
  | 'name-asc';

export interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
  sortMode: ProductSortMode;
}

export interface CreateCategoryInput {
  name: string;
  sortMode?: ProductSortMode;
}

export interface UpdateCategoryInput {
  name: string;
  isActive: boolean;
  sortMode?: ProductSortMode;
}

export interface ReorderCategoriesInput {
  categoryIds: string[];
}
