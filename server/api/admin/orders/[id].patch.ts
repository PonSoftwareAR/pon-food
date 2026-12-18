import { z } from 'zod';

import type { OrderDocument } from '../../../models/order';
import type { Order, OrderStatus } from '../../../../shared/types/order';

import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

const updateSchema = z.object({
  status: z.enum(['pending', 'accepted', 'ready', 'rejected', 'completed']),
  rejectedReason: z.string().trim().max(500).optional(),
});

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['accepted', 'rejected'],
  accepted: ['ready', 'rejected'],
  ready: ['completed'],
  rejected: [],
  completed: [],
};

function toAdminOrder(order: OrderDocument): Order {
  return {
    id: order.publicId,
    orderNumber: `#${String(order.orderNumber).padStart(4, '0')}`,
    customer: order.customer,
    fulfillment: order.fulfillment,
    items: order.items,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    ...(order.notes ? { notes: order.notes } : {}),
    status: order.status,
    ...(order.rejectedReason ? { rejectedReason: order.rejectedReason } : {}),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export default defineEventHandler(async (event): Promise<Order> => {
  await requireAdmin(event);

  const publicId = getRouterParam(event, 'id');

  if (!publicId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Identificador de pedido inválido.',
    });
  }

  const body = await readBody(event);
  const validation = updateSchema.safeParse(body);

  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Datos de actualización inválidos.',
    });
  }

  const { status, rejectedReason } = validation.data;

  if (status === 'rejected' && !rejectedReason) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Ingresá el motivo del rechazo.',
    });
  }

  const db = await getDatabase();
  const collection = db.collection<OrderDocument>('orders');

  const order = await collection.findOne({ publicId });

  if (!order) {
    throw createError({
      statusCode: 404,
      statusMessage: 'No encontramos el pedido.',
    });
  }

  if (!allowedTransitions[order.status].includes(status)) {
    throw createError({
      statusCode: 409,
      statusMessage: 'No se puede realizar ese cambio de estado.',
    });
  }

  const now = new Date();

  const update = await collection.updateOne(
    {
      publicId,
      status: order.status,
    },
    {
      $set: {
        status,
        updatedAt: now,
        ...(status === 'rejected'
          ? { rejectedReason: rejectedReason!.trim() }
          : {}),
      },
    },
  );

  if (update.modifiedCount !== 1) {
    throw createError({
      statusCode: 409,
      statusMessage:
        'El pedido cambió mientras intentabas actualizarlo. Actualizá la lista.',
    });
  }

  const updatedOrder = await collection.findOne({ publicId });

  if (!updatedOrder) {
    throw createError({
      statusCode: 500,
      statusMessage: 'No pudimos recuperar el pedido actualizado.',
    });
  }

  return toAdminOrder(updatedOrder);
});
