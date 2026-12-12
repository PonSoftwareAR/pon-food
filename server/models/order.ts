import type { ObjectId } from 'mongodb';
import type {
  FulfillmentType,
  OrderItem,
  OrderStatus,
} from '../../shared/types/order';

export interface OrderDocument {
  _id: ObjectId;
  publicId: string;
  orderNumber: number;

  customer: {
    name: string;
    phone: string;
  };

  fulfillment: {
    type: FulfillmentType;
    address?: string;
  };

  items: OrderItem[];

  subtotal: number;
  deliveryFee: number;
  total: number;

  notes?: string;
  status: OrderStatus;

  rejectedReason?: string;

  createdAt: Date;
  updatedAt: Date;
}
