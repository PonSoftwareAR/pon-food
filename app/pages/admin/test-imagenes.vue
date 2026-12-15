<script setup lang="ts">
import { ref } from 'vue';

definePageMeta({
  layout: 'admin',
});

const imageUrl = ref('');
const imageFileId = ref('');
</script>

<template>
  <div class="mx-auto max-w-xl space-y-6">
    <div>
      <h1 class="text-2xl font-semibold text-stone-900">Prueba de imágenes</h1>
      <p class="mt-1 text-sm text-stone-500">
        Probamos la integración con ImageKit.
      </p>
    </div>

    <ImageUploader
      v-model="imageUrl"
      folder="products"
      label="Imagen de prueba"
      @uploaded="imageFileId = $event.fileId"
    />

    <div v-if="imageUrl" class="rounded-xl bg-stone-100 p-4">
      <p class="text-sm font-medium text-stone-700">Resultado de la subida</p>

      <p class="mt-2 break-all text-xs text-stone-500">URL: {{ imageUrl }}</p>

      <p class="mt-2 break-all text-xs text-stone-500">
        File ID: {{ imageFileId }}
      </p>
    </div>
  </div>
</template>
