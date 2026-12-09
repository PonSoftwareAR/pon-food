<script setup lang="ts">
import { MapPin, Clock3 } from 'lucide-vue-next';

const categories = [
  { name: 'Todos', slug: '' },
  { name: 'Milanesas', slug: 'milanesas' },
  { name: 'Empanadas', slug: 'empanadas' },
  { name: 'Sándwiches', slug: 'sandwiches' },
  { name: 'Pastas', slug: 'pastas' },
];

const products = [
  {
    name: 'Milanesa napolitana',
    description: 'Con salsa de tomate, jamón y mozzarella.',
    price: 9500,
    slug: 'milanesa-napolitana',
  },
  {
    name: 'Empanadas de carne',
    description: 'Jugosas, caseras y recién horneadas.',
    price: 1800,
    slug: 'empanadas-carne',
  },
  {
    name: 'Sándwich de milanesa',
    description: 'Con lechuga, tomate y aderezos.',
    price: 8500,
    slug: 'sandwich-milanesa',
  },
  {
    name: 'Ravioles con tuco',
    description: 'Pasta casera con salsa tradicional.',
    price: 9000,
    slug: 'ravioles-tuco',
  },
];

const activeCategory = ref('');
</script>

<template>
  <div>
    <!-- Hero compacto -->
    <section class="bg-stone-900 text-white">
      <div class="max-w-6xl mx-auto px-4 py-6 md:py-9">
        <span
          class="text-orange-400 text-xs font-semibold uppercase tracking-wider"
        >
          Bodegón · Comida casera
        </span>

        <h1 class="text-2xl md:text-4xl font-bold mt-2">
          ¿Qué vamos a comer hoy?
        </h1>

        <p class="text-stone-300 text-sm mt-1">
          Tus platos favoritos, a un pedido de distancia.
        </p>
      </div>
    </section>

    <div class="max-w-6xl mx-auto">
      <!-- Información del local -->
      <section class="px-4 py-3 border-b border-stone-200">
        <div class="flex items-center gap-5 text-xs text-stone-500">
          <span class="flex items-center gap-1.5">
            <MapPin :size="15" />
            Delivery y retiro
          </span>

          <span class="flex items-center gap-1.5">
            <Clock3 :size="15" />
            Consultar horarios
          </span>
        </div>
      </section>

      <!-- Menú -->
      <section id="menu" class="pt-5">
        <div class="px-4">
          <h2 class="text-xl font-bold text-stone-900">Nuestro menú</h2>
          <p class="text-sm text-stone-500 mt-1">Elegí tus favoritos.</p>
        </div>

        <!-- Categorías -->
        <div
          class="sticky top-0 z-20 bg-stone-50 border-b border-stone-200 mt-4"
        >
          <div class="flex gap-2 overflow-x-auto px-4 py-3">
            <button
              v-for="category in categories"
              :key="category.slug"
              @click="activeCategory = category.slug"
              class="shrink-0 rounded-full px-4 py-2 text-sm font-medium transition"
              :class="
                activeCategory === category.slug
                  ? 'bg-orange-500 text-white'
                  : 'bg-white border border-stone-200 text-stone-700'
              "
            >
              {{ category.name }}
            </button>
          </div>
        </div>

        <!-- Productos -->
        <div class="px-4 pt-5 pb-10">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-stone-900">
              {{
                activeCategory
                  ? categories.find((c) => c.slug === activeCategory)?.name
                  : 'Todos los productos'
              }}
            </h3>

            <span class="text-xs text-stone-500">
              {{ products.length }} productos
            </span>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
            <ProductCard
              v-for="product in products"
              :key="product.slug"
              :product="product"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
