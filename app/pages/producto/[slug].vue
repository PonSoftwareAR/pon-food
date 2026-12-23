<script setup lang="ts">
import {
  ArrowLeft,
  ShoppingBag,
  Utensils,
  Check,
  Plus,
  Minus,
} from 'lucide-vue-next';
//import { computed, ref } from 'vue';
import type { Product } from '~~/shared/types/product';
import type { SelectedOption } from '~/types/cart';

const route = useRoute();
const cart = useCartStore();
const { isOpen, pending: settingsPending } = await useStoreSettings();

const quantity = ref(1);

const slug = String(route.params.slug);

const {
  data: products,
  pending,
  error,
} = await useFetch<Product[]>('/api/products', {
  query: { slug },
});

const product = computed(() => products.value?.[0] ?? null);

const editItemId = computed(() => {
  const value = route.query.edit;
  return typeof value === 'string' ? value : null;
});

const isEditing = computed(() => Boolean(editItemId.value));

const editingItem = computed(() => {
  if (!editItemId.value) return null;

  return cart.items.find((item) => item.id === editItemId.value) ?? null;
});

// Opciones seleccionadas, agrupadas por groupId.
const selectedOptionsByGroup = ref<Record<string, string[]>>({});

// Opciones completas para enviar al carrito.
const selectedOptions = computed<SelectedOption[]>(() => {
  if (!product.value) return [];

  return product.value.optionGroups.flatMap((group) => {
    const selectedIds = selectedOptionsByGroup.value[group.id] ?? [];

    return group.options
      .filter((option) => selectedIds.includes(option.id))
      .map((option) => ({
        groupId: group.id,
        optionId: option.id,
        name: option.name,
        price: option.price,
        type: group.type,
      }));
  });
});

// Valida las cantidades mínimas y máximas de cada grupo.
const isSelectionValid = computed(() => {
  if (!product.value) return false;

  return product.value.optionGroups.every((group) => {
    const selectedCount = selectedOptionsByGroup.value[group.id]?.length ?? 0;

    const minimum = group.required
      ? Math.max(1, group.minSelections)
      : group.minSelections;

    return selectedCount >= minimum && selectedCount <= group.maxSelections;
  });
});

// Precio actualizado según las opciones elegidas.
const totalPrice = computed(() => {
  if (!product.value) return 0;

  const optionsPrice = selectedOptions.value.reduce(
    (total, option) => total + option.price,
    0,
  );

  return (product.value.price + optionsPrice) * quantity.value;
});

const canAddToCart = computed(
  () =>
    !!product.value &&
    product.value.isAvailable &&
    isSelectionValid.value &&
    isOpen.value &&
    !settingsPending.value,
);

const addedToCart = ref(false);

function formatPrice(price: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
}

function handleCartAction() {
  if (!product.value || !canAddToCart.value) return;

  const cartProduct = {
    name: product.value.name,
    description: product.value.description,
    price: product.value.price,
    image: product.value.image,
    slug: product.value.slug,
  };

  if (isEditing.value && editItemId.value) {
    const updated = cart.updateItem(
      editItemId.value,
      cartProduct,
      selectedOptions.value,
      quantity.value,
    );

    if (!updated) {
      // La línea ya no existe en el carrito.
      return;
    }
    navigateTo('/carrito');
  } else {
    cart.addItem(cartProduct, selectedOptions.value, quantity.value);
    navigateTo('/');
  }
}

watch(
  [product, editingItem],
  ([currentProduct, currentItem]) => {
    if (!currentProduct || !isEditing.value) return;
    if (!currentItem) return;

    if (currentItem.product.slug !== currentProduct.slug) return;

    quantity.value = currentItem.quantity;

    const selections: Record<string, string[]> = {};

    for (const option of currentItem.selectedOptions) {
      if (!selections[option.groupId]) {
        selections[option.groupId] = [];
      }

      selections[option.groupId]?.push(option.optionId);
    }

    selectedOptionsByGroup.value = selections;
  },
  { immediate: true },
);
</script>

