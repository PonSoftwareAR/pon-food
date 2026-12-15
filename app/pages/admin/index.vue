<script setup lang="ts">
import {
  ClipboardList,
  Package,
  Tags,
  Settings,
  ArrowRight,
  ShoppingBag,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
});

const sections = [
  {
    title: 'Pedidos',
    description: 'Consultá los pedidos y gestioná su estado.',
    to: '/admin/pedidos',
    icon: ClipboardList,
    primary: true,
  },
  {
    title: 'Productos',
    description: 'Administrá los productos de tu menú.',
    to: '/admin/productos',
    icon: Package,
    primary: false,
  },
  {
    title: 'Categorías',
    description: 'Organizá las categorías del menú.',
    to: '/admin/categorias',
    icon: Tags,
    primary: false,
  },
  {
    title: 'Configuración',
    description: 'Configurá los datos y las opciones del local.',
    to: '/admin/configuracion',
    icon: Settings,
    primary: false,
  },
];
</script>

<template>
  <div class="space-y-7">
    <!-- Bienvenida -->
    <section>
      <p class="text-sm text-stone-500 mb-1">Panel de administración</p>

      <h1 class="text-2xl sm:text-3xl font-bold text-stone-900">
        ¡Bienvenido!
      </h1>

      <p class="text-sm text-stone-500 mt-2">
        Desde acá podés gestionar tu negocio.
      </p>
    </section>

    <!-- Acceso destacado a pedidos -->
    <NuxtLink
      to="/admin/pedidos"
      class="group block bg-stone-900 rounded-2xl p-5 sm:p-6 text-white hover:bg-stone-800 transition-colors"
    >
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 text-stone-300 mb-3">
            <ShoppingBag :size="19" />
            <span class="text-sm font-medium">Gestión diaria</span>
          </div>

          <h2 class="text-xl sm:text-2xl font-bold">Gestionar pedidos</h2>

          <p class="text-sm text-stone-300 mt-2 max-w-md">
            Revisá los pedidos recibidos, contactá a tus clientes y actualizá
            sus estados.
          </p>

          <span
            class="inline-flex items-center gap-2 mt-5 text-sm font-semibold"
          >
            Ir a pedidos
            <ArrowRight
              :size="17"
              class="group-hover:translate-x-1 transition-transform"
            />
          </span>
        </div>

        <div
          class="hidden sm:flex w-16 h-16 rounded-2xl bg-white/10 items-center justify-center shrink-0"
        >
          <ClipboardList :size="32" />
        </div>
      </div>
    </NuxtLink>

    <!-- Secciones -->
    <section>
      <div class="mb-4">
        <h2 class="text-lg font-bold text-stone-900">Gestión del negocio</h2>
        <p class="text-sm text-stone-500 mt-1">
          Accedé a las diferentes secciones del panel.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <NuxtLink
          v-for="section in sections"
          :key="section.to"
          :to="section.to"
          class="group bg-white border border-stone-200 rounded-xl p-4 hover:border-stone-400 hover:shadow-sm transition-all"
        >
          <div class="flex items-center justify-between mb-4">
            <div
              class="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center"
            >
              <component :is="section.icon" :size="21" />
            </div>

            <ArrowRight
              :size="17"
              class="text-stone-300 group-hover:text-stone-700 group-hover:translate-x-1 transition-all"
            />
          </div>

          <h3 class="font-semibold text-stone-900">
            {{ section.title }}
          </h3>

          <p class="text-sm text-stone-500 mt-1 leading-relaxed">
            {{ section.description }}
          </p>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
