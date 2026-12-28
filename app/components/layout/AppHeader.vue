<script setup lang="ts">
import { Hamburger, ShoppingCart, PackageCheck } from 'lucide-vue-next';

const { config: storeConfig } = await useStoreSettings();
</script>

<template>
  <header class="border-b border-stone-200 bg-white">
    <div
      class="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16"
    >
      <!-- Logo -->
      <NuxtLink to="/" class="flex min-w-0 items-center gap-2">
        <img
          v-if="storeConfig?.logoUrl"
          :src="storeConfig.logoUrl"
          :alt="`Logo de ${storeConfig.name || 'PonFood'}`"
          class="h-9 max-w-28 object-contain"
        />

        <Hamburger v-else :size="20" class="shrink-0 text-stone-900" />

        <span class="text-lg font-bold text-stone-900"> PonFood </span>
      </NuxtLink>

      <!-- Navegación -->
      <nav class="flex shrink-0 items-center gap-3 sm:gap-5">
        <NuxtLink
          to="/"
          class="text-sm font-medium text-stone-600 transition hover:text-orange-600"
          active-class="!text-orange-600"
          exact-active-class="!text-orange-600"
        >
          Menú
        </NuxtLink>

        <NuxtLink
          to="/carrito"
          class="flex items-center gap-1.5 text-sm font-semibold text-stone-700 transition hover:text-orange-600"
          active-class="!text-orange-600"
        >
          <span>Carrito</span>
        </NuxtLink>

        <NuxtLink
          to="/pedido"
          class="flex items-center gap-1.5 text-sm font-semibold text-stone-700 transition hover:text-orange-600"
          active-class="!text-orange-600"
        >
          <span>Mi pedido</span>
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>
