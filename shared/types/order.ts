export type FulfillmentType = 'delivery' | 'pickup';

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'ready'
  | 'rejected'
  | 'completed';

export type PaymentMethod = 'cash' | 'bank-transfer';

export type PaymentStatus = 'pending' | 'awaiting-verification' | 'verified';

export interface OrderPayment {
  method: PaymentMethod;
  status: PaymentStatus;
  cashReceivedAmount?: number;
}

export interface CreateOrderItemInput {
  productSlug: string;
  quantity: number;
  options: {
    groupId: string;
    optionId: string;
  }[];
}

export interface CreateOrderInput {
  customer: {
    name: string;
    phone: string;
  };

  fulfillment: {
    type: FulfillmentType;
    address?: string;
  };

  paymentMethod: PaymentMethod;
  cashReceivedAmount?: number;

  notes?: string;
  items: CreateOrderItemInput[];
}

export interface OrderItemOption {
  groupId: string;
  groupName: string;
  optionId: string;
  name: string;
  price: number;
  type: 'addon' | 'side-dish';
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  productDescription: string;
  productImage?: string;
  basePrice: number;
  selectedOptions: OrderItemOption[];
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;

  customer: {
    name: string;
    phone: string;
  };

  fulfillment: {
    type: FulfillmentType;
    address?: string;
  };

  payment: OrderPayment;

  items: OrderItem[];

  subtotal: number;
  deliveryFee: number;
  total: number;

  notes?: string;
  status: OrderStatus;

  rejectedReason?: string;

  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderResponse {
  id: string;
  orderNumber: string;
  total: number;
}

export interface OrderTrackingResponse {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  fulfillment: {
    type: FulfillmentType;
  };
  payment: OrderPayment;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  rejectedReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrdersResponse {
  orders: Order[];
}

export interface UpdateOrderStatusInput {
  status: OrderStatus;
  rejectedReason?: string;
}
