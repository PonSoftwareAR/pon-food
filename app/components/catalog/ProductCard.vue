<script setup lang="ts">
import { Utensils } from 'lucide-vue-next';
import type { Product } from '~~/shared/types/product';

defineProps<{
  product: Product;
}>();

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
</script>

<template>
  <NuxtLink
    :to="`/producto/${product.slug}`"
    class="flex gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm transition hover:border-orange-200 hover:shadow-md sm:gap-4 sm:p-4"
  >
    <!-- Product image -->
    <div
      class="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-28 sm:w-28"
    >
      <img
        v-if="product.image"
        :src="product.image"
        :alt="product.name"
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
    <div class="flex min-w-0 flex-1 flex-col justify-center">
      <h3 class="font-semibold text-stone-900">
        {{ product.name }}
      </h3>

      <p class="mt-1 line-clamp-2 text-sm text-stone-500">
        {{ product.description }}
      </p>

      <p class="mt-2 font-bold text-stone-900">
        {{ formatPrice(product.price) }}
      </p>

      <p
        v-if="!product.isAvailable"
        class="mt-1 text-xs font-medium text-red-500"
      >
        No disponible
      </p>
    </div>
  </NuxtLink>
</template>
