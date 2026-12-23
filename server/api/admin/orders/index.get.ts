import type { Filter } from 'mongodb';

import type { OrderDocument } from '../../../models/order';
import type {
  AdminOrdersResponse,
  Order,
  OrderStatus,
} from '../../../../shared/types/order';

import { getDatabase } from '../../../utils/mongodb';
import { requireAdmin } from '../../../utils/admin-auth';

const validStatuses: OrderStatus[] = [
  'pending',
  'accepted',
  'ready',
  'rejected',
  'completed',
];

export default defineEventHandler(
  async (event): Promise<AdminOrdersResponse> => {
    await requireAdmin(event);

    const query = getQuery(event);
    const status = query.status;

    const filter: Filter<OrderDocument> = {};

    if (typeof status === 'string' && status !== 'all') {
      if (!validStatuses.includes(status as OrderStatus)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Filtro de estado inválido.',
        });
      }

      filter.status = status as OrderStatus;
    }

    const db = await getDatabase();

    const orders = await db
      .collection<OrderDocument>('orders')
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return {
      orders: orders.map(
        (order): Order => ({
          id: order.publicId,
          orderNumber:
            typeof order.orderNumber === 'number'
              ? `#${String(order.orderNumber).padStart(4, '0')}`
              : order.orderNumber,
          customer: order.customer,
          fulfillment: order.fulfillment,
          payment: order.payment ?? null,
          items: order.items,
          subtotal: order.subtotal,
          deliveryFee: order.deliveryFee,
          total: order.total,
          ...(order.notes ? { notes: order.notes } : {}),
          status: order.status,
          ...(order.rejectedReason
            ? { rejectedReason: order.rejectedReason }
            : {}),
          createdAt: order.createdAt.toISOString(),
          updatedAt: order.updatedAt.toISOString(),
        }),
      ),
    };
  },
);
