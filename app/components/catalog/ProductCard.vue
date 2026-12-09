<script setup lang="ts">
import { Plus, Utensils } from 'lucide-vue-next';

defineProps<{
  product: {
    name: string;
    description: string;
    price: number;
    image?: string;
    slug: string;
  };
}>();

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
</script>

<template>
  <article
    class="bg-white rounded-2xl overflow-hidden border border-stone-200 hover:shadow-lg transition"
  >
    <NuxtLink :to="`/producto/${product.slug}`">
      <div class="aspect-[4/3] bg-orange-50 overflow-hidden">
        <img
          v-if="product.image"
          :src="product.image"
          :alt="product.name"
          class="w-full h-full object-cover"
        />
        <div
          v-else
          class="w-full h-full flex items-center justify-center text-5xl"
        >
          <Utensils :size="48" :stroke-width="1.5" />
        </div>
      </div>

      <div class="p-4">
        <h3 class="font-bold text-stone-900">
          {{ product.name }}
        </h3>

        <p class="text-sm text-stone-500 mt-1 line-clamp-2">
          {{ product.description }}
        </p>

        <div class="mt-4 flex items-center justify-between">
          <span class="font-bold text-lg text-stone-900">
            {{ formatPrice(product.price) }}
          </span>

          <span
            class="rounded-full bg-orange-500 text-white w-9 h-9 flex items-center justify-center"
          >
            <Plus :size="20" />
          </span>
        </div>
      </div>
    </NuxtLink>
  </article>
</template>
