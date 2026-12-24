<script setup lang="ts">
import { ArrowLeft, Utensils } from 'lucide-vue-next';
import type { Product } from '~~/shared/types/product';
import type { SelectedOption } from '~/types/cart';

definePageMeta({
  layout: 'product',
});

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
  <div class="mx-auto max-w-3xl bg-stone-50">
    <!-- Volver -->
    <div class="px-4 py-3">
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
      <div class="aspect-[16/9] max-h-64 overflow-hidden bg-stone-200">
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
      <section class="bg-white px-4 py-4">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h1 class="text-xl font-bold text-stone-900 sm:text-2xl">
              {{ product.name }}
            </h1>

            <p class="mt-1.5 text-sm leading-relaxed text-stone-500">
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

      <!-- Barra inferior -->
      <ProductActionBar
        :quantity="quantity"
        :total-price="totalPrice"
        :can-add-to-cart="canAddToCart"
        :is-editing="isEditing"
        :is-available="product.isAvailable"
        :is-open="isOpen"
        :settings-pending="settingsPending"
        @update:quantity="quantity = $event"
        @submit="handleCartAction"
      />
    </template>
  </div>
</template>
