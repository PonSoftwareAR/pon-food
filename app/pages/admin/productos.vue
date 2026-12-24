<script setup lang="ts">
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CirclePlus,
  Edit,
  ImagePlus,
  LoaderCircle,
  Package,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-vue-next';

import type { Category, ProductSortMode } from '~~/shared/types/category';
import type {
  Product,
  ProductOptionGroup,
  ProductOptionType,
} from '~~/shared/types/product';

definePageMeta({
  layout: 'admin',
});

interface ProductForm {
  name: string;
  description: string;
  price: number;
  image: string;
  imageFileId: string;
  categoryId: string;
  isAvailable: boolean;
  isActive: boolean;
  optionGroups: ProductOptionGroup[];
}

const sortModes: { value: ProductSortMode; label: string }[] = [
  { value: 'name-asc', label: 'Nombre (A-Z)' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'manual', label: 'Orden manual' },
];

const products = ref<Product[]>([]);
const categories = ref<Category[]>([]);

const isLoading = ref(true);
const isSavingProduct = ref(false);
const isSavingOrder = ref<string | null>(null);
const isSavingSortMode = ref<string | null>(null);

const errorMessage = ref('');
const successMessage = ref('');

const searchQuery = ref('');

const isModalOpen = ref(false);
const editingProductId = ref<string | null>(null);
const showDiscardConfirmation = ref(false);

const emptyForm = (): ProductForm => ({
  name: '',
  description: '',
  price: 0,
  image: '',
  imageFileId: '',
  categoryId: '',
  isAvailable: true,
  isActive: true,
  optionGroups: [],
});

const form = ref<ProductForm>(emptyForm());

const savedOrders = ref<Record<string, string[]>>({});

const productToDelete = ref<Product | null>(null);
const isDeletingProduct = ref(false);

const collator = new Intl.Collator('es', {
  sensitivity: 'base',
  numeric: true,
});

const activeProductsCount = computed(
  () => products.value.filter((product) => product.isActive).length,
);

const unavailableProductsCount = computed(
  () => products.value.filter((product) => !product.isAvailable).length,
);

const filteredCategories = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase('es');

  return categories.value
    .map((category) => {
      const categoryProducts = products.value.filter(
        (product) => product.categoryId === category.id,
      );

      const filteredProducts = query
        ? categoryProducts.filter((product) =>
            [product.name, product.description, category.name].some((value) =>
              value.toLocaleLowerCase('es').includes(query),
            ),
          )
        : categoryProducts;

      const sortedProducts = [...filteredProducts];

      switch (category.sortMode ?? 'name-asc') {
        case 'price-asc':
          sortedProducts.sort(
            (a, b) => a.price - b.price || collator.compare(a.name, b.name),
          );
          break;

        case 'price-desc':
          sortedProducts.sort(
            (a, b) => b.price - a.price || collator.compare(a.name, b.name),
          );
          break;

        case 'manual':
          sortedProducts.sort(
            (a, b) =>
              a.sortOrder - b.sortOrder || collator.compare(a.name, b.name),
          );
          break;

        default:
          sortedProducts.sort((a, b) => collator.compare(a.name, b.name));
      }

      return {
        ...category,
        products: sortedProducts,
        totalProducts: categoryProducts.length,
      };
    })
    .filter((category) => category.products.length > 0 || !query);
});

function formatPrice(price: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
}

function getOptionTypeLabel(type: ProductOptionType): string {
  return type === 'addon' ? 'Adicionales' : 'Guarniciones';
}

function getFormSnapshot() {
  return JSON.stringify({
    name: form.value.name,
    description: form.value.description,
    price: form.value.price,
    image: form.value.image,
    imageFileId: form.value.imageFileId,
    categoryId: form.value.categoryId,
    isAvailable: form.value.isAvailable,
    isActive: form.value.isActive,
    optionGroups: form.value.optionGroups,
  });
}

const initialFormSnapshot = ref('');

const hasUnsavedChanges = computed(
  () => getFormSnapshot() !== initialFormSnapshot.value,
);