<template>
  <div class="mx-auto min-h-screen max-w-3xl bg-stone-50">
    <!-- Volver -->
    <div class="px-4 py-4">
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft :size="18" />
        Volver al menú
      </NuxtLink>
    </div>

    <!-- Cargando -->
    <div v-if="pending" class="px-4 py-16 text-center text-sm text-stone-500">
      Cargando producto...
    </div>

    <!-- Error -->
    <div v-else-if="error || !product" class="px-4 py-16 text-center">
      <Utensils :size="36" class="mx-auto mb-3 text-stone-300" />

      <h1 class="font-semibold text-stone-900">
        No encontramos este producto.
      </h1>

      <p class="mt-1 text-sm text-stone-500">
        Puede que ya no esté disponible en el menú.
      </p>

      <NuxtLink to="/" class="mt-5 inline-block text-sm font-medium underline">
        Volver al menú
      </NuxtLink>
    </div>

    <!-- Producto -->
    <template v-else>
      <!-- Imagen -->
      <div class="aspect-[4/3] overflow-hidden bg-stone-200">
        <img
          v-if="product.image"
          :src="product.image"
          :alt="product.name"
          class="h-full w-full object-cover"
        />

        <div
          v-else
          class="flex h-full items-center justify-center text-stone-400"
        >
          <Utensils :size="56" :stroke-width="1.2" />
        </div>
      </div>

      <!-- Información -->
      <section class="bg-white px-4 py-5">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h1 class="text-2xl font-bold text-stone-900">
              {{ product.name }}
            </h1>

            <p class="mt-2 text-sm leading-relaxed text-stone-500">
              {{ product.description }}
            </p>
          </div>

          <span class="shrink-0 text-lg font-bold text-stone-900">
            {{ formatPrice(product.price) }}
          </span>
        </div>

        <div
          v-if="!product.isAvailable"
          class="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
        >
          Producto no disponible actualmente.
        </div>

        <div
          v-if="!settingsPending && !isOpen"
          class="mt-4 rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-800"
        >
          <p class="font-semibold">El local está cerrado.</p>
          <p class="mt-1">
            Podés consultar los detalles de este producto, pero no agregarlo al
            carrito hasta que retomemos la atención.
          </p>
        </div>

        <!-- Selector de cantidad -->
        <div
          class="mt-6 flex items-center justify-between border-t border-stone-100 pt-4"
        >
          <div>
            <p class="text-sm font-semibold text-stone-800">Cantidad</p>
            <p class="mt-0.5 text-xs text-stone-400">
              {{ formatPrice(product.price) }} por unidad
            </p>
          </div>

          <div
            class="flex items-center gap-3 rounded-xl border border-stone-200 p-1"
          >
            <button
              type="button"
              :disabled="quantity <= 1"
              aria-label="Disminuir cantidad"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-30"
              @click="quantity--"
            >
              <Minus :size="17" />
            </button>

            <span
              class="min-w-5 text-center text-base font-semibold tabular-nums text-stone-900"
            >
              {{ quantity }}
            </span>

            <button
              type="button"
              aria-label="Aumentar cantidad"
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-100 text-stone-800 transition hover:bg-stone-200"
              @click="quantity++"
            >
              <Plus :size="17" />
            </button>
          </div>
        </div>
      </section>

      <!-- Grupos de opciones -->
      <section v-if="product.optionGroups?.length" class="mt-3 bg-white px-4">
        <ProductOptionGroup
          v-for="group in product.optionGroups"
          :key="group.id"
          :group="group"
          :model-value="selectedOptionsByGroup[group.id] ?? []"
          @update:model-value="selectedOptionsByGroup[group.id] = $event"
        />
      </section>

      <!-- Resumen y agregar -->
      <section class="mt-3 space-y-4 bg-white px-4 py-5">
        <div class="flex items-center justify-between">
          <span class="font-semibold text-stone-900"> Total </span>

          <span class="text-xl font-bold text-stone-900">
            {{ formatPrice(totalPrice) }}
          </span>
        </div>

        <p
          v-if="!isSelectionValid && product.isAvailable"
          class="text-xs text-amber-700"
        >
          Completá las opciones obligatorias para continuar.
        </p>

        <button
          type="button"
          :disabled="!canAddToCart"
          @click="handleCartAction"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3.5 font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300"
        >
          <ShoppingBag :size="19" />
          {{ isEditing ? 'Guardar cambios' : 'Agregar al carrito' }} ·
          {{ formatPrice(totalPrice) }}
        </button>

        <p v-if="settingsPending" class="text-center text-xs text-stone-500">
          Consultando disponibilidad del local...
        </p>

        <NuxtLink
          v-if="addedToCart"
          to="/carrito"
          class="flex items-center justify-center gap-2 text-sm font-medium text-green-700"
        >
          <Check :size="17" />
          Agregado al carrito. Ver mi pedido
        </NuxtLink>
      </section>
    </template>
  </div>
</template>
