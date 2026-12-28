<script setup lang="ts">
import {
  CheckCircle2,
  Truck,
  Store,
  XCircle,
  RefreshCw,
  ShoppingBag,
  AlertCircle,
} from 'lucide-vue-next';

import type { OrderTrackingResponse } from '~~/shared/types/order';

definePageMeta({
  layout: 'checkout',
});

const ACTIVE_ORDER_EXPIRATION_MS = 4 * 60 * 60 * 1000;

const route = useRoute();
const router = useRouter();
const runtimeConfig = useRuntimeConfig();
const { config: storeConfig } = await useStoreSettings();

const activeOrderStorageKey = `pon-food-${runtimeConfig.public.storeId}-active-order`;

const orderId = ref('');
const order = ref<OrderTrackingResponse | null>(null);
const isLoading = ref(true);
const errorMessage = ref('');
const lastUpdated = ref<Date | null>(null);
const isEmptyState = ref(false);

let pollingInterval: ReturnType<typeof setInterval> | undefined;

const hasOrderReference = computed(() => Boolean(orderId.value));

const isTerminal = computed(() => {
  return (
    order.value?.status === 'completed' || order.value?.status === 'rejected'
  );
});

const steps = computed(() => [
  {
    status: 'pending',
    label: 'Recibido',
    description: 'Tu pedido llegó correctamente al local.',
    icon: ShoppingBag,
  },
  {
    status: 'accepted',
    label: 'Confirmado',
    description: 'El local aceptó tu pedido.',
    icon: CheckCircle2,
  },
  {
    status: 'ready',
    label:
      order.value?.fulfillment.type === 'delivery'
        ? 'Enviado'
        : 'Listo para retirar',
    description:
      order.value?.fulfillment.type === 'delivery'
        ? 'Tu pedido está en camino.'
        : 'Tu pedido está listo para retirar.',
    icon: order.value?.fulfillment.type === 'delivery' ? Truck : Store,
  },
]);

const currentStep = computed(() => {
  const status = order.value?.status;

  if (status === 'pending') return 0;
  if (status === 'accepted') return 1;
  if (status === 'ready' || status === 'completed') return 2;

  return -1;
});

function isStepCompleted(index: number) {
  if (!order.value) return false;

  if (order.value.status === 'completed') return true;

  if (order.value.status === 'rejected') {
    return index === 0;
  }

  return index < currentStep.value;
}

function isStepActive(index: number) {
  return order.value?.status !== 'completed' && currentStep.value === index;
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
}

function clearStoredOrder(id: string) {
  try {
    const stored = localStorage.getItem(activeOrderStorageKey);

    if (!stored) return;

    const parsed = JSON.parse(stored) as { orderId?: string };

    if (parsed.orderId === id) {
      localStorage.removeItem(activeOrderStorageKey);
    }
  } catch (error) {
    console.error('Error al limpiar el último pedido:', error);
  }
}

function restoreActiveOrder(): string | null {
  try {
    const stored = localStorage.getItem(activeOrderStorageKey);

    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('orderId' in parsed) ||
      !('createdAt' in parsed) ||
      typeof parsed.orderId !== 'string' ||
      !parsed.orderId ||
      typeof parsed.createdAt !== 'number' ||
      !Number.isFinite(parsed.createdAt)
    ) {
      localStorage.removeItem(activeOrderStorageKey);
      return null;
    }

    const age = Date.now() - parsed.createdAt;

    if (age < 0 || age > ACTIVE_ORDER_EXPIRATION_MS) {
      localStorage.removeItem(activeOrderStorageKey);
      return null;
    }

    return parsed.orderId;
  } catch (error) {
    console.error('Error al recuperar el último pedido:', error);
    return null;
  }
}

async function fetchOrder() {
  if (!orderId.value || isTerminal.value) return;

  try {
    const response = await $fetch<OrderTrackingResponse>(
      `/api/orders/${encodeURIComponent(orderId.value)}`,
    );

    order.value = response;
    lastUpdated.value = new Date();
    errorMessage.value = '';

    if (isTerminal.value) {
      clearStoredOrder(orderId.value);
      stopPolling();
    }
  } catch (error: unknown) {
    const fetchError = error as {
      data?: { statusMessage?: string; statusCode?: number };
      statusMessage?: string;
      statusCode?: number;
    };

    errorMessage.value =
      fetchError.data?.statusMessage ||
      fetchError.statusMessage ||
      'No pudimos actualizar el estado del pedido.';

    const statusCode = fetchError.data?.statusCode || fetchError.statusCode;

    if (statusCode === 404) {
      clearStoredOrder(orderId.value);
      stopPolling();
    }
  } finally {
    isLoading.value = false;
  }
}

function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = undefined;
  }
}

function startPolling() {
  stopPolling();

  pollingInterval = setInterval(() => {
    if (!isTerminal.value) {
      fetchOrder();
    } else {
      stopPolling();
    }
  }, 30_000);
}

const lastUpdatedLabel = computed(() => {
  if (!lastUpdated.value) return '';

  return new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(lastUpdated.value);
});

