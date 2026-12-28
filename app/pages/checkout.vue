<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bike,
  Check,
  CheckCircle2,
  CreditCard,
  Landmark,
  LoaderCircle,
  MapPin,
  MessageSquare,
  Phone,
  ShoppingBag,
  Store,
  User,
} from 'lucide-vue-next';

import type {
  CreateOrderInput,
  CreateOrderResponse,
  FulfillmentType,
  PaymentMethod,
} from '~~/shared/types/order';

definePageMeta({
  layout: 'checkout',
});

const cart = useCartStore();

const runtimeConfig = useRuntimeConfig();

const activeOrderStorageKey = `pon-food-${runtimeConfig.public.storeId}-active-order`;

const { config: storeConfig, pending: settingsPending } =
  await useStoreSettings();

const isSubmitting = ref(false);
const submitError = ref('');
const orderConfirmation = ref<CreateOrderResponse | null>(null);

// Customer data
const customerName = ref('');
const customerPhone = ref('');
const customerAddress = ref('');
const customerNotes = ref('');

// Fulfillment
const availableDelivery = computed(
  () => storeConfig.value?.ordering.delivery.enabled ?? false,
);

const availablePickup = computed(
  () => storeConfig.value?.ordering.pickup.enabled ?? false,
);

const fulfillmentType = ref<FulfillmentType>('delivery');

watch(
  availableDelivery,
  (delivery) => {
    if (!delivery && availablePickup.value) {
      fulfillmentType.value = 'pickup';
    }
  },
  { immediate: true },
);

// Payment
const availableCash = computed(
  () => storeConfig.value?.paymentMethods.cash ?? false,
);

const availableBankTransfer = computed(
  () => storeConfig.value?.paymentMethods.bankTransfer.enabled ?? false,
);

const availableMercadoPago = computed(
  () => storeConfig.value?.paymentMethods.mercadoPago ?? false,
);

const paymentMethod = ref<PaymentMethod>('cash');
const cashReceivedAmount = ref('');

watch(
  [availableCash, availableBankTransfer],
  ([cash, bankTransfer]) => {
    if (!cash && bankTransfer) {
      paymentMethod.value = 'bank-transfer';
    } else if (cash && !bankTransfer) {
      paymentMethod.value = 'cash';
    }
  },
  { immediate: true },
);

// Prices
const deliveryFee = computed(() =>
  fulfillmentType.value === 'delivery'
    ? (storeConfig.value?.ordering.delivery.fee ?? 0)
    : 0,
);

const total = computed(() => cart.subtotal + deliveryFee.value);

// Helpers
const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);

