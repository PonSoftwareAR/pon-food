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
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  image?: string;
  imageFileId?: string;
  categoryId: string;
  isAvailable: boolean;
  isActive: boolean;
  sortOrder: number;
  optionGroups: ProductOptionGroup[];
}

export interface CreateProductInput {
  name: string;
  description: string;
  price: number;
  image?: string;
  imageFileId?: string;
  categoryId: string;
  optionGroups: ProductOptionGroup[];
}

export interface UpdateProductInput extends CreateProductInput {
  isAvailable: boolean;
  isActive: boolean;
}

export interface ReorderProductsInput {
  categoryId: string;
  productIds: string[];
}