onMounted(async () => {
  const queryOrderId = route.query.orderId;

  // 1. Si viene un ID en la URL, tiene prioridad.
  if (typeof queryOrderId === 'string' && queryOrderId.trim()) {
    orderId.value = queryOrderId;
  } else if (queryOrderId !== undefined) {
    errorMessage.value = 'El enlace de seguimiento no es válido.';
    isLoading.value = false;
    return;
  } else {
    // 2. Si no hay ID, intentamos recuperar el último pedido.
    const restoredOrderId = restoreActiveOrder();

    if (!restoredOrderId) {
      isEmptyState.value = true;
      isLoading.value = false;
      return;
    }

    orderId.value = restoredOrderId;

    // 3. Actualizamos la URL para que el seguimiento sea compartible.
    await router.replace({
      path: '/pedido',
      query: { orderId: restoredOrderId },
    });
  }

  // 4. Consultamos el pedido.
  await fetchOrder();

  // 5. Solo iniciamos el polling si sigue activo.
  if (!isTerminal.value && order.value) {
    startPolling();
  }
});

onUnmounted(() => {
  stopPolling();
});
</script>

<template>
  <div class="mx-auto w-full max-w-xl px-4 py-8 sm:py-12">
    <!-- Cargando -->
    <div
      v-if="isLoading && !order"
      class="flex flex-col items-center py-16 text-center"
    >
      <RefreshCw :size="32" class="animate-spin text-stone-400" />
      <p class="mt-4 font-medium text-stone-700">Consultando tu pedido...</p>
    </div>

    <!-- Error sin pedido -->
    <!-- Sin pedidos para consultar -->
    <div
      v-else-if="!order && isEmptyState"
      class="rounded-2xl border border-stone-200 bg-white p-8 text-center"
    >
      <ShoppingBag :size="40" class="mx-auto text-stone-400" />

      <h1 class="mt-4 text-xl font-bold text-stone-900">
        Todavía no tenés pedidos para seguir
      </h1>

      <p class="mt-2 text-sm text-stone-500">
        Cuando realices un pedido, vas a poder consultar su estado desde acá.
      </p>

      <NuxtLink
        to="/"
        class="mt-6 inline-flex rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white"
      >
        Ir al menú
      </NuxtLink>
    </div>

    <div
      v-else-if="!order"
      class="rounded-2xl border border-stone-200 bg-white p-8 text-center"
    >
      <AlertCircle :size="40" class="mx-auto text-red-500" />

      <h1 class="mt-4 text-xl font-bold text-stone-900">
        No encontramos tu pedido
      </h1>

      <p class="mt-2 text-sm text-stone-500">
        {{ errorMessage }}
      </p>

      <NuxtLink
        to="/"
        class="mt-6 inline-flex rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white"
      >
        Volver al menú
      </NuxtLink>
    </div>

    <template v-else>
      <!-- Encabezado -->
      <div class="mb-8 text-center">
        <div
          v-if="order.status === 'rejected'"
          class="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50"
        >
          <XCircle :size="34" class="text-red-600" />
        </div>

        <div
          v-else
          class="mx-auto flex size-16 items-center justify-center rounded-full bg-green-50"
        >
          <CheckCircle2 :size="34" class="text-green-600" />
        </div>

        <h1 class="mt-4 text-2xl font-bold text-stone-900">
          {{
            order.status === 'rejected'
              ? 'Pedido rechazado'
              : order.status === 'completed'
                ? '¡Pedido completado!'
                : '¡Recibimos tu pedido!'
          }}
        </h1>

        <p class="mt-2 text-sm text-stone-500">
          Pedido {{ order.orderNumber }}
        </p>
      </div>

      <!-- Seguimiento -->
      <section class="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <h2 class="mb-6 font-semibold text-stone-900">Estado de tu pedido</h2>

        <!-- Rechazado -->
        <template v-if="order.status === 'rejected'">
          <div class="flex gap-3 rounded-xl bg-red-50 p-4">
            <XCircle :size="22" class="mt-0.5 shrink-0 text-red-600" />
            <div>
              <p class="font-semibold text-red-800">
                El local no pudo aceptar tu pedido
              </p>
              <p class="mt-1 text-sm text-red-700">
                {{ order.rejectedReason || 'El local no informó un motivo.' }}
              </p>
            </div>
          </div>
        </template>

        <!-- Steps -->
        <div v-else class="space-y-0">
          <div
            v-for="(step, index) in steps"
            :key="step.status"
            class="relative flex gap-4 pb-7 last:pb-0"
          >
            <!-- Línea vertical -->
            <div
              v-if="index !== steps.length - 1"
              class="absolute left-[15px] top-8 h-full w-0.5"
              :class="isStepCompleted(index) ? 'bg-green-500' : 'bg-stone-200'"
            />

            <!-- Icono -->
            <div
              class="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full"
              :class="
                isStepCompleted(index)
                  ? 'bg-green-100 text-green-700'
                  : isStepActive(index)
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-stone-100 text-stone-400'
              "
            >
              <component
                :is="isStepCompleted(index) ? CheckCircle2 : step.icon"
                :size="18"
              />
            </div>

            <div class="pt-0.5">
              <p
                class="font-semibold"
                :class="
                  isStepCompleted(index) || isStepActive(index)
                    ? 'text-stone-900'
                    : 'text-stone-400'
                "
              >
                {{ step.label }}
              </p>
              <p class="mt-1 text-sm text-stone-500">
                {{ step.description }}
              </p>

              <span
                v-if="isStepActive(index)"
                class="mt-2 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700"
              >
                Estado actual
              </span>
              <span
                v-else-if="isStepCompleted(index)"
                class="mt-2 inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700"
              >
                Completado
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Datos de transferencia -->
      <section
        v-if="order.payment?.method === 'bank-transfer'"
        class="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-5 sm:p-6"
      >
        <h2 class="font-semibold text-stone-900">
          Datos para la transferencia
        </h2>

        <p class="mt-2 text-sm text-stone-600">
          Realizá la transferencia utilizando el siguiente alias:
        </p>

        <div
          v-if="storeConfig?.paymentMethods.bankTransfer.alias"
          class="mt-4 rounded-xl border border-blue-200 bg-white p-4"
        >
          <p class="text-xs font-medium text-stone-500">Alias</p>

          <p
            class="mt-1 break-all text-lg font-bold tracking-wide text-stone-900"
          >
            {{ storeConfig.paymentMethods.bankTransfer.alias }}
          </p>
        </div>

        <p v-else class="mt-3 text-sm text-amber-700">
          El local todavía no tiene configurado un alias de transferencia.
          Comunicate con el comercio para obtener los datos de pago.
        </p>

        <p class="mt-3 text-sm text-stone-600">
          Una vez que realices la transferencia, por favor enviá un mensaje por
          WhatsApp al:
        </p>

        <p v-if="storeConfig?.phone" class="mt-1 font-semibold text-stone-900">
          {{ storeConfig.phone }}
        </p>

        <p v-else class="mt-1 text-sm text-amber-700">
          Comunicate con el local para enviar el comprobante.
        </p>

        <p class="mt-2 text-xs text-stone-500">
          Tu pago quedará pendiente de verificación hasta que el local confirme
          la recepción.
        </p>
      </section>

      <!-- Error de actualización -->
      <div
        v-if="errorMessage"
        class="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"
        role="status"
      >
        {{ errorMessage }}
      </div>

      <!-- Actualización -->
      <div
        class="mt-4 flex items-center justify-center gap-2 text-xs text-stone-400"
      >
        <RefreshCw :size="13" :class="{ 'animate-spin': isLoading }" />
        <span v-if="isTerminal"> Seguimiento finalizado </span>
        <span v-else>
          Última actualización: {{ lastUpdatedLabel || 'Consultando...' }}
        </span>
      </div>

      <!-- Resumen -->
      <section
        class="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
      >
        <h2 class="mb-4 font-semibold text-stone-900">Resumen del pedido</h2>

        <div class="space-y-4">
          <div
            v-for="(item, index) in order.items"
            :key="`${item.productSlug}-${index}`"
            class="flex justify-between gap-4 text-sm"
          >
            <div class="min-w-0">
              <p class="font-medium text-stone-800">
                {{ item.quantity }}x {{ item.productName }}
              </p>

              <p
                v-if="item.selectedOptions.length"
                class="mt-1 text-xs text-stone-500"
              >
                {{
                  item.selectedOptions.map((option) => option.name).join(', ')
                }}
              </p>
            </div>

            <span class="shrink-0 font-medium text-stone-700">
              {{ formatPrice(item.subtotal) }}
            </span>
          </div>
        </div>

        <div class="my-4 border-t border-stone-100" />

        <div class="space-y-2 text-sm">
          <div class="flex justify-between text-stone-500">
            <span>Subtotal</span>
            <span>{{ formatPrice(order.subtotal) }}</span>
          </div>

          <div class="flex justify-between text-stone-500">
            <span>Envío</span>
            <span>
              {{
                order.deliveryFee > 0
                  ? formatPrice(order.deliveryFee)
                  : 'Sin cargo'
              }}
            </span>
          </div>

          <div
            class="flex justify-between pt-2 text-base font-bold text-stone-900"
          >
            <span>Total</span>
            <span>{{ formatPrice(order.total) }}</span>
          </div>
        </div>

        <div
          class="mt-4 flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-sm text-stone-600"
        >
          <component
            :is="order.fulfillment.type === 'delivery' ? Truck : Store"
            :size="18"
            class="shrink-0"
          />
          {{
            order.fulfillment.type === 'delivery'
              ? 'Entrega a domicilio'
              : 'Retiro en el local'
          }}
        </div>
      </section>

      <!-- Volver -->
      <div class="mt-6 text-center">
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-stone-900"
        >
          <ShoppingBag :size="16" />
          Volver al menú
        </NuxtLink>
      </div>
    </template>
  </div>
</template>
