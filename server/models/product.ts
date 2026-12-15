import type { ObjectId } from 'mongodb';

export type ProductOptionType = 'addon' | 'side-dish';

export interface ProductOption {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  type: ProductOptionType;
  required: boolean;
  minSelections: number;
  maxSelections: number;
  options: ProductOption[];
}

export interface Product {
  _id: ObjectId;
  name: string;
  slug: string;
  description: string;
  price: number;
  image?: string;
  imageFileId?: string;
  categoryId: ObjectId;
  isAvailable: boolean;
  isActive: boolean;
  sortOrder: number;
  optionGroups: ProductOptionGroup[];
}

export type CreateProductInput = Omit<Product, '_id'>;
