import type { OrderDocument } from '../../models/order';
import type { OrderTrackingResponse } from '../../../shared/types/order';

import { getDatabase } from '../../utils/mongodb';

function formatOrderNumber(orderNumber: number | string): string {
  return typeof orderNumber === 'number'
    ? `#${String(orderNumber).padStart(4, '0')}`
    : orderNumber;
}

export default defineEventHandler(
  async (event): Promise<OrderTrackingResponse> => {
    const publicId = getRouterParam(event, 'id');

    if (!publicId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Identificador de pedido inválido.',
      });
    }

    const db = await getDatabase();

    const order = await db.collection<OrderDocument>('orders').findOne(
      { publicId },
      {
        projection: {
          _id: 0,
          publicId: 1,
          orderNumber: 1,
          status: 1,
          fulfillment: 1,
          payment: 1,
          items: 1,
          subtotal: 1,
          deliveryFee: 1,
          total: 1,
          rejectedReason: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    );

    if (!order) {
      throw createError({
        statusCode: 404,
        statusMessage: 'No encontramos el pedido solicitado.',
      });
    }

    return {
      id: order.publicId,
      orderNumber: formatOrderNumber(order.orderNumber),
      status: order.status,
      fulfillment: {
        type: order.fulfillment.type,
      },
      payment: order.payment ?? null,
      items: order.items,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      total: order.total,
      ...(order.rejectedReason ? { rejectedReason: order.rejectedReason } : {}),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  },
);
