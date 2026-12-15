import type { Collection } from 'mongodb';

import type { StoreConfig } from '../../shared/types/store-config';
import type { StoreConfigDocument } from '../models/store-config';

import { getDatabase } from './mongodb';

const DEFAULT_STORE_CONFIG: StoreConfig = {
  name: 'Bodegón Demo',
  logoUrl: '',
  phone: '',
  address: '',

  opening: {
    mode: 'manual',
    manualStatus: 'closed',

    schedule: {
      monday: { enabled: false, periods: [] },
      tuesday: { enabled: false, periods: [] },
      wednesday: { enabled: false, periods: [] },
      thursday: { enabled: false, periods: [] },
      friday: { enabled: false, periods: [] },
      saturday: { enabled: false, periods: [] },
      sunday: { enabled: false, periods: [] },
    },
  },

  ordering: {
    delivery: {
      enabled: true,
      fee: 1500,
    },
    pickup: {
      enabled: true,
    },
  },

  paymentMethods: {
    cash: true,
    bankTransfer: {
      enabled: false,
      alias: '',
    },
    mercadoPago: false,
  },
};

async function getStoreConfigCollection(): Promise<
  Collection<StoreConfigDocument>
> {
  const db = await getDatabase();

  return db.collection<StoreConfigDocument>('store_config');
}

export async function getStoreConfigDocument(): Promise<StoreConfigDocument> {
  const collection = await getStoreConfigCollection();

  await collection.updateOne(
    { _id: 'store' },
    {
      $setOnInsert: {
        ...DEFAULT_STORE_CONFIG,
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );

  const config = await collection.findOne({ _id: 'store' });

  if (!config) {
    throw createError({
      statusCode: 500,
      statusMessage: 'No se pudo obtener la configuración del local.',
    });
  }

  return config;
}
