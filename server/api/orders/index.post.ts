import { ObjectId } from 'mongodb';
import { randomUUID } from 'node:crypto';
import type { Filter } from 'mongodb';

import type { Product } from '../../models/product';
import type { OrderDocument } from '../../models/order';
import type {
  CreateOrderInput,
  OrderItem,
  PaymentMethod,
} from '../../../shared/types/order';

import { getDatabase } from '../../utils/mongodb';
import { getStoreConfigDocument } from '../../utils/store-config';
import { getStoreOpeningStatus } from '../../../shared/utils/store-opening';

function validationError(message: string): never {
  throw createError({
    statusCode: 400,
    statusMessage: message,
  });
}

export default defineEventHandler(async (event) => {
  const body = await readBody<CreateOrderInput>(event);

  // 1. Validar estructura general.
  if (!body || typeof body !== 'object') {
    validationError('Datos del pedido inválidos.');
  }

  if (
    !body.customer ||
    typeof body.customer.name !== 'string' ||
    typeof body.customer.phone !== 'string'
  ) {
    validationError('Completá tus datos personales.');
  }

  const customerName = body.customer.name.trim();
  const customerPhone = body.customer.phone.trim();

  if (customerName.length < 2 || customerName.length > 100) {
    validationError('El nombre debe tener entre 2 y 100 caracteres.');
  }

  const phoneDigits = customerPhone.replace(/\D/g, '');

  if (phoneDigits.length < 8 || phoneDigits.length > 15) {
    validationError('Ingresá un teléfono válido.');
  }

  if (
    !body.fulfillment ||
    !['delivery', 'pickup'].includes(body.fulfillment.type)
  ) {
    validationError('Seleccioná una modalidad de entrega válida.');
  }

  const fulfillmentType = body.fulfillment.type;

  if (
    body.fulfillment.address !== undefined &&
    typeof body.fulfillment.address !== 'string'
  ) {
    validationError('La dirección de entrega no es válida.');
  }

  if (body.notes !== undefined && typeof body.notes !== 'string') {
    validationError('Las observaciones no son válidas.');
  }

  const address = body.fulfillment.address?.trim();

  if (
    fulfillmentType === 'delivery' &&
    (!address || address.length < 5 || address.length > 200)
  ) {
    validationError('Ingresá una dirección de entrega válida.');
  }

  const notes = body.notes?.trim();

  if (notes && notes.length > 500) {
    validationError('Las observaciones no pueden superar los 500 caracteres.');
  }

  // 2. Validar método de pago.
  const paymentMethod = body.paymentMethod;

  if (!['cash', 'bank-transfer'].includes(paymentMethod)) {
    validationError('Seleccioná un método de pago válido.');
  }

  const cashReceivedAmount = body.cashReceivedAmount;

  if (
    cashReceivedAmount !== undefined &&
    (paymentMethod !== 'cash' ||
      typeof cashReceivedAmount !== 'number' ||
      !Number.isSafeInteger(cashReceivedAmount) ||
      cashReceivedAmount <= 0)
  ) {
    validationError(
      'El importe indicado para el pago en efectivo no es válido.',
    );
  }

  // 3. Validar líneas del carrito.
  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    body.items.length > 50
  ) {
    validationError('El pedido no contiene productos válidos.');
  }

  for (const item of body.items) {
    if (
      !item ||
      typeof item.productSlug !== 'string' ||
      !item.productSlug.trim() ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99 ||
      !Array.isArray(item.options)
    ) {
      validationError('Hay productos con información inválida.');
    }

    for (const option of item.options) {
      if (
        !option ||
        typeof option.groupId !== 'string' ||
        typeof option.optionId !== 'string'
      ) {
        validationError('Hay opciones de productos inválidas.');
      }
    }
  }

  // 4. Consultar configuración actual del local.
  const storeConfig = await getStoreConfigDocument();

  const openingStatus = getStoreOpeningStatus(storeConfig);

  if (!openingStatus.isOpen) {
    throw createError({
      statusCode: 409,
      statusMessage: 'El local está cerrado y no está recibiendo pedidos.',
    });
  }

  if (
    fulfillmentType === 'delivery' &&
    !storeConfig.ordering.delivery.enabled
  ) {
    throw createError({
      statusCode: 409,
      statusMessage: 'El delivery no está disponible.',
    });
  }

  if (fulfillmentType === 'pickup' && !storeConfig.ordering.pickup.enabled) {
    throw createError({
      statusCode: 409,
      statusMessage: 'El retiro en el local no está disponible.',
    });
  }

  if (paymentMethod === 'cash' && !storeConfig.paymentMethods.cash) {
    throw createError({
      statusCode: 409,
      statusMessage: 'El pago en efectivo no está disponible.',
    });
  }

  if (
    paymentMethod === 'bank-transfer' &&
    !storeConfig.paymentMethods.bankTransfer.enabled
  ) {
    throw createError({
      statusCode: 409,
      statusMessage: 'La transferencia bancaria no está disponible.',
    });
  }

  // 5. Consultar los productos en MongoDB.
  const db = await getDatabase();

  const slugs = [...new Set(body.items.map((item) => item.productSlug.trim()))];

  const filter: Filter<Product> = {
    slug: { $in: slugs },
    isActive: true,
  };

  const products = await db
    .collection<Product>('products')
    .find(filter)
    .toArray();

  const productsBySlug = new Map(
    products.map((product) => [product.slug, product]),
  );

  if (productsBySlug.size !== slugs.length) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Uno o más productos ya no están disponibles.',
    });
  }

  // 6. Validar opciones y calcular los importes.
  const orderItems: OrderItem[] = body.items.map((item) => {
    const product = productsBySlug.get(item.productSlug.trim());

    if (!product || !product.isAvailable) {
      throw createError({
        statusCode: 409,
        statusMessage: `El producto "${item.productSlug}" no está disponible.`,
      });
    }

    const validGroupIds = new Set(
      product.optionGroups.map((group) => group.id),
    );

    for (const option of item.options) {
      if (!validGroupIds.has(option.groupId)) {
        validationError('Una opción no pertenece al producto seleccionado.');
      }
    }

    const selectedOptions = product.optionGroups.flatMap((group) => {
      const groupSelections = item.options.filter(
        (option) => option.groupId === group.id,
      );

      const selectedIds = groupSelections.map((option) => option.optionId);

      if (new Set(selectedIds).size !== selectedIds.length) {
        validationError('No se puede seleccionar dos veces la misma opción.');
      }

      const minimum = group.required
        ? Math.max(1, group.minSelections)
        : group.minSelections;

      if (
        selectedIds.length < minimum ||
        selectedIds.length > group.maxSelections
      ) {
        validationError(`La selección del grupo "${group.name}" no es válida.`);
      }

      return selectedIds.map((optionId) => {
        const option = group.options.find((item) => item.id === optionId);

        if (!option || !option.isAvailable) {
          throw createError({
            statusCode: 409,
            statusMessage: `Una opción de "${product.name}" ya no está disponible.`,
          });
        }

        return {
          groupId: group.id,
          groupName: group.name,
          optionId: option.id,
          name: option.name,
          price: option.price,
          type: group.type,
        };
      });
    });

    if (!Number.isFinite(product.price) || product.price < 0) {
      throw createError({
        statusCode: 500,
        statusMessage: 'El precio de un producto no es válido.',
      });
    }

    const basePrice = product.price;

    const optionsPrice = selectedOptions.reduce(
      (total, option) => total + option.price,
      0,
    );

    const unitPrice = basePrice + optionsPrice;
    const subtotal = unitPrice * item.quantity;

    return {
      productId: product._id.toString(),
      productSlug: product.slug,
      productName: product.name,
      productDescription: product.description,
      ...(product.image ? { productImage: product.image } : {}),
      basePrice,
      selectedOptions,
      unitPrice,
      quantity: item.quantity,
      subtotal,
    };
  });

  // 7. Calcular totales desde el servidor.
  const subtotal = orderItems.reduce((total, item) => total + item.subtotal, 0);

  const deliveryFee =
    fulfillmentType === 'delivery' ? storeConfig.ordering.delivery.fee : 0;

  if (!Number.isSafeInteger(deliveryFee) || deliveryFee < 0) {
    throw createError({
      statusCode: 500,
      statusMessage: 'El costo de envío configurado no es válido.',
    });
  }

  const total = subtotal + deliveryFee;

  if (!Number.isSafeInteger(total)) {
    throw createError({
      statusCode: 500,
      statusMessage: 'El total del pedido no es válido.',
    });
  }

  if (cashReceivedAmount !== undefined && cashReceivedAmount < total) {
    validationError(
      'El importe indicado para el pago en efectivo no puede ser inferior al total del pedido.',
    );
  }

  // 8. Generar número de pedido.
  const counter = await db
    .collection<{ _id: string; sequence: number }>('counters')
    .findOneAndUpdate(
      { _id: 'orders' },
      { $inc: { sequence: 1 } },
      {
        upsert: true,
        returnDocument: 'after',
      },
    );

  if (!counter) {
    throw createError({
      statusCode: 500,
      statusMessage: 'No pudimos generar el número de pedido.',
    });
  }

  const orderNumber = counter.sequence;

  // 9. Construir y guardar el pedido.
  const now = new Date();
  const orderId = new ObjectId();
  const publicId = randomUUID();

  const payment = {
    method: paymentMethod as PaymentMethod,
    status:
      paymentMethod === 'cash'
        ? ('pending' as const)
        : ('awaiting-verification' as const),
    ...(cashReceivedAmount !== undefined ? { cashReceivedAmount } : {}),
  };

  const order: OrderDocument = {
    _id: orderId,
    publicId,
    orderNumber,

    customer: {
      name: customerName,
      phone: customerPhone,
    },

    fulfillment: {
      type: fulfillmentType,
      ...(fulfillmentType === 'delivery' ? { address } : {}),
    },

    payment,

    items: orderItems,
    subtotal,
    deliveryFee,
    total,

    ...(notes ? { notes } : {}),

    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  await db.collection<OrderDocument>('orders').insertOne(order);

  // 10. Respuesta para el checkout.
  return {
    id: publicId,
    orderNumber: `#${String(orderNumber).padStart(4, '0')}`,
    total,
  };
});
