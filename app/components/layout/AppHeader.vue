<script setup lang="ts">
import { Hamburger, ShoppingCart } from 'lucide-vue-next';
</script>

<template>
  <header class="border-b border-stone-200 bg-white">
    <div
      class="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16"
    >
      <NuxtLink to="/" class="flex items-center gap-2">
        <Hamburger :size="20" class="text-stone-900" />

        <span class="text-lg font-bold text-stone-900"> PonFood </span>
      </NuxtLink>

      <nav class="flex items-center gap-4 sm:gap-5">
        <NuxtLink
          to="/"
          class="text-sm font-medium text-stone-600 transition hover:text-orange-600"
        >
          Inicio
        </NuxtLink>

        <NuxtLink
          to="/carrito"
          class="flex items-center gap-1.5 text-sm font-semibold text-stone-800"
        >
          <ShoppingCart :size="19" />
          <span>Mi pedido</span>
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>
