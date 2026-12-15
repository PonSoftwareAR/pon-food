<script setup lang="ts">
import { computed } from 'vue';
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Tags,
  Settings,
  LogOut,
  Utensils,
  Store,
  ArrowLeft,
} from 'lucide-vue-next';

const route = useRoute();

const isLoginPage = computed(() => route.path === '/admin/login');

const navigation = [
  {
    label: 'Inicio',
    to: '/admin',
    icon: LayoutDashboard,
  },
  {
    label: 'Pedidos',
    to: '/admin/pedidos',
    icon: ClipboardList,
  },
  {
    label: 'Productos',
    to: '/admin/productos',
    icon: Package,
  },
  {
    label: 'Categorías',
    to: '/admin/categorias',
    icon: Tags,
  },
  {
    label: 'Configuración',
    to: '/admin/configuracion',
    icon: Settings,
  },
];

const mobileNavigation = navigation;

const isActive = (path: string) => {
  if (path === '/admin') {
    return route.path === '/admin';
  }

  return route.path === path || route.path.startsWith(`${path}/`);
};

async function logout() {
  try {
    await $fetch('/api/admin/auth/logout', {
      method: 'POST',
    });
  } finally {
    await navigateTo('/admin/login');
  }
}
</script>

<template>
  <div class="min-h-screen bg-stone-100 flex flex-col">
    <!-- Header -->
    <header
      class="h-16 shrink-0 bg-white border-b border-stone-200 sticky top-0 z-30"
    >
      <div class="h-full px-4 sm:px-6 flex items-center justify-between">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <div
            class="w-9 h-9 rounded-xl bg-stone-900 text-white flex items-center justify-center"
          >
            <Utensils :size="19" />
          </div>

          <div>
            <p class="font-bold text-stone-900 leading-tight">PonFood</p>
            <p class="text-[11px] text-stone-400 leading-tight">
              Administración
            </p>
          </div>
        </NuxtLink>

        <div class="flex items-center gap-3">
          <NuxtLink
            v-if="isLoginPage"
            to="/"
            class="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft :size="16" />
            <span class="hidden sm:inline">Volver al sitio</span>
          </NuxtLink>

          <button
            v-else
            type="button"
            @click="logout"
            class="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-red-600 transition-colors"
          >
            <LogOut :size="17" />
            <span class="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Login: layout independiente, sin navegación administrativa -->
    <main
      v-if="isLoginPage"
      class="flex-1 flex items-center justify-center px-4 py-12"
    >
      <slot />
    </main>

    <!-- Panel administrativo -->
    <div v-else class="flex-1 flex">
      <!-- Sidebar desktop -->
      <aside
        class="hidden lg:flex w-64 shrink-0 bg-white border-r border-stone-200 flex-col"
      >
        <div class="p-4">
          <p
            class="text-xs font-semibold uppercase tracking-wider text-stone-400 px-3 mb-3"
          >
            Menú principal
          </p>

          <nav class="space-y-1">
            <NuxtLink
              v-for="item in navigation"
              :key="item.to"
              :to="item.to"
              class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              :class="
                isActive(item.to)
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              "
            >
              <component :is="item.icon" :size="19" />
              {{ item.label }}
            </NuxtLink>
          </nav>
        </div>

        <div class="mt-auto p-4">
          <div class="rounded-xl bg-stone-100 p-4">
            <div class="flex items-center gap-2 text-stone-700">
              <Store :size="17" />
              <span class="text-sm font-semibold">PonFood</span>
            </div>
            <p class="text-xs text-stone-500 mt-2">
              Gestioná tu negocio desde un solo lugar.
            </p>
          </div>
        </div>
      </aside>

      <!-- Contenido -->
      <main class="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
        <div class="max-w-7xl mx-auto">
          <slot />
        </div>
      </main>

      <!-- Navegación inferior mobile -->
      <nav
        class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200"
      >
        <div class="grid grid-cols-5 h-[68px]">
          <NuxtLink
            v-for="item in mobileNavigation"
            :key="item.to"
            :to="item.to"
            class="flex flex-col items-center justify-center gap-1 transition-colors"
            :class="isActive(item.to) ? 'text-stone-900' : 'text-stone-400'"
          >
            <component :is="item.icon" :size="21" />
            <span class="text-[10px] font-medium">
              {{ item.label === 'Configuración' ? 'Ajustes' : item.label }}
            </span>
          </NuxtLink>
        </div>
      </nav>
    </div>
  </div>
</template>
