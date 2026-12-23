<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  RefreshCw,
  Phone,
  MessageCircle,
  MapPin,
  ShoppingBag,
  Clock,
  LoaderCircle,
  AlertCircle,
  PackageCheck,
  Search,
  X,
} from 'lucide-vue-next';

import type {
  AdminOrdersResponse,
  Order,
  OrderStatus,
} from '~~/shared/types/order';

definePageMeta({
  layout: 'admin',
});

type StatusFilter = OrderStatus | 'all';

const orders = ref<Order[]>([]);
const selectedStatus = ref<StatusFilter>('all');
const searchQuery = ref('');

const isLoading = ref(true);
const isRefreshing = ref(false);
const updatingOrderId = ref<string | null>(null);
const errorMessage = ref('');

let refreshInterval: ReturnType<typeof setInterval> | undefined;

const filters: { label: string; value: StatusFilter }[] = [
  { label: 'Todos', value: 'all' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'Aceptados', value: 'accepted' },
  { label: 'Listos', value: 'ready' },
  { label: 'Rechazados', value: 'rejected' },
  { label: 'Completados', value: 'completed' },
];

const pendingCount = computed(
  () => orders.value.filter((order) => order.status === 'pending').length,
);

async function fetchOrders() {
  const firstLoad = orders.value.length === 0;

  if (firstLoad) {
    isLoading.value = true;
  } else {
    isRefreshing.value = true;
  }

  errorMessage.value = '';

  try {
    const response = await $fetch<AdminOrdersResponse>('/api/admin/orders', {
      query:
        selectedStatus.value === 'all' ? {} : { status: selectedStatus.value },
    });

    orders.value = response.orders;
  } catch {
    errorMessage.value = 'No pudimos cargar los pedidos. Intentá nuevamente.';
  } finally {
    isLoading.value = false;
    isRefreshing.value = false;
  }
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const visibleOrders = computed(() => {
  const query = normalizeText(searchQuery.value);
  const queryDigits = searchQuery.value.replace(/\D/g, '');

  return orders.value.filter((order) => {
    // Filtro por estado.
    const matchesStatus =
      selectedStatus.value === 'all' || order.status === selectedStatus.value;

    if (!matchesStatus) return false;

    // Sin búsqueda, mostrar todos los pedidos del estado seleccionado.
    if (!query) return true;

    // Búsqueda por texto.
    const matchesText = [
      order.customer.name,
      order.fulfillment.address || '',
      order.orderNumber,
    ].some((value) => normalizeText(value).includes(query));

    // Búsqueda por teléfono, ignorando formato.
    const matchesPhone =
      queryDigits.length > 0 &&
      phoneDigits(order.customer.phone).includes(queryDigits);

    return matchesText || matchesPhone;
  });
});

watch(selectedStatus, () => {
  fetchOrders();
});

async function updateOrderStatus(order: Order, status: OrderStatus) {
  if (updatingOrderId.value) return;

  let rejectedReason: string | undefined;

  if (status === 'rejected') {
    const reason = window.prompt('Ingresá el motivo del rechazo:');

    if (reason === null) return;

    rejectedReason = reason.trim();

    if (!rejectedReason) {
      window.alert('Tenés que ingresar un motivo para rechazar el pedido.');
      return;
    }
  }

  updatingOrderId.value = order.id;
  errorMessage.value = '';

  try {
    await $fetch<Order>(`/api/admin/orders/${order.id}`, {
      method: 'PATCH',
      body: {
        status,
        ...(rejectedReason ? { rejectedReason } : {}),
      },
    });

    await fetchOrders();
  } catch (error: any) {
    errorMessage.value =
      error?.data?.statusMessage || 'No pudimos actualizar el pedido.';
  } finally {
    updatingOrderId.value = null;
  }
}

async function confirmOrderPayment(order: Order) {
  if (updatingOrderId.value || order.payment.status === 'verified') {
    return;
  }

  updatingOrderId.value = order.id;
  errorMessage.value = '';

  try {
    await $fetch<Order>(`/api/admin/orders/${order.id}`, {
      method: 'PATCH',
      body: {
        paymentStatus: 'verified',
      },
    });

    await fetchOrders();
  } catch (error: any) {
    errorMessage.value =
      error?.data?.statusMessage || 'No pudimos confirmar el pago.';
  } finally {
    updatingOrderId.value = null;
  }
}

function statusLabel(status: OrderStatus) {
  const labels: Record<OrderStatus, string> = {
    pending: 'Pendiente',
    accepted: 'Aceptado',
    ready: 'Listo',
    rejected: 'Rechazado',
    completed: 'Completado',
  };

  return labels[status];
}

function statusClasses(status: OrderStatus) {
  const classes: Record<OrderStatus, string> = {
    pending: 'bg-amber-100 text-amber-800',
    accepted: 'bg-blue-100 text-blue-800',
    ready: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-red-100 text-red-800',
    completed: 'bg-stone-200 text-stone-700',
  };

  return classes[status];
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function phoneDigits(phone: string) {
  return `+549${phone.replace(/\D/g, '')}`;
}

function fulfillmentLabel(order: Order) {
  return order.fulfillment.type === 'delivery'
    ? 'Delivery'
    : 'Retiro en el local';
}

function paymentMethodLabel(method: 'cash' | 'bank-transfer') {
  return method === 'cash' ? 'Efectivo' : 'Transferencia';
}

function paymentStatusLabel(
  method: 'cash' | 'bank-transfer',
  status: 'pending' | 'awaiting-verification' | 'verified',
) {
  if (status === 'verified') return 'Verificado';

  if (method === 'cash') return 'A cobrar';

  return status === 'awaiting-verification'
    ? 'Pendiente de verificación'
    : 'Pendiente';
}

function paymentStatusClasses(
  method: 'cash' | 'bank-transfer',
  status: 'pending' | 'awaiting-verification' | 'verified',
) {
  if (status === 'verified') {
    return 'bg-emerald-100 text-emerald-800';
  }

  if (method === 'cash') {
    return 'bg-amber-100 text-amber-800';
  }

  return 'bg-blue-100 text-blue-800';
}

function canAccept(order: Order) {
  return order.status === 'pending';
}

function canReject(order: Order) {
  return order.status === 'pending' || order.status === 'accepted';
}

function canMarkReady(order: Order) {
  return order.status === 'accepted';
}

function canComplete(order: Order) {
  return order.status === 'ready';
}

onMounted(() => {
  fetchOrders();

  refreshInterval = setInterval(() => {
    if (!updatingOrderId.value) {
      fetchOrders();
    }
  }, 30000);
});

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
});
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Encabezado -->
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-stone-900">Pedidos</h1>

        <p class="text-sm text-stone-500 mt-1">
          Consultá y gestioná los pedidos del local.
        </p>
      </div>

      <button
        type="button"
        @click="fetchOrders"
        :disabled="isRefreshing || isLoading"
        class="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-50"
      >
        <RefreshCw :size="16" :class="{ 'animate-spin': isRefreshing }" />
        <span class="hidden sm:inline">Actualizar</span>
      </button>
    </div>

    <!-- Resumen -->
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <div class="bg-white border border-stone-200 rounded-xl p-4">
        <div class="flex items-center gap-2 text-stone-500 text-sm">
          <ShoppingBag :size="17" />
          Pendientes
        </div>

        <p class="text-2xl font-bold text-stone-900 mt-2">
          {{ pendingCount }}
        </p>
      </div>

      <div class="bg-white border border-stone-200 rounded-xl p-4">
        <div class="flex items-center gap-2 text-stone-500 text-sm">
          <PackageCheck :size="17" />
          Pedidos cargados
        </div>

        <p class="text-2xl font-bold text-stone-900 mt-2">
          {{ orders.length }}
        </p>
      </div>

      <div
        class="hidden sm:block bg-white border border-stone-200 rounded-xl p-4"
      >
        <div class="flex items-center gap-2 text-stone-500 text-sm">
          <Clock :size="17" />
          Actualización
        </div>

        <p class="text-sm font-semibold text-stone-900 mt-3">
          Cada 30 segundos
        </p>
      </div>
    </div>

    <!-- Buscador -->
    <div class="relative">
      <Search
        :size="19"
        class="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
      />

      <input
        v-model="searchQuery"
        type="search"
        placeholder="Buscar por nombre, teléfono, dirección o pedido..."
        class="w-full pl-11 pr-11 py-3 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent [&::-webkit-search-cancel-button]:hidden"
      />

      <button
        v-if="searchQuery"
        type="button"
        @click="searchQuery = ''"
        aria-label="Limpiar búsqueda"
        class="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
      >
        <X :size="18" />
      </button>
    </div>
    <!-- Filtros -->
    <div class="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
      <button
        v-for="filter in filters"
        :key="filter.value"
        type="button"
        @click="selectedStatus = filter.value"
        class="shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors"
        :class="
          selectedStatus === filter.value
            ? 'bg-stone-900 text-white'
            : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
        "
      >
        {{ filter.label }}
      </button>
    </div>

    <!-- Error -->
    <div
      v-if="errorMessage"
      role="alert"
      class="flex items-start gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
    >
      <AlertCircle :size="18" class="shrink-0 mt-0.5" />
      {{ errorMessage }}
    </div>

    <!-- Cargando -->
    <div v-if="isLoading" class="flex justify-center py-16">
      <LoaderCircle :size="30" class="animate-spin text-stone-400" />
    </div>

    <!-- Sin pedidos -->
    <div
      v-else-if="visibleOrders.length === 0"
      class="bg-white border border-stone-200 rounded-xl p-10 text-center"
    >
      <Search :size="34" class="mx-auto text-stone-300" />

      <h2 class="font-semibold text-stone-800 mt-4">
        {{
          searchQuery
            ? 'No encontramos resultados'
            : 'No hay pedidos para mostrar'
        }}
      </h2>

      <p class="text-sm text-stone-500 mt-1">
        {{
          searchQuery
            ? 'Probá con otro nombre, teléfono, dirección o número de pedido.'
            : 'Cuando recibas pedidos, aparecerán en esta sección.'
        }}
      </p>

      <button
        v-if="searchQuery"
        type="button"
        @click="searchQuery = ''"
        class="mt-4 text-sm font-medium text-stone-700 underline underline-offset-4"
      >
        Limpiar búsqueda
      </button>
    </div>

    <!-- Listado -->
    <div v-else class="space-y-4">
      <article
        v-for="order in visibleOrders"
        :key="order.id"
        class="bg-white border border-stone-200 rounded-xl overflow-hidden"
      >
        <!-- Cabecera de tarjeta -->
        <div class="p-4 sm:p-5 border-b border-stone-100">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-bold text-lg text-stone-900">
                {{ order.orderNumber }}
              </p>

              <p class="text-xs text-stone-500 mt-1">
                {{ formatDate(order.createdAt) }}
              </p>
            </div>

            <span
              class="text-xs font-semibold px-3 py-1.5 rounded-full"
              :class="statusClasses(order.status)"
            >
              {{ statusLabel(order.status) }}
            </span>
          </div>
        </div>

        <!-- Información del cliente -->
        <div class="p-4 sm:p-5 space-y-3">
          <div>
            <p class="font-semibold text-stone-900">
              {{ order.customer.name }}
            </p>

            <p class="text-sm text-stone-500 mt-0.5">
              {{ order.customer.phone }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <a
              :href="`tel:${order.customer.phone}`"
              class="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              <Phone :size="16" />
              Llamar
            </a>

            <a
              :href="`https://wa.me/${phoneDigits(order.customer.phone)}`"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-200 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
            >
              <MessageCircle :size="16" />
              WhatsApp
            </a>
          </div>

          <div class="flex items-center gap-2 text-sm text-stone-600">
            <MapPin :size="17" class="shrink-0" />

            <span>{{ fulfillmentLabel(order) }}</span>
          </div>

          <!-- Información del pago -->
          <div class="flex flex-wrap items-center gap-2 text-sm">
            <span class="font-medium text-stone-700">Pago:</span>

            <span class="text-stone-600">
              {{ paymentMethodLabel(order.payment.method) }}
            </span>

            <span
              class="rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="
                paymentStatusClasses(order.payment.method, order.payment.status)
              "
            >
              {{
                paymentStatusLabel(order.payment.method, order.payment.status)
              }}
            </span>

            <button
              v-if="order.payment.status !== 'verified'"
              type="button"
              @click="confirmOrderPayment(order)"
              :disabled="updatingOrderId !== null"
              class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LoaderCircle
                v-if="updatingOrderId === order.id"
                :size="14"
                class="animate-spin"
              />

              <span>
                {{
                  updatingOrderId === order.id
                    ? 'Confirmando...'
                    : 'Confirmar pago'
                }}
              </span>
            </button>
          </div>

          <p
            v-if="
              order.fulfillment.type === 'delivery' && order.fulfillment.address
            "
            class="text-sm text-stone-500 pl-6"
          >
            {{ order.fulfillment.address }}
          </p>
        </div>

        <!-- Productos -->
        <div
          class="px-4 sm:px-5 py-4 bg-stone-50 border-y border-stone-100 space-y-3"
        >
          <div
            v-for="(item, index) in order.items"
            :key="`${item.productSlug}-${index}`"
            class="flex justify-between gap-3 text-sm"
          >
            <div class="min-w-0">
              <p class="font-medium text-stone-800">
                {{ item.quantity }} × {{ item.productName }}
              </p>

              <ul
                v-if="item.selectedOptions.length"
                class="mt-1 text-xs text-stone-500 space-y-0.5"
              >
                <li
                  v-for="option in item.selectedOptions"
                  :key="`${option.groupId}-${option.optionId}`"
                >
                  {{ option.groupName }}: {{ option.name }}
                  <span v-if="option.price > 0">
                    (+{{ formatPrice(option.price) }})
                  </span>
                </li>
              </ul>
            </div>

            <span class="font-medium text-stone-700 shrink-0">
              {{ formatPrice(item.subtotal) }}
            </span>
          </div>
        </div>

        <!-- Observaciones y totales -->
        <div class="p-4 sm:p-5 space-y-3">
          <div
            v-if="order.notes"
            class="rounded-lg bg-amber-50 border border-amber-100 p-3"
          >
            <p class="text-xs font-semibold text-amber-800 mb-1">
              Observaciones
            </p>

            <p class="text-sm text-amber-900">
              {{ order.notes }}
            </p>
          </div>

          <div
            v-if="order.rejectedReason"
            class="rounded-lg bg-red-50 border border-red-100 p-3"
          >
            <p class="text-xs font-semibold text-red-800 mb-1">
              Motivo del rechazo
            </p>

            <p class="text-sm text-red-900">
              {{ order.rejectedReason }}
            </p>
          </div>

          <div class="space-y-1 text-sm">
            <div class="flex justify-between text-stone-500">
              <span>Subtotal</span>
              <span>{{ formatPrice(order.subtotal) }}</span>
            </div>

            <div class="flex justify-between text-stone-500">
              <span>Envío</span>
              <span>{{ formatPrice(order.deliveryFee) }}</span>
            </div>

            <div
              class="flex justify-between items-center pt-2 border-t border-stone-100"
            >
              <span class="font-semibold text-stone-900"> Total </span>

              <span class="text-xl font-bold text-stone-900">
                {{ formatPrice(order.total) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Acciones -->
        <div
          v-if="
            canAccept(order) ||
            canReject(order) ||
            canMarkReady(order) ||
            canComplete(order)
          "
          class="p-4 sm:px-5 bg-stone-50 border-t border-stone-100 flex flex-col sm:flex-row gap-2"
        >
          <button
            v-if="canAccept(order)"
            type="button"
            @click="updateOrderStatus(order, 'accepted')"
            :disabled="updatingOrderId === order.id"
            class="flex-1 py-3 px-4 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
          >
            Aceptar pedido
          </button>

          <button
            v-if="canMarkReady(order)"
            type="button"
            @click="updateOrderStatus(order, 'ready')"
            :disabled="updatingOrderId === order.id"
            class="flex-1 py-3 px-4 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
          >
            Marcar como listo
          </button>

          <button
            v-if="canReject(order)"
            type="button"
            @click="updateOrderStatus(order, 'rejected')"
            :disabled="updatingOrderId === order.id"
            class="py-3 px-4 rounded-lg border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 disabled:opacity-50"
          >
            Rechazar
          </button>

          <button
            v-if="canComplete(order)"
            type="button"
            @click="updateOrderStatus(order, 'completed')"
            :disabled="updatingOrderId === order.id"
            class="flex-1 py-3 px-4 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
          >
            Completar pedido
          </button>

          <div
            v-if="updatingOrderId === order.id"
            class="flex items-center justify-center gap-2 text-xs text-stone-500"
          >
            <LoaderCircle :size="15" class="animate-spin" />
            Actualizando...
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
