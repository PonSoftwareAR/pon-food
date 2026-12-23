<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import {
  Store,
  Clock3,
  Truck,
  CreditCard,
  Save,
  Plus,
  Trash2,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-vue-next';

import type { StoreConfig, WeekDay } from '~~/shared/types/store-config';

definePageMeta({
  layout: 'admin',
});

interface ConfigurationResponse {
  config: StoreConfig;
  updatedAt: string;
}

const config = ref<StoreConfig | null>(null);

const savedConfigSnapshot = ref('');

const hasUnsavedChanges = computed(() => {
  if (!config.value || !savedConfigSnapshot.value) return false;

  return JSON.stringify(config.value) !== savedConfigSnapshot.value;
});

const isLoading = ref(true);
const isSaving = ref(false);

const errorMessage = ref('');
const successMessage = ref('');

const days: { key: WeekDay; label: string }[] = [
  { key: 'monday', label: 'Lunes' },
  { key: 'tuesday', label: 'Martes' },
  { key: 'wednesday', label: 'Miércoles' },
  { key: 'thursday', label: 'Jueves' },
  { key: 'friday', label: 'Viernes' },
  { key: 'saturday', label: 'Sábado' },
  { key: 'sunday', label: 'Domingo' },
];

const hasOrderingMethod = computed(() => {
  if (!config.value) return false;

  return (
    config.value.ordering.delivery.enabled ||
    config.value.ordering.pickup.enabled
  );
});

async function loadConfig() {
  isLoading.value = true;
  errorMessage.value = '';

  try {
    const response = await $fetch<ConfigurationResponse>(
      '/api/admin/configuration',
    );

    config.value = response.config;
    savedConfigSnapshot.value = JSON.stringify(response.config);
  } catch (error) {
    const apiError = error as {
      data?: { statusMessage?: string };
    };

    errorMessage.value =
      apiError.data?.statusMessage ||
      'No se pudo cargar la configuración del local.';
  } finally {
    isLoading.value = false;
  }
}

async function saveConfig() {
  if (!config.value || isSaving.value) return;

  if (!hasOrderingMethod.value) {
    errorMessage.value = 'Debés habilitar al menos una modalidad de pedido.';
    return;
  }

  isSaving.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    const response = await $fetch<ConfigurationResponse>(
      '/api/admin/configuration',
      {
        method: 'PUT',
        body: config.value,
      },
    );

    config.value = response.config;

    savedConfigSnapshot.value = JSON.stringify(response.config);
    successMessage.value = 'Configuración guardada correctamente.';
  } catch (error) {
    const apiError = error as {
      data?: { statusMessage?: string };
    };

    errorMessage.value =
      apiError.data?.statusMessage || 'No se pudieron guardar los cambios.';
  } finally {
    isSaving.value = false;
  }
}

function addPeriod(day: WeekDay) {
  if (!config.value) return;

  config.value.opening.schedule[day].periods.push({
    open: '20:00',
    close: '23:00',
  });
}

function removePeriod(day: WeekDay, index: number) {
  if (!config.value) return;

  config.value.opening.schedule[day].periods.splice(index, 1);
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedChanges.value) return;

  event.preventDefault();
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload);
  loadConfig();
});

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});

