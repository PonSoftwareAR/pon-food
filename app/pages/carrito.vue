<script setup lang="ts">
import { ArrowLeft, ArrowRight, ShoppingBag, Utensils } from 'lucide-vue-next';

definePageMeta({
  layout: 'checkout',
});

const cart = useCartStore();

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
</script>

<template>
  <div class="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
    <!-- Header -->
    <div class="mb-6">
      <NuxtLink
        to="/"
        class="mb-4 inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-stone-900"
      >
        <ArrowLeft :size="16" />
        Seguir explorando
      </NuxtLink>

      <div class="flex items-center gap-3">
        <div
          class="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-100 text-orange-600"
        >
          <ShoppingBag :size="22" />
        </div>

        <div>
          <h1 class="text-2xl font-bold tracking-tight text-stone-900">
            Tu pedido
          </h1>
          <p class="text-sm text-stone-500">
            {{ cart.itemCount }}
            {{ cart.itemCount === 1 ? 'producto' : 'productos' }}
          </p>
        </div>
      </div>
    </div>

    <!-- Empty cart -->
    <div
      v-if="cart.isEmpty"
      class="rounded-3xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm"
    >
      <div
        class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 text-stone-400"
      >
        <ShoppingBag :size="30" />
      </div>

      <h2 class="text-lg font-semibold text-stone-900">
        Tu carrito está vacío
      </h2>

      <p class="mx-auto mt-2 max-w-xs text-sm text-stone-500">
        Todavía no agregaste productos. Explorá nuestro menú y elegí algo rico.
      </p>

      <NuxtLink
        to="/"
        class="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700"
      >
        <Utensils :size="18" />
        Ver menú
      </NuxtLink>
    </div>

    <!-- Cart items -->
    <template v-else>
      <div class="space-y-3">
        <CartItem v-for="item in cart.items" :key="item.id" :item="item" />
      </div>

      <!-- Order summary -->
      <section
        class="mt-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <h2 class="text-base font-semibold text-stone-900">
          Resumen del pedido
        </h2>

        <div
          class="mt-4 flex items-center justify-between text-sm text-stone-600"
        >
          <span>Subtotal ({{ cart.itemCount }} productos)</span>
          <span>{{ formatPrice(cart.subtotal) }}</span>
        </div>

        <div class="my-4 border-t border-stone-100" />

        <div class="flex items-center justify-between">
          <span class="font-semibold text-stone-900">Total parcial</span>
          <span class="text-xl font-bold text-stone-900">
            {{ formatPrice(cart.subtotal) }}
          </span>
        </div>

        <p class="mt-2 text-xs text-stone-400">
          El costo de envío, si corresponde, se calculará en el siguiente paso.
        </p>

        <NuxtLink
          to="/checkout"
          class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3.5 font-semibold text-white transition hover:bg-orange-700"
        >
          Continuar con el pedido
          <ArrowRight :size="18" />
        </NuxtLink>
      </section>
    </template>
  </div>
</template>
