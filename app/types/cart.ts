import type { ProductOptionType } from '~~/shared/types/product';
export type { ProductOptionType };

export interface CartProduct {
  name: string;
  description: string;
  price: number;
  image?: string;
  slug: string;
}

export interface SelectedOption {
  groupId: string;
  optionId: string;
  name: string;
  price: number;
  type: ProductOptionType;
}

export interface CartItem {
  id: string;
  product: CartProduct;
  selectedOptions: SelectedOption[];
  unitPrice: number;
  quantity: number;
}

export interface PersistedCart {
  items: CartItem[];
  expiresAt: number;
}
