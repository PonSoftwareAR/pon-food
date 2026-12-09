<script setup lang="ts">
import { Hamburger, ShoppingCart } from 'lucide-vue-next';
</script>

<template>
  <header class="bg-white border-b border-stone-200">
    <div class="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
      <NuxtLink to="/" class="flex items-center gap-2">
        <span class="text-2xl">
          <Hamburger :size="20"></Hamburger>
        </span>
        <span class="text-xl font-bold text-stone-900"> PonFood </span>
      </NuxtLink>

      <nav class="flex items-center gap-5">
        <NuxtLink
          to="/"
          class="text-sm font-medium text-stone-600 hover:text-orange-600"
        >
          Inicio
        </NuxtLink>

        <NuxtLink
          to="/carrito"
          class="flex items-center gap-2 text-sm font-semibold text-stone-800"
        >
          <span>
            <ShoppingCart :size="20"></ShoppingCart>
          </span>
          Mi pedido
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>
