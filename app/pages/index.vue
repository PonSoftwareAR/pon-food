<script setup lang="ts">
import { MapPin, Search, X, Phone } from 'lucide-vue-next';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';

import type { MenuResponse } from '~~/shared/types/menu';

const {
  data: menu,
  pending: menuPending,
  error: menuError,
} = await useFetch<MenuResponse>('/api/menu');

const {
  config: storeConfig,
  pending: settingsPending,
  openingStatus,
  isOpen,
  statusLabel,
  statusDescription,
  availableServices,
} = await useStoreSettings();

const searchQuery = ref('');
const activeCategory = ref('');

const isLoading = computed(() => menuPending.value);
const hasError = computed(() => !!menuError.value);

const totalProducts = computed(() => {
  return (menu.value?.categories ?? []).reduce(
    (total, category) => total + category.products.length,
    0,
  );
});

// Normaliza texto para ignorar mayúsculas y acentos.
function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Filtra los productos dentro de cada categoría.
const filteredCategories = computed(() => {
  const categories = menu.value?.categories ?? [];
  const search = normalizeText(searchQuery.value);

  return categories
    .map((category) => ({
      ...category,
      products: category.products.filter((product) => {
        const searchableText = normalizeText(
          `${product.name} ${product.description}`,
        );

        return !search || searchableText.includes(search);
      }),
    }))
    .filter((category) => category.products.length > 0);
});

const filteredProductCount = computed(() => {
  return filteredCategories.value.reduce(
    (total, category) => total + category.products.length,
    0,
  );
});

// Navegación hacia una categoría.
function scrollToCategory(slug: string) {
  const element = document.getElementById(`menu-category-${slug}`);

  if (!element) return;

  activeCategory.value = slug;

  element.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}

// Detecta qué categoría está visible para actualizar los pills.
let categoryObserver: IntersectionObserver | null = null;

function observeMenuSections() {
  categoryObserver?.disconnect();

  const sections = document.querySelectorAll<HTMLElement>(
    '[data-menu-category]',
  );

  if (!sections.length) {
    activeCategory.value = '';
    return;
  }

  categoryObserver = new IntersectionObserver(
    (entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (visibleSections.length > 0) {
        activeCategory.value =
          visibleSections[0]?.target.getAttribute('data-menu-category') ?? '';
      }
    },
    {
      // Considera activa la sección que llega a la zona superior del menú.
      rootMargin: '-120px 0px -65% 0px',
      threshold: 0,
    },
  );

  sections.forEach((section) => categoryObserver?.observe(section));

  // Si la categoría activa desapareció por una búsqueda, selecciona la primera.
  if (
    !filteredCategories.value.some(
      (category) => category.slug === activeCategory.value,
    )
  ) {
    activeCategory.value = filteredCategories.value[0]?.slug ?? '';
  }
}

onMounted(async () => {
  await nextTick();
  observeMenuSections();
});

// Reconstruye el observer cuando cambia la cantidad de secciones visibles.
watch(
  filteredCategories,
  async () => {
    await nextTick();
    observeMenuSections();
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  categoryObserver?.disconnect();
});

