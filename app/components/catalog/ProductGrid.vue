<script setup lang="ts">
import type { Product } from '~~/shared/types/product';

defineProps<{
  products: Product[];
}>();
</script>

<template>
  <div v-if="products.length" class="flex flex-col gap-3">
    <ProductCard
      v-for="product in products"
      :key="product.slug"
      :product="product"
    />
  </div>

  <div
    v-else
    class="flex flex-col items-center justify-center py-12 text-center"
  >
    <p class="text-stone-500 text-sm">
      No hay productos disponibles en esta categoría.
    </p>
  </div>
</template>
