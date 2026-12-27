<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import {
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  LoaderCircle,
  AlertCircle,
  X,
  Check,
  ArrowUpDown,
  FolderOpen,
  Save,
} from 'lucide-vue-next';

import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
  ReorderCategoriesInput,
} from '~~/shared/types/category';

definePageMeta({
  layout: 'admin',
});

const categories = ref<Category[]>([]);

const isLoading = ref(true);
const isSavingOrder = ref(false);
const isSavingCategory = ref(false);
const deletingCategoryId = ref<string | null>(null);

const errorMessage = ref('');
const successMessage = ref('');

const showModal = ref(false);
const editingCategoryId = ref<string | null>(null);
const formName = ref('');
const formIsActive = ref(true);

const savedOrderSnapshot = ref('');

const categoryToDelete = ref<Category | null>(null);
const isDeletingCategory = ref(false);

// Orden pendiente de guardar.
const hasUnsavedOrder = computed(() => {
  const currentOrder = JSON.stringify(
    categories.value.map((category) => category.id),
  );

  return currentOrder !== savedOrderSnapshot.value;
});

const isEditing = computed(() => editingCategoryId.value !== null);

const modalTitle = computed(() =>
  isEditing.value ? 'Editar categoría' : 'Nueva categoría',
);

function saveOrderSnapshot() {
  savedOrderSnapshot.value = JSON.stringify(
    categories.value.map((category) => category.id),
  );
}

function getErrorMessage(error: any, fallback: string) {
  return error?.data?.statusMessage || fallback;
}

async function fetchCategories() {
  isLoading.value = true;
  errorMessage.value = '';

  try {
    categories.value = await $fetch<Category[]>('/api/admin/categories');

    saveOrderSnapshot();
  } catch (error: any) {
    errorMessage.value = getErrorMessage(
      error,
      'No pudimos cargar las categorías. Intentá nuevamente.',
    );
  } finally {
    isLoading.value = false;
  }
}

// Ordenamiento local.
function moveCategory(index: number, direction: -1 | 1) {
  const targetIndex = index + direction;

  if (
    targetIndex < 0 ||
    targetIndex >= categories.value.length ||
    isSavingOrder.value
  ) {
    return;
  }

  const updatedCategories = [...categories.value];

  const [category] = updatedCategories.splice(index, 1);
  updatedCategories.splice(targetIndex, 0, category!);

  categories.value = updatedCategories;
}

async function saveOrder() {
  if (!hasUnsavedOrder.value || isSavingOrder.value) return;

  isSavingOrder.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    const body: ReorderCategoriesInput = {
      categoryIds: categories.value.map((category) => category.id),
    };

    await $fetch('/api/admin/categories/reorder', {
      method: 'PATCH',
      body,
    });

    saveOrderSnapshot();
    successMessage.value =
      'El orden de las categorías se guardó correctamente.';
  } catch (error: any) {
    errorMessage.value = getErrorMessage(
      error,
      'No pudimos guardar el orden de las categorías.',
    );
  } finally {
    isSavingOrder.value = false;
  }
}

function resetForm() {
  editingCategoryId.value = null;
  formName.value = '';
  formIsActive.value = true;
}

function openCreateModal() {
  resetForm();
  showModal.value = true;
  errorMessage.value = '';
}

function openEditModal(category: Category) {
  resetForm();

  editingCategoryId.value = category.id;
  formName.value = category.name;
  formIsActive.value = category.isActive;

  showModal.value = true;
  errorMessage.value = '';
}

function closeModal() {
  if (isSavingCategory.value) return;

  showModal.value = false;
  resetForm();
}

async function saveCategory() {
  if (isSavingCategory.value) return;

  const name = formName.value.trim();

  if (!name) {
    errorMessage.value = 'Ingresá el nombre de la categoría.';
    return;
  }

  isSavingCategory.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    if (editingCategoryId.value) {
      const body: UpdateCategoryInput = {
        name,
        isActive: formIsActive.value,
      };

      await $fetch<Category>(
        `/api/admin/categories/${editingCategoryId.value}`,
        {
          method: 'PUT',
          body,
        },
      );

      successMessage.value = 'Categoría actualizada correctamente.';
    } else {
      const body: CreateCategoryInput = { name };

      await $fetch<Category>('/api/admin/categories', {
        method: 'POST',
        body,
      });

      successMessage.value = 'Categoría creada correctamente.';
    }

    showModal.value = false;
    resetForm();

    await fetchCategories();
  } catch (error: any) {
    errorMessage.value = getErrorMessage(
      error,
      'No pudimos guardar la categoría.',
    );
  } finally {
    isSavingCategory.value = false;
  }
}

