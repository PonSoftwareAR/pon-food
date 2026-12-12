<script setup lang="ts">
import { ShoppingBag, ArrowRight } from 'lucide-vue-next';

const cart = useCartStore();

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="translate-y-full opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="translate-y-full opacity-0"
  >
    <div
      v-if="!cart.isEmpty"
      class="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div class="max-w-6xl mx-auto px-4 py-3">
        <NuxtLink
          to="/carrito"
          class="flex items-center justify-between gap-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-4 py-3 transition"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="relative shrink-0">
              <ShoppingBag :size="24" />
              <span
                class="absolute -top-2 -right-2 bg-white text-orange-600 rounded-full min-w-5 h-5 px-1 flex items-center justify-center text-xs font-bold"
              >
                {{ cart.itemCount }}
              </span>
            </div>

            <div class="min-w-0">
              <p class="text-xs text-orange-100">
                {{ cart.itemCount }}
                {{ cart.itemCount === 1 ? 'producto' : 'productos' }}
              </p>
              <p class="font-bold text-lg leading-tight">
                {{ formatPrice(cart.subtotal) }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <span class="text-sm font-semibold"> Ver pedido </span>
            <ArrowRight :size="19" />
          </div>
        </NuxtLink>
      </div>
    </div>
  </Transition>
</template>