async function fetchData() {
  isLoading.value = true;
  errorMessage.value = '';

  try {
    const [productsResponse, categoriesResponse] = await Promise.all([
      $fetch<Product[]>('/api/admin/products'),
      $fetch<Category[]>('/api/admin/categories'),
    ]);

    products.value = productsResponse;
    categories.value = categoriesResponse;

    savedOrders.value = {};

    for (const category of categoriesResponse) {
      savedOrders.value[category.id] = productsResponse
        .filter((product) => product.categoryId === category.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((product) => product.id);
    }
  } catch (error) {
    console.error(error);
    errorMessage.value = 'No se pudieron cargar los productos.';
  } finally {
    isLoading.value = false;
  }
}

function openCreateModal(categoryId?: string) {
  initialFormSnapshot.value = getFormSnapshot();

  editingProductId.value = null;
  form.value = emptyForm();
  form.value.categoryId =
    categoryId ||
    categories.value.find((category) => category.isActive)?.id ||
    '';

  isModalOpen.value = true;
}

function openEditModal(product: Product) {
  editingProductId.value = product.id;

  form.value = {
    name: product.name,
    description: product.description,
    price: product.price,
    image: product.image ?? '',
    imageFileId: product.imageFileId ?? '',
    categoryId: product.categoryId,
    isAvailable: product.isAvailable,
    isActive: product.isActive,
    optionGroups: (product.optionGroups ?? []).map((group) => ({
      ...group,
      options: group.options.map((option) => ({
        ...option,
      })),
    })),
  };

  initialFormSnapshot.value = getFormSnapshot();
  isModalOpen.value = true;
}

function closeModal() {
  if (isSavingProduct.value) return;

  if (hasUnsavedChanges.value) {
    showDiscardConfirmation.value = true;
    return;
  }

  confirmCloseModal();
}

function confirmCloseModal() {
  showDiscardConfirmation.value = false;
  isModalOpen.value = false;
  editingProductId.value = null;
  form.value = emptyForm();
}

function cancelDiscardChanges() {
  showDiscardConfirmation.value = false;
}

function handleImageChange(value: string) {
  form.value.image = value;

  if (!value) {
    form.value.imageFileId = '';
  }
}

function handleImageUploaded(image: { fileId: string; url: string }) {
  form.value.image = image.url;
  form.value.imageFileId = image.fileId;
}

async function saveProduct() {
  errorMessage.value = '';
  successMessage.value = '';

  if (!form.value.categoryId) {
    errorMessage.value = 'Seleccioná una categoría.';
    return;
  }

  if (!form.value.name.trim()) {
    errorMessage.value = 'Ingresá el nombre del producto.';
    return;
  }

  if (!Number.isFinite(form.value.price) || form.value.price < 0) {
    errorMessage.value = 'Ingresá un precio válido.';
    return;
  }

  for (const [groupIndex, group] of form.value.optionGroups.entries()) {
    const groupNumber = groupIndex + 1;

    if (!group.name.trim()) {
      errorMessage.value = `Ingresá un nombre para el grupo ${groupNumber}.`;
      return;
    }

    if (group.options.length === 0) {
      errorMessage.value = `El grupo "${group.name}" debe tener al menos una opción.`;
      return;
    }

    if (group.options.some((option) => !option.name.trim())) {
      errorMessage.value = `Completá el nombre de todas las opciones del grupo "${group.name}".`;
      return;
    }

    if (
      group.minSelections < 0 ||
      group.maxSelections < 1 ||
      group.minSelections > group.maxSelections ||
      group.maxSelections > group.options.length
    ) {
      errorMessage.value = `Revisá el mínimo y máximo de selecciones del grupo "${group.name}".`;
      return;
    }

    if (group.required && group.minSelections < 1) {
      errorMessage.value = `El grupo "${group.name}" es obligatorio y debe requerir al menos una selección.`;
      return;
    }
  }

  isSavingProduct.value = true;

  const payload = {
    name: form.value.name.trim(),
    description: form.value.description.trim(),
    price: Number(form.value.price),
    ...(form.value.image ? { image: form.value.image } : {}),
    ...(form.value.imageFileId ? { imageFileId: form.value.imageFileId } : {}),
    categoryId: form.value.categoryId,
    isAvailable: form.value.isAvailable,
    isActive: form.value.isActive,
    optionGroups: form.value.optionGroups,
  };

  try {
    if (editingProductId.value) {
      await $fetch(`/api/admin/products/${editingProductId.value}`, {
        method: 'PUT',
        body: payload,
      });

      successMessage.value = 'Producto actualizado correctamente.';
    } else {
      await $fetch('/api/admin/products', {
        method: 'POST',
        body: {
          name: payload.name,
          description: payload.description,
          price: payload.price,
          ...(payload.image ? { image: payload.image } : {}),
          ...(payload.imageFileId ? { imageFileId: payload.imageFileId } : {}),
          categoryId: payload.categoryId,
          optionGroups: payload.optionGroups,
        },
      });

      successMessage.value = 'Producto creado correctamente.';
    }

    isModalOpen.value = false;
    editingProductId.value = null;

    await fetchData();
  } catch (error: unknown) {
    console.error(error);
    errorMessage.value =
      'No se pudo guardar el producto. Revisá los datos e intentá nuevamente.';
  } finally {
    isSavingProduct.value = false;
  }
}

function openDeleteModal(product: Product) {
  if (isDeletingProduct.value) return;

  productToDelete.value = product;
}

function closeDeleteModal() {
  if (isDeletingProduct.value) return;

  productToDelete.value = null;
}

async function deleteProduct() {
  const product = productToDelete.value;

  if (!product || isDeletingProduct.value) return;

  errorMessage.value = '';
  successMessage.value = '';
  isDeletingProduct.value = true;

  try {
    await $fetch(`/api/admin/products/${product.id}`, {
      method: 'DELETE',
    });

    productToDelete.value = null;
    successMessage.value = 'Producto eliminado correctamente.';

    await fetchData();
  } catch (error) {
    console.error(error);
    errorMessage.value = 'No se pudo eliminar el producto.';
  } finally {
    isDeletingProduct.value = false;
  }
}

function hasUnsavedOrder(categoryId: string): boolean {
  const currentOrder = products.value
    .filter((product) => product.categoryId === categoryId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((product) => product.id);

  const savedOrder = savedOrders.value[categoryId] ?? [];

  return (
    currentOrder.length !== savedOrder.length ||
    currentOrder.some((id, index) => id !== savedOrder[index])
  );
}

function moveProduct(categoryId: string, productId: string, direction: -1 | 1) {
  const category = categories.value.find((item) => item.id === categoryId);

  if (!category || category.sortMode !== 'manual') return;

  const categoryProducts = products.value
    .filter((product) => product.categoryId === categoryId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const currentIndex = categoryProducts.findIndex(
    (product) => product.id === productId,
  );

  const newIndex = currentIndex + direction;

  if (currentIndex < 0 || newIndex < 0 || newIndex >= categoryProducts.length) {
    return;
  }

  const currentProduct = categoryProducts[currentIndex]!;
  const targetProduct = categoryProducts[newIndex]!;

  const currentSortOrder = currentProduct.sortOrder;

  const currentInArray = products.value.find(
    (product) => product.id === currentProduct.id,
  );

  const targetInArray = products.value.find(
    (product) => product.id === targetProduct.id,
  );

  if (!currentInArray || !targetInArray) return;

  currentInArray.sortOrder = targetProduct.sortOrder;
  targetInArray.sortOrder = currentSortOrder;
}

async function saveOrder(categoryId: string) {
  errorMessage.value = '';
  successMessage.value = '';

  const productIds = products.value
    .filter((product) => product.categoryId === categoryId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((product) => product.id);

  if (productIds.length === 0) return;

  isSavingOrder.value = categoryId;

  try {
    await $fetch('/api/admin/products/reorder', {
      method: 'PATCH',
      body: {
        categoryId,
        productIds,
      },
    });

    savedOrders.value[categoryId] = [...productIds];
    successMessage.value = 'Orden de productos guardado correctamente.';
  } catch (error) {
    console.error(error);
    errorMessage.value = 'No se pudo guardar el orden de los productos.';
  } finally {
    isSavingOrder.value = null;
  }
}

async function updateSortMode(category: Category, sortMode: ProductSortMode) {
  if (category.sortMode === sortMode) return;

  errorMessage.value = '';
  successMessage.value = '';
  isSavingSortMode.value = category.id;

  try {
    await $fetch(`/api/admin/categories/${category.id}`, {
      method: 'PUT',
      body: {
        name: category.name,
        isActive: category.isActive,
        sortMode,
      },
    });

    const categoryIndex = categories.value.findIndex(
      (item) => item.id === category.id,
    );

    if (categoryIndex !== -1) {
      categories.value[categoryIndex] = {
        ...categories.value[categoryIndex]!,
        sortMode,
      };
    }

    successMessage.value = 'Criterio de orden actualizado.';
  } catch (error) {
    console.error(error);
    errorMessage.value = 'No se pudo actualizar el criterio de orden.';
  } finally {
    isSavingSortMode.value = null;
  }
}

function generateId(): string {
  const cryptoApi = globalThis.crypto;

  // Contextos seguros con soporte nativo.
  if (typeof cryptoApi?.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }

  // Alternativa compatible: generar UUID v4.
  if (typeof cryptoApi?.getRandomValues === 'function') {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');

    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20),
    ].join('-');
  }

  // Último recurso para navegadores muy antiguos.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;

    return value.toString(16);
  });
}

