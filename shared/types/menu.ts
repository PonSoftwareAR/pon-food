import type { Product } from './product';

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  products: Product[];
}

export interface MenuResponse {
  categories: MenuCategory[];
}