async function submitOrder() {
  if (
    isSubmitting.value ||
    cart.isEmpty ||
    settingsPending.value ||
    !storeConfig.value
  ) {
    return;
  }

  submitError.value = '';

  if (
    (fulfillmentType.value === 'delivery' && !availableDelivery.value) ||
    (fulfillmentType.value === 'pickup' && !availablePickup.value)
  ) {
    submitError.value = 'La modalidad seleccionada ya no está disponible.';
    return;
  }

  if (
    (paymentMethod.value === 'cash' && !availableCash.value) ||
    (paymentMethod.value === 'bank-transfer' && !availableBankTransfer.value)
  ) {
    submitError.value = 'El método de pago seleccionado no está disponible.';
    return;
  }

  let receivedAmount: number | undefined;

  if (paymentMethod.value === 'cash' && cashReceivedAmount.value) {
    receivedAmount = Number(cashReceivedAmount.value);

    if (!Number.isSafeInteger(receivedAmount) || receivedAmount < total.value) {
      submitError.value =
        'El importe ingresado debe ser un número válido y no puede ser menor al total del pedido.';
      return;
    }
  }

  isSubmitting.value = true;

  const payload: CreateOrderInput = {
    customer: {
      name: customerName.value,
      phone: customerPhone.value,
    },

    fulfillment: {
      type: fulfillmentType.value,
      ...(fulfillmentType.value === 'delivery'
        ? { address: customerAddress.value }
        : {}),
    },

    paymentMethod: paymentMethod.value,

    ...(receivedAmount !== undefined
      ? { cashReceivedAmount: receivedAmount }
      : {}),

    ...(customerNotes.value ? { notes: customerNotes.value } : {}),

    items: cart.items.map((item) => ({
      productSlug: item.product.slug,
      quantity: item.quantity,
      options: item.selectedOptions.map((option) => ({
        groupId: option.groupId,
        optionId: option.optionId,
      })),
    })),
  };

  try {
    const response = await $fetch<CreateOrderResponse>('/api/orders', {
      method: 'POST',
      body: payload,
    });

    // Guardar el último pedido realizado.
    try {
      localStorage.setItem(
        activeOrderStorageKey,
        JSON.stringify({
          orderId: response.id,
          createdAt: Date.now(),
        }),
      );
    } catch (error) {
      console.error('Error al guardar el último pedido:', error);
    }

    cart.clearCart();

    await navigateTo({
      path: '/pedido',
      query: {
        orderId: response.id,
      },
    });
  } catch (error: unknown) {
    const fetchError = error as {
      data?: {
        statusMessage?: string;
      };
      statusMessage?: string;
    };

    submitError.value =
      fetchError.data?.statusMessage ||
      fetchError.statusMessage ||
      'No pudimos registrar tu pedido. Intentá nuevamente.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
    <!-- Header -->
    <div class="mb-6">
      <NuxtLink
        to="/carrito"
        class="mb-4 inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-stone-900"
      >
        <ArrowLeft :size="16" />
        Volver al carrito
      </NuxtLink>

      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Finalizar pedido
      </h1>

      <p class="mt-1 text-sm text-stone-500">
        Completá tus datos para que podamos preparar tu pedido.
      </p>
    </div>

    <!-- Order confirmation -->
    <div
      v-if="orderConfirmation"
      class="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm"
    >
      <CheckCircle2 :size="52" class="mx-auto mb-4 text-green-600" />

      <h2 class="text-xl font-bold text-stone-900">¡Recibimos tu pedido!</h2>

      <p class="mt-2 text-sm text-stone-500">
        Tu pedido fue registrado correctamente.
      </p>

      <div class="mt-6 rounded-xl bg-stone-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-stone-400">
          Número de pedido
        </p>

        <p class="mt-1 text-lg font-bold text-stone-900">
          {{ orderConfirmation.orderNumber }}
        </p>

        <div class="mt-3 border-t border-stone-200 pt-3">
          <p class="text-sm text-stone-500">Total del pedido</p>

          <p class="text-xl font-bold text-stone-900">
            {{ formatPrice(orderConfirmation.total) }}
          </p>
        </div>
      </div>

      <NuxtLink
        to="/"
        class="mt-6 inline-flex items-center justify-center rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700"
      >
        Volver al menú
      </NuxtLink>
    </div>

    <!-- Empty cart -->
    <div
      v-else-if="cart.isEmpty"
      class="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm"
    >
      <ShoppingBag :size="36" class="mx-auto mb-4 text-stone-400" />

      <h2 class="font-semibold text-stone-900">Tu carrito está vacío</h2>

      <p class="mt-2 text-sm text-stone-500">
        Agregá algunos productos antes de continuar.
      </p>

      <NuxtLink
        to="/"
        class="mt-5 inline-flex rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700"
      >
        Ver menú
      </NuxtLink>
    </div>

    <div
      v-else-if="settingsPending"
      class="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm"
    >
      <LoaderCircle
        :size="28"
        class="mx-auto mb-3 animate-spin text-orange-600"
      />
      <p class="text-sm text-stone-500">Cargando configuración del local...</p>
    </div>

    <form v-else class="space-y-5" @submit.prevent="submitOrder">
      <!-- Fulfillment -->
      <section
        class="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div class="mb-4 flex items-center gap-2">
          <MapPin :size="19" class="text-orange-600" />

          <h2 class="font-semibold text-stone-900">
            ¿Cómo querés recibir tu pedido?
          </h2>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <!-- Delivery -->
          <button
            v-if="availableDelivery"
            type="button"
            class="flex items-start gap-3 rounded-xl border p-4 text-left transition"
            :class="
              fulfillmentType === 'delivery'
                ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                : 'border-stone-200 hover:border-stone-300'
            "
            @click="fulfillmentType = 'delivery'"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="
                fulfillmentType === 'delivery'
                  ? 'bg-orange-100 text-orange-600'
                  : 'bg-stone-100 text-stone-500'
              "
            >
              <Bike :size="21" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-stone-900"> Delivery </span>

                <Check
                  v-if="fulfillmentType === 'delivery'"
                  :size="18"
                  class="text-orange-600"
                />
              </div>

              <p class="mt-1 text-xs text-stone-500">
                Te lo llevamos a tu domicilio.
              </p>

              <p
                class="mt-2 text-xs font-semibold"
                :class="
                  storeConfig!.ordering.delivery.fee === 0
                    ? 'text-green-700'
                    : 'text-stone-700'
                "
              >
                {{
                  storeConfig!.ordering.delivery.fee > 0
                    ? formatPrice(storeConfig!.ordering.delivery.fee)
                    : 'Sin costo adicional'
                }}
              </p>
            </div>
          </button>

          <!-- Pickup -->
          <button
            v-if="availablePickup"
            type="button"
            class="flex items-start gap-3 rounded-xl border p-4 text-left transition"
            :class="
              fulfillmentType === 'pickup'
                ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                : 'border-stone-200 hover:border-stone-300'
            "
            @click="fulfillmentType = 'pickup'"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="
                fulfillmentType === 'pickup'
                  ? 'bg-orange-100 text-orange-600'
                  : 'bg-stone-100 text-stone-500'
              "
            >
              <Store :size="21" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-stone-900">
                  Retirar en el local
                </span>

                <Check
                  v-if="fulfillmentType === 'pickup'"
                  :size="18"
                  class="text-orange-600"
                />
              </div>

              <p class="mt-1 text-xs text-stone-500">
                Pasás a buscarlo por nuestro local.
              </p>

              <p class="mt-2 text-xs font-semibold text-green-700">
                Sin costo adicional
              </p>
            </div>
          </button>
        </div>
      </section>

      <!-- Customer information -->
      <section
        class="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div class="mb-4 flex items-center gap-2">
          <User :size="19" class="text-orange-600" />

          <h2 class="font-semibold text-stone-900">Tus datos</h2>
        </div>

        <div class="space-y-4">
          <!-- Name -->
          <div>
            <label
              for="customerName"
              class="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Nombre y apellido
            </label>

            <input
              id="customerName"
              v-model.trim="customerName"
              type="text"
              autocomplete="name"
              placeholder="Ej: Juan Pérez"
              required
              class="w-full rounded-xl border border-stone-200 px-3.5 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <!-- Phone -->
          <div>
            <label
              for="customerPhone"
              class="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Teléfono / WhatsApp
            </label>

            <div class="relative">
              <Phone
                :size="17"
                class="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />

              <input
                id="customerPhone"
                v-model.trim="customerPhone"
                type="tel"
                autocomplete="tel"
                placeholder="Ej: 11 1234 5678"
                required
                class="w-full rounded-xl border border-stone-200 py-3 pl-10 pr-3.5 text-sm outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          <!-- Address -->
          <div v-if="fulfillmentType === 'delivery'">
            <label
              for="customerAddress"
              class="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Dirección de entrega
            </label>

            <div class="relative">
              <MapPin
                :size="17"
                class="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />

              <input
                id="customerAddress"
                v-model.trim="customerAddress"
                type="text"
                autocomplete="street-address"
                placeholder="Calle, número, piso y departamento"
                required
                class="w-full rounded-xl border border-stone-200 py-3 pl-10 pr-3.5 text-sm outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          <!-- Notes -->
          <div>
            <label
              for="customerNotes"
              class="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Observaciones
              <span class="font-normal text-stone-400">(opcional)</span>
            </label>

            <div class="relative">
              <MessageSquare
                :size="17"
                class="absolute left-3.5 top-3.5 text-stone-400"
              />

              <textarea
                id="customerNotes"
                v-model.trim="customerNotes"
                rows="3"
                placeholder="Indicaciones adicionales para tu pedido..."
                class="w-full resize-none rounded-xl border border-stone-200 py-3 pl-10 pr-3.5 text-sm outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Payment method -->
      <section
        class="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div class="mb-4 flex items-center gap-2">
          <CreditCard :size="19" class="text-orange-600" />
          <h2 class="font-semibold text-stone-900">¿Cómo vas a pagar?</h2>
        </div>

        <div class="space-y-3">
          <!-- Cash -->
          <button
            v-if="availableCash"
            type="button"
            class="flex w-full items-center gap-3 rounded-xl border p-4 text-left transition"
            :class="
              paymentMethod === 'cash'
                ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                : 'border-stone-200 hover:border-stone-300'
            "
            @click="paymentMethod = 'cash'"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="
                paymentMethod === 'cash'
                  ? 'bg-orange-100 text-orange-600'
                  : 'bg-stone-100 text-stone-500'
              "
            >
              <Banknote :size="21" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-stone-900">Efectivo</span>
                <Check
                  v-if="paymentMethod === 'cash'"
                  :size="18"
                  class="text-orange-600"
                />
              </div>
              <p class="mt-1 text-xs text-stone-500">
                Pagás cuando recibís o retirás tu pedido.
              </p>
            </div>
          </button>

          <!-- Bank transfer -->
          <button
            v-if="availableBankTransfer"
            type="button"
            class="flex w-full items-center gap-3 rounded-xl border p-4 text-left transition"
            :class="
              paymentMethod === 'bank-transfer'
                ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                : 'border-stone-200 hover:border-stone-300'
            "
            @click="paymentMethod = 'bank-transfer'"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="
                paymentMethod === 'bank-transfer'
                  ? 'bg-orange-100 text-orange-600'
                  : 'bg-stone-100 text-stone-500'
              "
            >
              <Landmark :size="21" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-stone-900">Transferencia</span>
                <Check
                  v-if="paymentMethod === 'bank-transfer'"
                  :size="18"
                  class="text-orange-600"
                />
              </div>
              <p class="mt-1 text-xs text-stone-500">
                Te compartiremos los datos para transferir al confirmar.
              </p>
            </div>
          </button>

          <!-- MercadoPago -->
          <div
            v-if="availableMercadoPago"
            class="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 opacity-70"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-500"
            >
              <CreditCard :size="21" />
            </div>

            <div class="min-w-0 flex-1">
              <span class="font-semibold text-stone-700">MercadoPago</span>
              <p class="mt-1 text-xs text-stone-500">Próximamente</p>
            </div>
          </div>
        </div>

        <!-- Cash received amount -->
        <div
          v-if="paymentMethod === 'cash'"
          class="mt-4 border-t border-stone-100 pt-4"
        >
          <label
            for="cashReceivedAmount"
            class="mb-1.5 block text-sm font-medium text-stone-700"
          >
            Decinos con cuánto pagás
            <span class="font-normal text-stone-400">(opcional)</span>
          </label>

          <div class="relative">
            <span
              class="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-stone-400"
            >
              $
            </span>

            <input
              id="cashReceivedAmount"
              v-model.trim="cashReceivedAmount"
              type="number"
              min="1"
              step="1"
              inputmode="numeric"
              placeholder="Ej: 20000"
              class="w-full rounded-xl border border-stone-200 py-3 pl-8 pr-3.5 text-sm outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <p class="mt-2 text-xs text-stone-500">
            Si necesitás cambio, indicá cuánto dinero vas a entregar.
          </p>

          <p
            v-if="cashReceivedAmount && Number(cashReceivedAmount) >= total"
            class="mt-2 text-sm font-medium text-green-700"
          >
            Vuelto estimado:
            {{ formatPrice(Number(cashReceivedAmount) - total) }}
          </p>

          <p
            v-else-if="cashReceivedAmount && Number(cashReceivedAmount) < total"
            class="mt-2 text-xs text-red-600"
          >
            El importe debe ser igual o mayor al total del pedido.
          </p>
        </div>
      </section>

      <!-- Order summary -->
      <section
        class="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div class="mb-4 flex items-center gap-2">
          <ShoppingBag :size="19" class="text-orange-600" />

          <h2 class="font-semibold text-stone-900">Resumen del pedido</h2>
        </div>

        <div class="space-y-3">
          <div
            v-for="item in cart.items"
            :key="item.id"
            class="flex items-center justify-between gap-3 text-sm"
          >
            <div class="min-w-0">
              <span class="font-semibold text-stone-700">
                {{ item.quantity }}x
              </span>

              <span class="ml-1 text-stone-600">
                {{ item.product.name }}
              </span>
            </div>

            <span class="shrink-0 font-medium text-stone-800">
              {{ formatPrice(item.unitPrice * item.quantity) }}
            </span>
          </div>
        </div>

        <div class="my-4 border-t border-stone-100" />

        <div class="space-y-3 text-sm">
          <div class="flex justify-between text-stone-600">
            <span>Subtotal</span>
            <span>{{ formatPrice(cart.subtotal) }}</span>
          </div>

          <div class="flex justify-between text-stone-600">
            <span>Costo de envío</span>

            <span>
              {{ deliveryFee > 0 ? formatPrice(deliveryFee) : 'Sin costo' }}
            </span>
          </div>
        </div>

        <div class="my-4 border-t border-stone-100" />

        <div class="flex items-center justify-between">
          <span class="font-semibold text-stone-900"> Total </span>

          <span class="text-2xl font-bold text-stone-900">
            {{ formatPrice(total) }}
          </span>
        </div>
      </section>

      <!-- Submit -->
      <div class="space-y-3">
        <p
          v-if="submitError"
          role="alert"
          class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ submitError }}
        </p>

        <button
          type="submit"
          :disabled="isSubmitting || cart.isEmpty"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-4 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LoaderCircle v-if="isSubmitting" :size="18" class="animate-spin" />

          <template v-else>
            Confirmar pedido
            <ArrowRight :size="18" />
          </template>
        </button>

        <p class="text-center text-xs text-stone-400">
          Al confirmar, enviaremos tu pedido al local.
        </p>
      </div>
    </form>
  </div>
</template>