function addOptionGroup() {
  form.value.optionGroups.push({
    id: generateId(),
    name: '',
    type: 'addon',
    required: false,
    minSelections: 0,
    maxSelections: 1,
    options: [],
  });
}

function removeOptionGroup(groupIndex: number) {
  form.value.optionGroups.splice(groupIndex, 1);
}

function addOption(group: ProductOptionGroup) {
  group.options.push({
    id: generateId(),
    name: '',
    price: 0,
    isAvailable: true,
  });
}

function removeOption(group: ProductOptionGroup, optionIndex: number) {
  group.options.splice(optionIndex, 1);
}

onMounted(fetchData);
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-6 pb-24">
    <!-- Encabezado -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-bold text-stone-900">Productos</h1>
        <p class="mt-1 text-sm text-stone-500">
          Administrá los productos de tu menú.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal()"
        :disabled="
          categories.filter((category) => category.isActive).length === 0
        "
        class="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus class="h-4 w-4" />
        Nuevo producto
      </button>
    </div>

    <!-- Resumen -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div class="rounded-xl border border-stone-200 bg-white p-4">
        <p class="text-sm text-stone-500">Total de productos</p>
        <p class="mt-1 text-2xl font-bold text-stone-900">
          {{ products.length }}
        </p>
      </div>

      <div class="rounded-xl border border-stone-200 bg-white p-4">
        <p class="text-sm text-stone-500">Activos</p>
        <p class="mt-1 text-2xl font-bold text-emerald-700">
          {{ activeProductsCount }}
        </p>
      </div>

      <div
        class="col-span-2 rounded-xl border border-stone-200 bg-white p-4 sm:col-span-1"
      >
        <p class="text-sm text-stone-500">No disponibles</p>
        <p class="mt-1 text-2xl font-bold text-amber-600">
          {{ unavailableProductsCount }}
        </p>
      </div>
    </div>

    <!-- Mensajes -->
    <div
      v-if="errorMessage"
      class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <X class="mt-0.5 h-4 w-4 shrink-0" />
      {{ errorMessage }}
    </div>

    <div
      v-if="successMessage"
      class="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
    >
      <Check class="mt-0.5 h-4 w-4 shrink-0" />
      {{ successMessage }}
    </div>

    <!-- Búsqueda -->
    <div class="relative">
      <Search
        class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
      />
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Buscar productos..."
        class="w-full rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
      />
    </div>

    <!-- Cargando -->
    <div
      v-if="isLoading"
      class="flex items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white py-16 text-sm text-stone-500"
    >
      <LoaderCircle class="h-5 w-5 animate-spin" />
      Cargando productos...
    </div>

    <!-- Sin categorías -->
    <div
      v-else-if="categories.length === 0"
      class="rounded-xl border border-stone-200 bg-white px-6 py-12 text-center"
    >
      <Package class="mx-auto h-10 w-10 text-stone-300" />
      <h2 class="mt-4 font-semibold text-stone-800">
        Todavía no hay categorías
      </h2>
      <p class="mt-1 text-sm text-stone-500">
        Primero necesitás crear una categoría para cargar productos.
      </p>
      <NuxtLink
        to="/admin/categorias"
        class="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-stone-900 underline underline-offset-4"
      >
        Ir a categorías
      </NuxtLink>
    </div>

    <!-- Categorías y productos -->
    <div v-else class="space-y-5">
      <div
        v-for="category in filteredCategories"
        :key="category.id"
        class="overflow-hidden rounded-xl border border-stone-200 bg-white"
      >
        <!-- Encabezado de categoría -->
        <div class="space-y-3 border-b border-stone-100 p-4 sm:p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-bold text-stone-900">
                  {{ category.name }}
                </h2>

                <span
                  class="rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="
                    category.isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-stone-100 text-stone-500'
                  "
                >
                  {{ category.isActive ? 'Activa' : 'Inactiva' }}
                </span>
              </div>

              <p class="mt-1 text-xs text-stone-500">
                {{ category.totalProducts }}
                {{ category.totalProducts === 1 ? 'producto' : 'productos' }}
              </p>
            </div>

            <button
              type="button"
              @click="openCreateModal(category.id)"
              :disabled="!category.isActive"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-40"
            >
              <Plus class="h-3.5 w-3.5" />
              Agregar
            </button>
          </div>

          <div
            class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <label class="flex items-center gap-2 text-xs text-stone-500">
              Ordenar por
              <select
                :value="category.sortMode ?? 'name-asc'"
                @change="
                  updateSortMode(
                    category,
                    ($event.target as HTMLSelectElement)
                      .value as ProductSortMode,
                  )
                "
                :disabled="isSavingSortMode === category.id"
                class="max-w-full rounded-lg border border-stone-200 bg-white px-2 py-2 text-xs font-medium text-stone-700 outline-none focus:border-stone-400 disabled:opacity-50"
              >
                <option
                  v-for="mode in sortModes"
                  :key="mode.value"
                  :value="mode.value"
                >
                  {{ mode.label }}
                </option>
              </select>
              <LoaderCircle
                v-if="isSavingSortMode === category.id"
                class="h-4 w-4 animate-spin"
              />
            </label>

            <button
              v-if="
                category.sortMode === 'manual' && hasUnsavedOrder(category.id)
              "
              type="button"
              @click="saveOrder(category.id)"
              :disabled="isSavingOrder === category.id"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-700 disabled:opacity-50"
            >
              <LoaderCircle
                v-if="isSavingOrder === category.id"
                class="h-3.5 w-3.5 animate-spin"
              />
              <Save v-else class="h-3.5 w-3.5" />
              Guardar orden
            </button>
          </div>
        </div>

        <!-- Lista de productos -->
        <div v-if="category.products.length" class="divide-y divide-stone-100">
          <div
            v-for="(product, index) in category.products"
            :key="product.id"
            class="flex gap-3 p-3 transition hover:bg-stone-50/70 sm:items-center sm:gap-4 sm:p-4"
          >
            <!-- Imagen -->
            <div
              class="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-100 sm:h-24 sm:w-24"
            >
              <img
                v-if="product.image"
                :src="product.image"
                :alt="product.name"
                class="h-full w-full object-cover"
              />
              <div
                v-else
                class="flex h-full w-full items-center justify-center text-stone-300"
              >
                <ImagePlus class="h-7 w-7" />
              </div>
            </div>

            <!-- Información -->
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="truncate text-sm font-semibold text-stone-900">
                  {{ product.name }}
                </h3>

                <span
                  v-if="!product.isActive"
                  class="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-500"
                >
                  Inactivo
                </span>

                <span
                  v-else-if="!product.isAvailable"
                  class="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700"
                >
                  Agotado
                </span>
              </div>

              <p
                v-if="product.description"
                class="mt-1 line-clamp-2 text-xs text-stone-500"
              >
                {{ product.description }}
              </p>

              <p class="mt-2 text-sm font-bold text-stone-900">
                {{ formatPrice(product.price) }}
              </p>

              <p
                v-if="product.optionGroups?.length"
                class="mt-1 text-xs text-stone-400"
              >
                {{ product.optionGroups.length }}
                {{
                  product.optionGroups.length === 1
                    ? 'grupo de opciones'
                    : 'grupos de opciones'
                }}
              </p>
            </div>

            <!-- Acciones -->
            <div
              class="flex shrink-0 flex-col items-end justify-between gap-2 self-stretch sm:flex-row sm:items-center"
            >
              <div
                v-if="category.sortMode === 'manual' && !searchQuery"
                class="flex flex-col gap-1"
              >
                <button
                  type="button"
                  @click="moveProduct(category.id, product.id, -1)"
                  :disabled="index === 0"
                  aria-label="Mover producto hacia arriba"
                  class="rounded-md p-1.5 text-stone-500 transition hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-20"
                >
                  <ArrowUp class="h-4 w-4" />
                </button>

                <button
                  type="button"
                  @click="moveProduct(category.id, product.id, 1)"
                  :disabled="index === category.products.length - 1"
                  aria-label="Mover producto hacia abajo"
                  class="rounded-md p-1.5 text-stone-500 transition hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-20"
                >
                  <ArrowDown class="h-4 w-4" />
                </button>
              </div>

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  @click="openEditModal(product)"
                  aria-label="Editar producto"
                  class="rounded-lg p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                >
                  <Edit class="h-4 w-4" />
                </button>

                <button
                  type="button"
                  @click="openDeleteModal(product)"
                  :disabled="isDeletingProduct"
                  aria-label="Eliminar producto"
                  class="rounded-lg p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="px-4 py-8 text-center text-sm text-stone-400">
          No hay productos en esta categoría.
        </div>
      </div>

      <div
        v-if="filteredCategories.length === 0"
        class="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500"
      >
        No se encontraron productos que coincidan con la búsqueda.
      </div>
    </div>

    <!-- Modal de producto -->
    <Teleport to="body">
      <div
        v-if="isModalOpen"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
        @click.self="closeModal"
      >
        <div
          class="flex max-h-[95dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        >
          <!-- Cabecera modal -->
          <div
            class="flex shrink-0 items-center justify-between border-b border-stone-100 px-5 py-4"
          >
            <div>
              <h2 class="font-bold text-stone-900">
                {{ editingProductId ? 'Editar producto' : 'Nuevo producto' }}
              </h2>
              <p class="mt-0.5 text-xs text-stone-500">
                Completá la información del producto.
              </p>
            </div>

            <button
              type="button"
              @click="closeModal"
              :disabled="isSavingProduct"
              class="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100"
              aria-label="Cerrar"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <!-- Contenido -->
          <form
            class="min-h-0 flex-1 space-y-6 overflow-y-auto p-5"
            @submit.prevent="saveProduct"
          >
            <!-- Información básica -->
            <section class="space-y-4">
              <h3 class="text-sm font-semibold text-stone-800">
                Información general
              </h3>

              <div>
                <label class="mb-1.5 block text-sm font-medium text-stone-700">
                  Nombre
                </label>
                <input
                  v-model="form.name"
                  type="text"
                  maxlength="150"
                  required
                  placeholder="Ej. Milanesa napolitana"
                  class="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
                />
              </div>

              <div>
                <label class="mb-1.5 block text-sm font-medium text-stone-700">
                  Descripción
                </label>
                <textarea
                  v-model="form.description"
                  rows="3"
                  maxlength="1000"
                  placeholder="Describí brevemente el producto..."
                  class="w-full resize-y rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
                />
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    class="mb-1.5 block text-sm font-medium text-stone-700"
                  >
                    Precio
                  </label>
                  <div class="relative">
                    <span
                      class="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400"
                    >
                      $
                    </span>
                    <input
                      v-model.number="form.price"
                      type="number"
                      min="0"
                      step="1"
                      required
                      class="w-full rounded-xl border border-stone-200 py-2.5 pl-8 pr-3 text-sm outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    class="mb-1.5 block text-sm font-medium text-stone-700"
                  >
                    Categoría
                  </label>
                  <select
                    v-model="form.categoryId"
                    required
                    class="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
                  >
                    <option value="" disabled>Seleccionar categoría</option>
                    <option
                      v-for="category in categories.filter(
                        (item) => item.isActive,
                      )"
                      :key="category.id"
                      :value="category.id"
                    >
                      {{ category.name }}
                    </option>
                  </select>
                </div>
              </div>
            </section>

            <div class="border-t border-stone-100" />

            <!-- Imagen -->
            <section class="space-y-3">
              <h3 class="text-sm font-semibold text-stone-800">
                Imagen del producto
              </h3>

              <ImageUploader
                v-model="form.image"
                folder="products"
                label="Fotografía"
                @update:model-value="handleImageChange"
                @uploaded="handleImageUploaded"
              />
            </section>

            <div class="border-t border-stone-100" />

            <!-- Estado -->
            <section class="space-y-3">
              <h3 class="text-sm font-semibold text-stone-800">
                Estado del producto
              </h3>

              <label
                class="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-stone-200 p-3"
              >
                <div>
                  <p class="text-sm font-medium text-stone-800">
                    Producto activo
                  </p>
                  <p class="mt-0.5 text-xs text-stone-500">
                    Se muestra u oculta en el menú.
                  </p>
                </div>
                <input
                  v-model="form.isActive"
                  type="checkbox"
                  class="h-5 w-5 rounded accent-stone-900"
                />
              </label>

              <label
                class="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-stone-200 p-3"
              >
                <div>
                  <p class="text-sm font-medium text-stone-800">
                    Disponible para pedidos
                  </p>
                  <p class="mt-0.5 text-xs text-stone-500">
                    Si está agotado, seguirá visible pero no disponible.
                  </p>
                </div>
                <input
                  v-model="form.isAvailable"
                  type="checkbox"
                  class="h-5 w-5 rounded accent-stone-900"
                />
              </label>
            </section>

            <div class="border-t border-stone-100" />

            <!-- Grupos de opciones -->
            <section class="space-y-4">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <h3 class="text-sm font-semibold text-stone-800">
                    Opciones y adicionales
                  </h3>
                  <p class="mt-0.5 text-xs text-stone-500">
                    Agregá guarniciones o adicionales para personalizar el
                    pedido.
                  </p>
                </div>

                <button
                  type="button"
                  @click="addOptionGroup"
                  class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                >
                  <CirclePlus class="h-4 w-4" />
                  Agregar grupo
                </button>
              </div>

              <div
                v-if="form.optionGroups.length === 0"
                class="rounded-xl border border-dashed border-stone-300 px-4 py-6 text-center"
              >
                <p class="text-sm text-stone-500">
                  Este producto no tiene opciones adicionales.
                </p>
              </div>

              <div
                v-for="(group, groupIndex) in form.optionGroups"
                :key="group.id"
                class="space-y-4 rounded-xl border border-stone-200 p-4"
              >
                <div class="flex items-center justify-between gap-2">
                  <h4 class="text-sm font-semibold text-stone-800">
                    Grupo {{ groupIndex + 1 }}
                  </h4>

                  <button
                    type="button"
                    @click="removeOptionGroup(groupIndex)"
                    class="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                    Eliminar grupo
                  </button>
                </div>

                <div>
                  <label
                    class="mb-1.5 block text-xs font-medium text-stone-600"
                  >
                    Nombre del grupo
                  </label>
                  <input
                    v-model="group.name"
                    type="text"
                    maxlength="100"
                    required
                    placeholder="Ej. Elegí tu guarnición"
                    class="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400"
                  />
                </div>

                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      class="mb-1.5 block text-xs font-medium text-stone-600"
                    >
                      Tipo
                    </label>
                    <select
                      v-model="group.type"
                      class="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-stone-400"
                    >
                      <option value="addon">Adicionales</option>
                      <option value="side-dish">Guarniciones</option>
                    </select>
                  </div>

                  <label
                    class="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm text-stone-700"
                  >
                    <input
                      v-model="group.required"
                      type="checkbox"
                      class="h-4 w-4 rounded accent-stone-900"
                    />
                    Selección obligatoria
                  </label>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      class="mb-1.5 block text-xs font-medium text-stone-600"
                    >
                      Mínimo de selecciones
                    </label>
                    <input
                      v-model.number="group.minSelections"
                      type="number"
                      min="0"
                      :max="group.options.length"
                      class="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400"
                    />
                  </div>

                  <div>
                    <label
                      class="mb-1.5 block text-xs font-medium text-stone-600"
                    >
                      Máximo de selecciones
                    </label>
                    <input
                      v-model.number="group.maxSelections"
                      type="number"
                      min="0"
                      :max="group.options.length"
                      class="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400"
                    />
                  </div>
                </div>

                <div class="space-y-3 border-t border-stone-100 pt-3">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-stone-700">
                      Opciones de
                      {{ getOptionTypeLabel(group.type).toLowerCase() }}
                    </p>

                    <button
                      type="button"
                      @click="addOption(group)"
                      class="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-stone-950"
                    >
                      <Plus class="h-3.5 w-3.5" />
                      Agregar opción
                    </button>
                  </div>

                  <div
                    v-for="(option, optionIndex) in group.options"
                    :key="option.id"
                    class="rounded-lg bg-stone-50 p-3"
                  >
                    <div class="flex items-start gap-2">
                      <div class="min-w-0 flex-1 space-y-2">
                        <input
                          v-model="option.name"
                          type="text"
                          required
                          maxlength="100"
                          placeholder="Nombre de la opción"
                          class="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-stone-400"
                        />

                        <div class="flex flex-wrap items-center gap-3">
                          <label
                            class="flex items-center gap-1.5 text-xs text-stone-600"
                          >
                            Precio $
                            <input
                              v-model.number="option.price"
                              type="number"
                              min="0"
                              step="1"
                              class="w-24 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-stone-400"
                            />
                          </label>

                          <label
                            class="flex items-center gap-1.5 text-xs text-stone-600"
                          >
                            <input
                              v-model="option.isAvailable"
                              type="checkbox"
                              class="h-4 w-4 rounded accent-stone-900"
                            />
                            Disponible
                          </label>
                        </div>
                      </div>

                      <button
                        type="button"
                        @click="removeOption(group, optionIndex)"
                        aria-label="Eliminar opción"
                        class="rounded-lg p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 class="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p
                    v-if="group.options.length === 0"
                    class="text-xs text-stone-400"
                  >
                    Todavía no agregaste opciones.
                  </p>
                </div>
              </div>
            </section>

            <div
              v-if="errorMessage"
              class="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {{ errorMessage }}
            </div>
          </form>

          <!-- Footer modal -->
          <div
            class="flex shrink-0 flex-col-reverse gap-2 border-t border-stone-100 bg-white p-4 sm:flex-row sm:justify-end"
          >
            <button
              type="button"
              @click="closeModal"
              :disabled="isSavingProduct"
              class="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              @click="saveProduct"
              :disabled="isSavingProduct"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:opacity-50"
            >
              <LoaderCircle
                v-if="isSavingProduct"
                class="h-4 w-4 animate-spin"
              />
              <Save v-else class="h-4 w-4" />
              {{ isSavingProduct ? 'Guardando...' : 'Guardar producto' }}
            </button>
          </div>
        </div>
      </div>
      <div
        v-if="showDiscardConfirmation"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
        @click.self="cancelDiscardChanges"
      >
        <div class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600"
          >
            <AlertTriangle class="h-5 w-5" />
          </div>

          <h3 class="mt-4 font-bold text-stone-900">¿Descartar los cambios?</h3>

          <p class="mt-2 text-sm leading-relaxed text-stone-500">
            Tenés cambios sin guardar. Si salís ahora, vas a perder toda la
            información que modificaste.
          </p>

          <div
            class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
          >
            <button
              type="button"
              @click="cancelDiscardChanges"
              class="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Seguir editando
            </button>

            <button
              type="button"
              @click="confirmCloseModal"
              class="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Descartar cambios
            </button>
          </div>
        </div>
      </div>
      <!-- Modal de eliminación de producto -->
      <div
        v-if="productToDelete"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-sm"
        @click.self="closeDeleteModal"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-product-title"
          class="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
        >
          <div class="p-5">
            <!-- Icono -->
            <div
              class="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600"
            >
              <AlertTriangle class="h-6 w-6" />
            </div>

            <!-- Mensaje -->
            <h2
              id="delete-product-title"
              class="mt-4 text-lg font-bold text-stone-900"
            >
              ¿Eliminar producto?
            </h2>

            <p class="mt-2 text-sm leading-relaxed text-stone-500">
              Estás por eliminar
              <span class="font-semibold text-stone-800">
                {{ productToDelete.name }} </span
              >. Esta acción no se puede deshacer.
            </p>
          </div>

          <!-- Acciones -->
          <div
            class="flex flex-col-reverse gap-2 border-t border-stone-100 bg-stone-50 p-4 sm:flex-row sm:justify-end"
          >
            <button
              type="button"
              @click="closeDeleteModal"
              :disabled="isDeletingProduct"
              class="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              @click="deleteProduct"
              :disabled="isDeletingProduct"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LoaderCircle
                v-if="isDeletingProduct"
                class="h-4 w-4 animate-spin"
              />

              <Trash2 v-else class="h-4 w-4" />

              {{ isDeletingProduct ? 'Eliminando...' : 'Eliminar producto' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
