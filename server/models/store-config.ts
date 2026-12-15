import type { StoreConfig } from '../../shared/types/store-config';

export interface StoreConfigDocument extends StoreConfig {
  _id: 'store';
  updatedAt: Date;
}