function openDeleteModal(category: Category) {
  if (isDeletingCategory.value) return;

  categoryToDelete.value = category;
}

function closeDeleteModal() {
  if (isDeletingCategory.value) return;

  categoryToDelete.value = null;
}

async function deleteCategory() {
  const category = categoryToDelete.value;

  if (!category || isDeletingCategory.value) return;

  isDeletingCategory.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    await $fetch(`/api/admin/categories/${category.id}`, {
      method: 'DELETE',
    });

    categoryToDelete.value = null;
    successMessage.value = 'Categoría eliminada correctamente.';

    await fetchCategories();
  } catch (error: any) {
    errorMessage.value = getErrorMessage(
      error,
      'No pudimos eliminar la categoría.',
    );
  } finally {
    isDeletingCategory.value = false;
  }
}

function dismissMessages() {
  errorMessage.value = '';
  successMessage.value = '';
}

// Protección contra pérdida del orden sin guardar.
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedOrder.value) return;

  event.preventDefault();
  event.returnValue = '';
}

onBeforeRouteLeave(() => {
  if (!hasUnsavedOrder.value) return true;

  return window.confirm(
    'Tenés cambios en el orden de las categorías sin guardar. ¿Querés salir?',
  );
});

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload);
  fetchCategories();
});

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Encabezado -->
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-stone-900">Categorías</h1>

        <p class="text-sm text-stone-500 mt-1">
          Organizá las categorías que aparecen en el menú.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 shrink-0"
      >
        <Plus :size="17" />
        <span class="hidden sm:inline">Nueva categoría</span>
        <span class="sm:hidden">Nueva</span>
      </button>
    </div>

    <!-- Mensajes -->
    <div
      v-if="errorMessage"
      role="alert"
      class="flex items-start gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
    >
      <AlertCircle :size="18" class="shrink-0 mt-0.5" />

      <p class="flex-1">
        {{ errorMessage }}
      </p>

      <button
        type="button"
        @click="dismissMessages"
        aria-label="Cerrar mensaje"
      >
        <X :size="17" />
      </button>
    </div>

    <div
      v-if="successMessage"
      role="status"
      class="flex items-start gap-2 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
    >
      <Check :size="18" class="shrink-0 mt-0.5" />

      <p class="flex-1">
        {{ successMessage }}
      </p>

      <button
        type="button"
        @click="dismissMessages"
        aria-label="Cerrar mensaje"
      >
        <X :size="17" />
      </button>
    </div>

    <!-- Resumen -->
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <div class="bg-white border border-stone-200 rounded-xl p-4">
        <div class="flex items-center gap-2 text-stone-500 text-sm">
          <FolderOpen :size="17" />
          Categorías
        </div>

        <p class="text-2xl font-bold text-stone-900 mt-2">
          {{ categories.length }}
        </p>
      </div>

      <div class="bg-white border border-stone-200 rounded-xl p-4">
        <div class="flex items-center gap-2 text-stone-500 text-sm">
          <Check :size="17" />
          Activas
        </div>

        <p class="text-2xl font-bold text-stone-900 mt-2">
          {{ categories.filter((category) => category.isActive).length }}
        </p>
      </div>

      <div
        class="hidden sm:block bg-white border border-stone-200 rounded-xl p-4"
      >
        <div class="flex items-center gap-2 text-stone-500 text-sm">
          <ArrowUpDown :size="17" />
          Inactivas
        </div>

        <p class="text-2xl font-bold text-stone-900 mt-2">
          {{ categories.filter((category) => !category.isActive).length }}
        </p>
      </div>
    </div>

    <!-- Listado -->
    <section
      class="bg-white border border-stone-200 rounded-xl overflow-hidden"
    >
      <div class="p-4 sm:p-5 border-b border-stone-100">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="font-semibold text-stone-900">Orden de visualización</h2>

            <p class="text-xs text-stone-500 mt-1">
              Las categorías activas aparecen en el menú público.
            </p>
          </div>

          <span class="text-xs text-stone-500 shrink-0">
            {{ categories.length }} en total
          </span>
        </div>
      </div>

      <!-- Cargando -->
      <div v-if="isLoading" class="flex justify-center py-16">
        <LoaderCircle :size="30" class="animate-spin text-stone-400" />
      </div>

      <!-- Vacío -->
      <div v-else-if="categories.length === 0" class="p-10 text-center">
        <FolderOpen :size="36" class="mx-auto text-stone-300" />

        <h3 class="font-semibold text-stone-800 mt-4">
          Todavía no hay categorías
        </h3>

        <p class="text-sm text-stone-500 mt-1">
          Creá la primera categoría para comenzar a organizar el menú.
        </p>

        <button
          type="button"
          @click="openCreateModal"
          class="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800"
        >
          <Plus :size="17" />
          Crear categoría
        </button>
      </div>

      <!-- Categorías -->
      <div v-else class="p-3 sm:p-4 space-y-2">
        <article
          v-for="(category, index) in categories"
          :key="category.id"
          class="flex items-center gap-3 p-3 sm:p-4 rounded-xl border border-stone-200"
          :class="category.isActive ? 'bg-white' : 'bg-stone-50'"
        >
          <!-- Posición -->
          <div class="flex flex-col items-center shrink-0">
            <span class="text-xs font-semibold text-stone-400">
              {{ index + 1 }}
            </span>

            <GripVertical :size="17" class="text-stone-300 mt-1" />
          </div>

          <!-- Información -->
          <div class="flex-1 min-w-0">
            <p
              class="font-semibold truncate"
              :class="category.isActive ? 'text-stone-900' : 'text-stone-500'"
            >
              {{ category.name }}
            </p>

            <div class="flex flex-wrap items-center gap-2 mt-1.5">
              <span
                class="text-xs font-medium px-2 py-0.5 rounded-full"
                :class="
                  category.isActive
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-600'
                "
              >
                {{ category.isActive ? 'Activa' : 'Inactiva' }}
              </span>

              <span class="text-xs text-stone-400 truncate">
                {{ category.slug }}
              </span>
            </div>
          </div>

          <!-- Orden -->
          <div class="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              @click="moveCategory(index, -1)"
              :disabled="index === 0 || isSavingOrder"
              aria-label="Subir categoría"
              class="p-1.5 rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-25 disabled:cursor-not-allowed"
            >
              <ChevronUp :size="19" />
            </button>

            <button
              type="button"
              @click="moveCategory(index, 1)"
              :disabled="index === categories.length - 1 || isSavingOrder"
              aria-label="Bajar categoría"
              class="p-1.5 rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-25 disabled:cursor-not-allowed"
            >
              <ChevronDown :size="19" />
            </button>
          </div>

          <!-- Acciones -->
          <div
            class="flex items-center gap-1 shrink-0 border-l border-stone-100 pl-2"
          >
            <button
              type="button"
              @click="openEditModal(category)"
              aria-label="Editar categoría"
              class="p-2 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            >
              <Pencil :size="17" />
            </button>

            <button
              type="button"
              @click="openDeleteModal(category)"
              :disabled="isDeletingCategory"
              aria-label="Eliminar categoría"
              class="p-2 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
            >
              <LoaderCircle
                v-if="deletingCategoryId === category.id"
                :size="17"
                class="animate-spin"
              />

              <Trash2 v-else :size="17" />
            </button>
          </div>
        </article>
      </div>

      <!-- Pie del listado -->
      <div
        v-if="!isLoading && categories.length > 0"
        class="p-4 border-t border-stone-100 bg-stone-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <p class="text-xs text-stone-500">Modificá el orden con las flechas.</p>

        <button
          type="button"
          @click="saveOrder"
          :disabled="!hasUnsavedOrder || isSavingOrder"
          class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          :class="
            hasUnsavedOrder
              ? 'bg-stone-900 text-white hover:bg-stone-800'
              : 'bg-stone-200 text-stone-400 cursor-not-allowed'
          "
        >
          <LoaderCircle v-if="isSavingOrder" :size="16" class="animate-spin" />

          <Check v-else :size="16" />

          {{ isSavingOrder ? 'Guardando...' : 'Guardar orden' }}
        </button>
      </div>
    </section>

    <!-- Modal crear / editar -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
        @click.self="closeModal"
      >
        <div
          class="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden"
          role="dialog"
          aria-modal="true"
          :aria-label="modalTitle"
        >
          <!-- Cabecera -->
          <div
            class="flex items-center justify-between p-5 border-b border-stone-100"
          >
            <div>
              <h2 class="text-lg font-bold text-stone-900">
                {{ modalTitle }}
              </h2>

              <p class="text-xs text-stone-500 mt-1">
                Completá los datos de la categoría.
              </p>
            </div>

            <button
              type="button"
              @click="closeModal"
              :disabled="isSavingCategory"
              aria-label="Cerrar"
              class="p-2 rounded-lg text-stone-400 hover:bg-stone-100 disabled:opacity-40"
            >
              <X :size="20" />
            </button>
          </div>

          <!-- Formulario -->
          <form @submit.prevent="saveCategory" class="p-5 space-y-5">
            <div>
              <label
                for="category-name"
                class="block text-sm font-medium text-stone-700 mb-2"
              >
                Nombre
              </label>

              <input
                id="category-name"
                v-model="formName"
                type="text"
                maxlength="100"
                required
                autofocus
                placeholder="Ej: Hamburguesas"
                class="w-full px-3.5 py-3 rounded-lg border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent"
              />

              <p class="text-xs text-stone-400 mt-1.5">
                El enlace de la categoría se genera automáticamente.
              </p>
            </div>

            <!-- Estado (solo al editar) -->
            <div
              v-if="isEditing"
              class="flex items-center justify-between gap-4 p-4 rounded-lg bg-stone-50 border border-stone-200"
            >
              <div>
                <p class="text-sm font-semibold text-stone-800">
                  Categoría activa
                </p>

                <p class="text-xs text-stone-500 mt-1">
                  Las categorías inactivas no aparecen en el menú.
                </p>
              </div>

              <input
                v-model="formIsActive"
                type="checkbox"
                class="w-5 h-5 accent-stone-900 shrink-0"
              />
            </div>

            <!-- Error del formulario -->
            <div
              v-if="errorMessage"
              role="alert"
              class="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              <AlertCircle :size="17" class="shrink-0 mt-0.5" />
              {{ errorMessage }}
            </div>

            <!-- Acciones -->
            <div class="flex flex-col-reverse sm:flex-row gap-2 pt-2">
              <button
                type="button"
                @click="closeModal"
                :disabled="isSavingCategory"
                class="flex-1 py-3 px-4 rounded-lg border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                :disabled="isSavingCategory || !formName.trim()"
                class="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
              >
                <LoaderCircle
                  v-if="isSavingCategory"
                  :size="17"
                  class="animate-spin"
                />

                {{ isSavingCategory ? 'Guardando...' : 'Guardar categoría' }}
              </button>
            </div>
          </form>
        </div>
      </div>
      <!-- Confirmación de eliminación -->
      <div
        v-if="categoryToDelete"
        class="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
        @click.self="closeDeleteModal"
      >
        <div
          class="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-category-title"
          aria-describedby="delete-category-description"
        >
          <div class="p-5 sm:p-6">
            <div class="flex items-start gap-3">
              <div
                class="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0"
              >
                <AlertCircle :size="21" />
              </div>

              <div>
                <h2
                  id="delete-category-title"
                  class="text-lg font-bold text-stone-900"
                >
                  ¿Eliminar categoría?
                </h2>

                <p
                  id="delete-category-description"
                  class="text-sm text-stone-500 mt-1"
                >
                  Estás por eliminar
                  <strong class="text-stone-800">
                    {{ categoryToDelete.name }} </strong
                  >. Esta acción no se puede deshacer.
                </p>
              </div>
            </div>

            <div class="flex flex-col-reverse sm:flex-row gap-2 mt-6">
              <button
                type="button"
                @click="closeDeleteModal"
                :disabled="isDeletingCategory"
                class="flex-1 py-3 px-4 rounded-lg border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                @click="deleteCategory"
                :disabled="isDeletingCategory"
                class="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                <LoaderCircle
                  v-if="isDeletingCategory"
                  :size="17"
                  class="animate-spin"
                />

                {{
                  isDeletingCategory ? 'Eliminando...' : 'Eliminar categoría'
                }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
    <!-- Guardado de orden pendiente -->
    <Transition
      enter-active-class="transition-all duration-200"
      enter-from-class="opacity-0 translate-y-3"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-200"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-3"
    >
      <div
        v-if="!isLoading && hasUnsavedOrder"
        class="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-40 flex items-center gap-3 bg-stone-900 text-white pl-4 pr-2 py-2 rounded-xl shadow-xl"
      >
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-amber-400"></span>

          <span class="text-xs sm:text-sm font-medium">
            Tenés cambios sin guardar
          </span>
        </div>

        <button
          type="button"
          @click="saveOrder"
          :disabled="isSavingOrder"
          class="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-stone-900 text-xs font-semibold hover:bg-stone-100 disabled:opacity-50 transition-colors"
        >
          <LoaderCircle v-if="isSavingOrder" :size="15" class="animate-spin" />

          <Save v-else :size="15" />

          Guardar
        </button>
      </div>
    </Transition>
  </div>
</template>