// Limpia la búsqueda.
function clearSearch() {
  searchQuery.value = '';
}
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="bg-stone-900 text-white">
      <div class="mx-auto max-w-6xl px-4 py-6 md:py-9">
        <span
          class="text-xs font-semibold uppercase tracking-wider text-orange-400"
        >
          Bodegón · Comida casera
        </span>

        <h1 class="mt-2 text-2xl font-bold md:text-4xl">
          ¿Qué vamos a comer hoy?
        </h1>

        <p class="mt-1 text-sm text-stone-300">
          Tus platos favoritos, a un pedido de distancia.
        </p>
      </div>
    </section>

    <div class="mx-auto max-w-6xl">
      <!-- Información del local -->
      <section class="border-b border-stone-200 px-4 py-4">
        <div v-if="storeConfig" class="space-y-3">
          <div>
            <h2 class="font-semibold text-stone-900">
              {{ storeConfig.name }}
            </h2>

            <div
              class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500"
            >
              <span
                v-if="storeConfig.address"
                class="flex items-center gap-1.5"
              >
                <MapPin :size="14" />
                {{ storeConfig.address }}
              </span>

              <a
                v-if="storeConfig.phone"
                :href="`tel:${storeConfig.phone}`"
                class="flex items-center gap-1.5 hover:text-stone-800"
              >
                <Phone :size="14" />
                {{ storeConfig.phone }}
              </a>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="!settingsPending"
              :class="
                isOpen
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              "
              class="rounded-full px-2.5 py-1 text-xs font-semibold"
            >
              {{ statusLabel }}
            </span>

            <span
              v-for="service in availableServices"
              :key="service"
              class="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600"
            >
              {{ service }}
            </span>
          </div>

          <p class="text-xs text-stone-500">
            {{ statusDescription }}
          </p>

          <div
            v-if="!isOpen && !settingsPending"
            class="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800"
          >
            Podés consultar nuestro menú, pero no estamos tomando pedidos en
            este momento.
          </div>
        </div>

        <p v-else class="text-xs text-stone-500">
          {{
            settingsPending
              ? 'Cargando información del local...'
              : 'No pudimos cargar la información del local.'
          }}
        </p>
      </section>

      <!-- Menú -->
      <section id="menu" class="space-y-5 px-4 pb-8 pt-6">
        <!-- Título -->
        <div>
          <h2 class="text-xl font-bold text-stone-900">Nuestro menú</h2>

          <p class="mt-1 text-sm text-stone-500">Elegí tus favoritos.</p>
        </div>

        <!-- Buscador -->
        <div class="relative">
          <Search
            :size="20"
            class="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
          />

          <input
            v-model.trim="searchQuery"
            type="search"
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
            class="w-full rounded-xl border border-stone-200 bg-white py-3 pl-12 pr-12 text-sm text-stone-800 outline-none transition focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
          />

          <button
            v-if="searchQuery"
            type="button"
            @click="clearSearch"
            aria-label="Limpiar búsqueda"
            class="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 transition hover:text-stone-700"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Estados de carga y error -->
        <div v-if="isLoading" class="py-12 text-center text-sm text-stone-500">
          Cargando menú...
        </div>

        <div v-else-if="hasError" class="rounded-xl bg-white p-6 text-center">
          <p class="font-medium text-stone-800">No pudimos cargar el menú.</p>

          <p class="mt-1 text-sm text-stone-500">
            Intentá nuevamente en unos instantes.
          </p>
        </div>

        <template v-else>
          <!-- Navegación por categorías -->
          <nav
            v-if="filteredCategories.length"
            aria-label="Categorías del menú"
            class="sticky top-0 z-20 -mx-4 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur"
          >
            <div class="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <button
                v-for="category in filteredCategories"
                :key="category.id"
                type="button"
                @click="scrollToCategory(category.slug)"
                :aria-current="
                  activeCategory === category.slug ? 'location' : undefined
                "
                :class="
                  activeCategory === category.slug
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                "
                class="shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition"
              >
                {{ category.name }}
              </button>
            </div>
          </nav>

          <!-- Contenido del menú -->
          <div>
            <div
              v-if="filteredCategories.length"
              class="mb-5 flex items-center justify-between"
            >
              <h3 class="text-lg font-semibold text-stone-900">
                {{ searchQuery ? 'Resultados' : 'Productos' }}
              </h3>

              <span class="text-xs text-stone-500">
                {{ filteredProductCount }}
                {{ filteredProductCount === 1 ? 'producto' : 'productos' }}
              </span>
            </div>

            <!-- Secciones por categoría -->
            <div v-if="filteredCategories.length" class="space-y-8">
              <section
                v-for="category in filteredCategories"
                :id="`menu-category-${category.slug}`"
                :key="category.id"
                :data-menu-category="category.slug"
                class="scroll-mt-24 space-y-4"
              >
                <div class="border-b border-stone-200 pb-2">
                  <h3 class="text-lg font-bold text-stone-900">
                    {{ category.name }}
                  </h3>

                  <p class="mt-0.5 text-xs text-stone-500">
                    {{ category.products.length }}
                    {{
                      category.products.length === 1 ? 'producto' : 'productos'
                    }}
                  </p>
                </div>

                <ProductGrid :products="category.products" />
              </section>
            </div>

            <!-- Sin resultados -->
            <div v-else class="py-12 text-center">
              <Search :size="32" class="mx-auto mb-3 text-stone-300" />

              <p class="font-medium text-stone-800">
                {{
                  searchQuery
                    ? 'No encontramos productos.'
                    : 'Todavía no hay productos disponibles.'
                }}
              </p>

              <p class="mt-1 text-sm text-stone-500">
                {{
                  searchQuery
                    ? 'Probá con otra búsqueda.'
                    : 'Volvé a consultar más tarde.'
                }}
              </p>

              <button
                v-if="searchQuery"
                type="button"
                @click="clearSearch"
                class="mt-4 text-sm font-medium text-stone-700 underline"
              >
                Limpiar búsqueda
              </button>
            </div>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
