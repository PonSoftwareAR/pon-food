<script setup lang="ts">
import { Minus, Plus, Trash2, Utensils, Pencil } from 'lucide-vue-next';

import type { CartItem as CartItemType } from '~/types/cart';

const props = defineProps<{
  item: CartItemType;
}>();

const cart = useCartStore();

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);

function increase() {
  cart.increaseQuantity(props.item.id);
}

function decrease() {
  cart.decreaseQuantity(props.item.id);
}

function remove() {
  cart.removeItem(props.item.id);
}

const editUrl = computed(() => ({
  path: `/producto/${props.item.product.slug}`,
  query: { edit: props.item.id },
}));
</script>

<template>
  <article
    class="flex gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4"
  >
    <!-- Product image -->
    <div
      class="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-28 sm:w-28"
    >
      <img
        v-if="item.product.image"
        :src="item.product.image"
        :alt="item.product.name"
        class="h-full w-full object-cover"
      />

      <div
        v-else
        class="flex h-full w-full items-center justify-center text-stone-400"
      >
        <Utensils :size="28" />
      </div>
    </div>

    <!-- Product information -->
    <div class="flex min-w-0 flex-1 flex-col justify-between">
      <div>
        <h2 class="font-semibold leading-tight text-stone-900">
          {{ item.product.name }}
        </h2>

        <p class="mt-1 text-sm text-stone-500">
          {{ formatPrice(item.unitPrice) }} c/u
        </p>

        <!-- Selected options -->
        <div v-if="item.selectedOptions.length" class="mt-2 space-y-1">
          <p
            v-for="option in item.selectedOptions"
            :key="`${option.groupId}-${option.optionId}`"
            class="text-xs text-stone-500"
          >
            {{ option.name }}
            <span v-if="option.price > 0">
              (+{{ formatPrice(option.price) }})
            </span>
          </p>
        </div>

        <!-- Edit product -->
        <NuxtLink
          :to="editUrl"
          class="mt-2 inline-flex items-center gap-1 text-xs font-medium text-orange-600 transition hover:text-orange-700"
        >
          <Pencil :size="13" />
          Editar
        </NuxtLink>
      </div>

      <div class="mt-3 flex items-center justify-between gap-2">
        <!-- Quantity controls -->
        <div
          class="flex items-center gap-3 rounded-xl border border-stone-200 px-2 py-1.5"
        >
          <button
            type="button"
            :aria-label="`Quitar una unidad de ${item.product.name}`"
            class="flex h-6 w-6 items-center justify-center text-stone-600 transition hover:text-orange-600"
            @click="decrease"
          >
            <Minus :size="16" />
          </button>

          <span
            class="min-w-4 text-center text-sm font-semibold text-stone-900"
          >
            {{ item.quantity }}
          </span>

          <button
            type="button"
            :aria-label="`Agregar una unidad de ${item.product.name}`"
            class="flex h-6 w-6 items-center justify-center text-stone-600 transition hover:text-orange-600"
            @click="increase"
          >
            <Plus :size="16" />
          </button>
        </div>

        <!-- Item subtotal -->
        <span class="text-sm font-bold text-stone-900">
          {{ formatPrice(item.unitPrice * item.quantity) }}
        </span>

        <!-- Remove product -->
        <button
          type="button"
          :aria-label="`Eliminar ${item.product.name} del carrito`"
          class="rounded-lg p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-500"
          @click="remove"
        >
          <Trash2 :size="17" />
        </button>
      </div>
    </div>
  </article>
</template>
