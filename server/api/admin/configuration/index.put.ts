import { z } from 'zod';

import type { StoreConfig } from '~~/shared/types/store-config';
import type { StoreConfigDocument } from '../../../models/store-config';

import { requireAdmin } from '../../../utils/admin-auth';
import { getDatabase } from '../../../utils/mongodb';

const timeSchema = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    'Formato de horario inválido. Usar HH:mm.',
  );

const openingPeriodSchema = z.object({
  open: timeSchema,
  close: timeSchema,
});

const dayScheduleSchema = z.object({
  enabled: z.boolean(),
  periods: z.array(openingPeriodSchema),
});

const configSchema = z.object({
  name: z.string().trim().min(1).max(100),
  logoUrl: z.string().max(2048),
  phone: z.string().max(30),
  address: z.string().max(200),

  opening: z.object({
    mode: z.enum(['automatic', 'manual']),
    manualStatus: z.enum(['open', 'closed']),

    schedule: z.object({
      monday: dayScheduleSchema,
      tuesday: dayScheduleSchema,
      wednesday: dayScheduleSchema,
      thursday: dayScheduleSchema,
      friday: dayScheduleSchema,
      saturday: dayScheduleSchema,
      sunday: dayScheduleSchema,
    }),
  }),

  ordering: z
    .object({
      delivery: z.object({
        enabled: z.boolean(),
        fee: z.number().min(0),
      }),
      pickup: z.object({
        enabled: z.boolean(),
      }),
    })
    .refine(
      (ordering) => ordering.delivery.enabled || ordering.pickup.enabled,
      'Debe estar habilitada al menos una modalidad de pedido.',
    ),

  paymentMethods: z.object({
    cash: z.boolean(),
    bankTransfer: z
      .object({
        enabled: z.boolean(),
        alias: z.string().max(100),
      })
      .refine(
        (value) => !value.enabled || value.alias.trim().length > 0,
        'El alias es obligatorio cuando las transferencias están habilitadas.',
      ),
    mercadoPago: z.boolean(),
  }),
});

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const body = await readBody(event);
  const result = configSchema.safeParse(body);

  if (!result.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'La configuración contiene datos inválidos.',
      data: result.error.flatten(),
    });
  }

  const config: StoreConfig = result.data;
  const updatedAt = new Date();

  const db = await getDatabase();
  const collection = db.collection<StoreConfigDocument>('store_config');

  await collection.updateOne(
    { _id: 'store' },
    {
      $set: {
        ...config,
        updatedAt,
      },
    },
    { upsert: true },
  );

  return {
    config,
    updatedAt,
  };
});
