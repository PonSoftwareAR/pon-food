<script setup lang="ts">
import { Minus, Plus, ShoppingBag } from 'lucide-vue-next';

const props = defineProps<{
  quantity: number;
  totalPrice: number;
  canAddToCart: boolean;
  isEditing: boolean;
  isAvailable: boolean;
  isOpen: boolean;
  settingsPending: boolean;
}>();

const emit = defineEmits<{
  'update:quantity': [value: number];
  submit: [];
}>();

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);

function decreaseQuantity() {
  if (props.quantity > 1) {
    emit('update:quantity', props.quantity - 1);
  }
}

function increaseQuantity() {
  emit('update:quantity', props.quantity + 1);
}
</script>

<template>
  <div
    class="fixed bottom-0 inset-x-0 z-50 border-t border-stone-200 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
  >
    <div class="mx-auto max-w-3xl px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="flex items-center rounded-xl border border-stone-200">
            <button
              type="button"
              class="flex h-10 w-10 items-center justify-center text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="quantity <= 1"
              aria-label="Restar cantidad"
              @click="decreaseQuantity"
            >
              <Minus :size="18" />
            </button>

            <span
              class="min-w-8 text-center text-sm font-semibold tabular-nums"
            >
              {{ quantity }}
            </span>

            <button
              type="button"
              class="flex h-10 w-10 items-center justify-center text-stone-700 transition hover:bg-stone-100"
              aria-label="Sumar cantidad"
              @click="increaseQuantity"
            >
              <Plus :size="18" />
            </button>
          </div>

          <div class="min-w-0">
            <p class="text-xs text-stone-500">Total</p>

            <p
              class="whitespace-nowrap text-lg font-bold text-stone-900 tabular-nums"
            >
              {{ formatPrice(totalPrice) }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!canAddToCart"
          @click="emit('submit')"
        >
          <ShoppingBag :size="18" />

          <span>
            {{ isEditing ? 'Guardar' : 'Agregar' }}
          </span>
        </button>
      </div>

      <p
        v-if="!settingsPending && !isOpen"
        class="mt-2 text-center text-xs text-amber-700"
      >
        El local está cerrado y no recibe pedidos.
      </p>

      <p
        v-else-if="!isAvailable"
        class="mt-2 text-center text-xs text-stone-500"
      >
        Este producto no está disponible.
      </p>
    </div>
  </div>
</template>