onBeforeRouteLeave(() => {
  if (!hasUnsavedChanges.value) return true;

  return window.confirm('Tenés cambios sin guardar. ¿Querés salir?');
});
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-6 pb-8">
    <!-- Encabezado -->
    <div
      class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
    >
      <div>
        <h1 class="text-2xl font-bold text-stone-900">Configuración</h1>
        <p class="text-sm text-stone-500 mt-1">
          Administrá los datos y el funcionamiento de tu local.
        </p>
      </div>

      <button
        v-if="config"
        type="button"
        @click="saveConfig"
        :disabled="isSaving || !hasOrderingMethod"
        class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <LoaderCircle v-if="isSaving" :size="18" class="animate-spin" />
        <Save v-else :size="18" />

        {{ isSaving ? 'Guardando...' : 'Guardar cambios' }}
      </button>
    </div>

    <!-- Cargando -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center py-20 text-stone-500"
    >
      <LoaderCircle :size="30" class="animate-spin mb-3" />
      <p class="text-sm">Cargando configuración...</p>
    </div>

    <!-- Error de carga -->
    <div
      v-else-if="!config"
      class="bg-white border border-red-200 rounded-2xl p-6"
    >
      <div class="flex items-center gap-2 text-red-600">
        <AlertCircle :size="20" />
        <p class="font-semibold">No se pudo cargar la configuración</p>
      </div>

      <p class="text-sm text-stone-600 mt-2">
        {{ errorMessage }}
      </p>

      <button
        type="button"
        @click="loadConfig"
        class="mt-4 px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium"
      >
        Reintentar
      </button>
    </div>

    <template v-else>
      <!-- Mensajes -->
      <div
        v-if="errorMessage"
        class="flex items-start gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
      >
        <AlertCircle :size="19" class="shrink-0 mt-0.5" />
        <p>{{ errorMessage }}</p>
      </div>

      <div
        v-if="successMessage"
        class="flex items-center gap-2 p-4 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm"
      >
        <CheckCircle2 :size="19" />
        <p>{{ successMessage }}</p>
      </div>

      <Transition
        enter-active-class="transition-all duration-200"
        enter-from-class="opacity-0 translate-y-3"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 translate-y-3"
      >
        <div
          v-if="hasUnsavedChanges"
          class="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-40 flex items-center gap-3 bg-stone-900 text-white pl-4 pr-2 py-2 rounded-xl shadow-xl"
        >
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-amber-400"></span>

            <span class="text-xs sm:text-sm font-medium">
              Tenés cambios sin guardar
            </span>
          </div>

          <button
            type="button"
            @click="saveConfig"
            :disabled="isSaving || !hasOrderingMethod"
            class="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-stone-900 text-xs font-semibold hover:bg-stone-100 disabled:opacity-50 transition-colors"
          >
            <LoaderCircle v-if="isSaving" :size="15" class="animate-spin" />

            <Save v-else :size="15" />

            Guardar
          </button>
        </div>
      </Transition>

      <!-- DATOS DEL LOCAL -->
      <section
        class="bg-white border border-stone-200 rounded-2xl overflow-hidden"
      >
        <div class="flex items-center gap-3 p-5 border-b border-stone-100">
          <div class="p-2.5 rounded-xl bg-stone-100 text-stone-700">
            <Store :size="21" />
          </div>

          <div>
            <h2 class="font-semibold text-stone-900">Datos del local</h2>
            <p class="text-xs text-stone-500 mt-0.5">
              Información general de tu comercio.
            </p>
          </div>
        </div>

        <div class="p-5 space-y-5">
          <div>
            <label class="block text-sm font-medium text-stone-700 mb-1.5">
              Nombre del local
            </label>
            <input
              v-model="config.name"
              type="text"
              maxlength="100"
              placeholder="Ej: Bodegón Demo"
              class="w-full px-3.5 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-stone-700 mb-1.5">
              URL del logo
            </label>
            <input
              v-model="config.logoUrl"
              type="url"
              maxlength="2048"
              placeholder="https://..."
              class="w-full px-3.5 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
            />
            <p class="text-xs text-stone-400 mt-1.5">
              Por ahora podés ingresar una URL de imagen.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label class="block text-sm font-medium text-stone-700 mb-1.5">
                Teléfono
              </label>
              <input
                v-model="config.phone"
                type="tel"
                maxlength="30"
                placeholder="Ej: 1123456789"
                class="w-full px-3.5 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-stone-700 mb-1.5">
                Dirección
              </label>
              <input
                v-model="config.address"
                type="text"
                maxlength="200"
                placeholder="Ej: Av. Siempre Viva 123"
                class="w-full px-3.5 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- HORARIOS -->
      <section
        class="bg-white border border-stone-200 rounded-2xl overflow-hidden"
      >
        <div class="flex items-center gap-3 p-5 border-b border-stone-100">
          <div class="p-2.5 rounded-xl bg-stone-100 text-stone-700">
            <Clock3 :size="21" />
          </div>

          <div>
            <h2 class="font-semibold text-stone-900">Horarios de atención</h2>
            <p class="text-xs text-stone-500 mt-0.5">
              Configurá cuándo está abierto tu local.
            </p>
          </div>
        </div>

        <div class="p-5 space-y-6">
          <div>
            <label class="block text-sm font-medium text-stone-700 mb-2">
              Modo de apertura
            </label>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                @click="config.opening.mode = 'automatic'"
                :class="
                  config.opening.mode === 'automatic'
                    ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                    : 'border-stone-200 hover:border-stone-400'
                "
                class="text-left p-4 rounded-xl border transition-colors"
              >
                <p class="text-sm font-semibold text-stone-900">Automático</p>
                <p class="text-xs text-stone-500 mt-1">
                  El estado del local depende de los horarios configurados.
                </p>
              </button>

              <button
                type="button"
                @click="config.opening.mode = 'manual'"
                :class="
                  config.opening.mode === 'manual'
                    ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                    : 'border-stone-200 hover:border-stone-400'
                "
                class="text-left p-4 rounded-xl border transition-colors"
              >
                <p class="text-sm font-semibold text-stone-900">Manual</p>
                <p class="text-xs text-stone-500 mt-1">
                  El administrador decide cuándo abrir o cerrar.
                </p>
              </button>
            </div>
          </div>

          <div
            v-if="config.opening.mode === 'manual'"
            class="p-4 rounded-xl bg-stone-50"
          >
            <label class="block text-sm font-medium text-stone-700 mb-2">
              Estado del local
            </label>

            <div class="flex gap-3">
              <button
                type="button"
                @click="config.opening.manualStatus = 'open'"
                :class="
                  config.opening.manualStatus === 'open'
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-white text-stone-600 border-stone-200'
                "
                class="flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors"
              >
                Abierto
              </button>

              <button
                type="button"
                @click="config.opening.manualStatus = 'closed'"
                :class="
                  config.opening.manualStatus === 'closed'
                    ? 'bg-stone-800 text-white border-stone-800'
                    : 'bg-white text-stone-600 border-stone-200'
                "
                class="flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors"
              >
                Cerrado
              </button>
            </div>
          </div>

          <div>
            <div class="mb-4">
              <h3 class="text-sm font-semibold text-stone-900">
                Horarios semanales
              </h3>
              <p class="text-xs text-stone-500 mt-1">
                Podés configurar más de una franja por día.
              </p>
            </div>

            <div class="space-y-4">
              <div
                v-for="day in days"
                :key="day.key"
                class="border border-stone-200 rounded-xl p-4"
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <input
                      v-model="config.opening.schedule[day.key].enabled"
                      type="checkbox"
                      class="w-4 h-4 accent-stone-900"
                      :id="`day-of-week-${day.key}`"
                    />

                    <label
                      :for="`day-of-week-${day.key}`"
                      class="text-sm font-semibold text-stone-800"
                    >
                      {{ day.label }}
                    </label>
                  </div>

                  <button
                    v-if="config.opening.schedule[day.key].enabled"
                    type="button"
                    @click="addPeriod(day.key)"
                    class="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-stone-950"
                  >
                    <Plus :size="16" />
                    Agregar horario
                  </button>
                </div>

                <div
                  v-if="config.opening.schedule[day.key].enabled"
                  class="mt-4 space-y-3"
                >
                  <div
                    v-for="(period, index) in config.opening.schedule[day.key]
                      .periods"
                    :key="index"
                    class="flex items-end gap-2"
                  >
                    <div class="flex-1 min-w-0">
                      <label class="block text-xs text-stone-500 mb-1.5">
                        Apertura
                      </label>
                      <input
                        v-model="period.open"
                        type="time"
                        class="w-full min-w-0 px-2 py-2.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
                      />
                    </div>

                    <div class="flex-1 min-w-0">
                      <label class="block text-xs text-stone-500 mb-1.5">
                        Cierre
                      </label>
                      <input
                        v-model="period.close"
                        type="time"
                        class="w-full min-w-0 px-2 py-2.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
                      />
                    </div>

                    <button
                      type="button"
                      @click="removePeriod(day.key, index)"
                      aria-label="Eliminar horario"
                      class="shrink-0 p-2.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 :size="18" />
                    </button>
                  </div>

                  <p
                    v-if="config.opening.schedule[day.key].periods.length === 0"
                    class="text-xs text-stone-400"
                  >
                    No hay horarios configurados.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- MODALIDADES DE PEDIDO -->
      <section
        class="bg-white border border-stone-200 rounded-2xl overflow-hidden"
      >
        <div class="flex items-center gap-3 p-5 border-b border-stone-100">
          <div class="p-2.5 rounded-xl bg-stone-100 text-stone-700">
            <Truck :size="21" />
          </div>

          <div>
            <h2 class="font-semibold text-stone-900">Modalidades de pedido</h2>
            <p class="text-xs text-stone-500 mt-0.5">
              Definí cómo pueden recibir los pedidos.
            </p>
          </div>
        </div>

        <div class="p-5 space-y-5">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-sm font-semibold text-stone-800">Delivery</p>
              <p class="text-xs text-stone-500 mt-1">
                El local entrega los pedidos a domicilio.
              </p>
            </div>

            <input
              v-model="config.ordering.delivery.enabled"
              type="checkbox"
              class="w-5 h-5 accent-stone-900"
            />
          </div>

          <div
            v-if="config.ordering.delivery.enabled"
            class="pl-4 border-l-2 border-stone-200"
          >
            <label class="block text-sm font-medium text-stone-700 mb-1.5">
              Costo de envío
            </label>

            <div class="relative max-w-xs">
              <span
                class="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-stone-500"
              >
                $
              </span>

              <input
                v-model.number="config.ordering.delivery.fee"
                type="number"
                min="0"
                step="1"
                class="w-full pl-8 pr-3.5 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
            </div>
          </div>

          <div class="border-t border-stone-100" />

          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-sm font-semibold text-stone-800">
                Retiro en el local
              </p>
              <p class="text-xs text-stone-500 mt-1">
                El cliente retira personalmente su pedido.
              </p>
            </div>

            <input
              v-model="config.ordering.pickup.enabled"
              type="checkbox"
              class="w-5 h-5 accent-stone-900"
            />
          </div>

          <p v-if="!hasOrderingMethod" class="text-xs text-red-600">
            Debés habilitar al menos una modalidad de pedido.
          </p>
        </div>
      </section>

      <!-- MEDIOS DE PAGO -->
      <section
        class="bg-white border border-stone-200 rounded-2xl overflow-hidden"
      >
        <div class="flex items-center gap-3 p-5 border-b border-stone-100">
          <div class="p-2.5 rounded-xl bg-stone-100 text-stone-700">
            <CreditCard :size="21" />
          </div>

          <div>
            <h2 class="font-semibold text-stone-900">Medios de pago</h2>
            <p class="text-xs text-stone-500 mt-0.5">
              Seleccioná los medios de pago aceptados.
            </p>
          </div>
        </div>

        <div class="p-5 space-y-5">
          <label class="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p class="text-sm font-semibold text-stone-800">Efectivo</p>
              <p class="text-xs text-stone-500 mt-1">
                Pago al recibir o retirar el pedido.
              </p>
            </div>

            <input
              v-model="config.paymentMethods.cash"
              type="checkbox"
              class="w-5 h-5 accent-stone-900"
            />
          </label>

          <div class="border-t border-stone-100" />

          <div class="space-y-4">
            <label
              class="flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p class="text-sm font-semibold text-stone-800">
                  Transferencia / Envío de dinero
                </p>
                <p class="text-xs text-stone-500 mt-1">
                  Transferencias bancarias o envíos de dinero desde billeteras
                  virtuales.
                </p>
              </div>

              <input
                v-model="config.paymentMethods.bankTransfer.enabled"
                type="checkbox"
                class="w-5 h-5 accent-stone-900"
              />
            </label>

            <div
              v-if="config.paymentMethods.bankTransfer.enabled"
              class="pl-4 border-l-2 border-stone-200"
            >
              <label class="block text-sm font-medium text-stone-700 mb-1.5">
                Alias para recibir pagos
              </label>

              <input
                v-model="config.paymentMethods.bankTransfer.alias"
                type="text"
                maxlength="100"
                placeholder="Ej: MI.LOCAL.PAGOS"
                class="w-full px-3.5 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
              />

              <p class="text-xs text-stone-400 mt-1.5">
                Este alias se mostrará al cliente cuando seleccione esta
                modalidad de pago.
              </p>
            </div>
          </div>

          <div class="border-t border-stone-100" />

          <div class="flex items-start justify-between gap-4">
            <div>
              <div class="flex items-center gap-2">
                <p class="text-sm font-semibold text-stone-800">Mercado Pago</p>

                <span
                  class="text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-amber-50 text-amber-700"
                >
                  Próximamente
                </span>
              </div>

              <p class="text-xs text-stone-500 mt-1">
                Próximamente podrás recibir pagos directamente desde PonFood.
              </p>

              <p class="text-xs text-stone-400 mt-2">
                Mientras tanto, podés compartir links de pago manualmente por
                WhatsApp.
              </p>
            </div>

            <input
              v-model="config.paymentMethods.mercadoPago"
              type="checkbox"
              disabled
              class="w-5 h-5 accent-stone-900 opacity-40 cursor-not-allowed"
            />
          </div>
        </div>
      </section>

      <!-- GUARDAR -->
      <div
        class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <p class="text-xs text-stone-400">
          Recordá guardar los cambios antes de salir.
        </p>

        <button
          type="button"
          @click="saveConfig"
          :disabled="isSaving || !hasOrderingMethod"
          class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <LoaderCircle v-if="isSaving" :size="18" class="animate-spin" />
          <Save v-else :size="18" />

          {{ isSaving ? 'Guardando...' : 'Guardar cambios' }}
        </button>
      </div>
    </template>
  </div>
</template>
