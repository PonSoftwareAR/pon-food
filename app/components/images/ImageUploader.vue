<script setup lang="ts">
import { Image, upload } from '@imagekit/vue';
import { Camera, Images, LoaderCircle, Upload, X } from 'lucide-vue-next';

interface UploadAuthResponse {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
}

interface ImageUploadResponse {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
}

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    folder?: 'products' | 'logos';
    label?: string;
  }>(),
  {
    modelValue: '',
    folder: 'products',
    label: 'Imagen',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  uploaded: [image: ImageUploadResponse];
}>();

const config = useRuntimeConfig();

const galleryInput = ref<HTMLInputElement | null>(null);
const cameraInput = ref<HTMLInputElement | null>(null);

const isUploading = ref(false);
const progress = ref(0);
const errorMessage = ref('');

const storeId = config.public.storeId || 'ponfood-demo';

const uploadFolder = computed(() => `/ponfood/${storeId}/${props.folder}`);

function openGallery() {
  galleryInput.value?.click();
}

function openCamera() {
  cameraInput.value?.click();
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  if (!file) return;

  // Permite volver a seleccionar el mismo archivo.
  input.value = '';

  errorMessage.value = '';
  progress.value = 0;

  if (!file.type.startsWith('image/')) {
    errorMessage.value = 'El archivo seleccionado no es una imagen.';
    return;
  }

  const maxSize = 8 * 1024 * 1024;

  if (file.size > maxSize) {
    errorMessage.value = 'La imagen no puede superar los 8 MB.';
    return;
  }

  isUploading.value = true;

  try {
    const auth = await $fetch<UploadAuthResponse>('/api/admin/images/auth');

    const response = await upload({
      ...auth,
      file,
      fileName: file.name,
      folder: uploadFolder.value,
      useUniqueFileName: true,

      onProgress: (event) => {
        if (event.total > 0) {
          progress.value = Math.round((event.loaded / event.total) * 100);
        }
      },
    });

    // TODO: Verificar estos campos
    const image: ImageUploadResponse = {
      fileId: response.fileId!,
      name: response.name!,
      url: response.url!,
      thumbnailUrl: response.thumbnailUrl,
    };

    emit('update:modelValue', image.url);
    emit('uploaded', image);
  } catch (error: unknown) {
    console.error('ImageKit upload error:', error);

    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'No se pudo subir la imagen. Intentá nuevamente.';
  } finally {
    isUploading.value = false;
    progress.value = 0;
  }
}

function removeImage() {
  emit('update:modelValue', '');
  errorMessage.value = '';
}
</script>

<template>
  <div class="space-y-3">
    <label class="block text-sm font-medium text-stone-700">
      {{ label }}
    </label>

    <div
      v-if="modelValue"
      class="relative overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
    >
      <Image
        :url-endpoint="config.public.imagekitUrlEndpoint"
        :src="modelValue"
        :alt="label"
        class="h-48 w-full object-contain"
        width="600"
        height="400"
      />

      <button
        type="button"
        @click="removeImage"
        :disabled="isUploading"
        class="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-stone-600 shadow hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        aria-label="Eliminar imagen"
      >
        <X class="h-4 w-4" />
      </button>
    </div>

    <div
      v-else
      class="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 text-stone-400"
    >
      <Upload class="h-8 w-8" />
      <span class="text-sm">Todavía no hay una imagen</span>
      <span class="text-xs">JPG, PNG o WebP · Máximo 8 MB</span>
    </div>

    <div v-if="isUploading" class="space-y-2">
      <div class="flex items-center justify-between text-sm">
        <span class="text-stone-600">Subiendo imagen...</span>
        <span class="font-medium text-stone-700">{{ progress }}%</span>
      </div>

      <div class="h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          class="h-full rounded-full bg-stone-800 transition-all duration-200"
          :style="{ width: `${progress}%` }"
        />
      </div>
    </div>

    <div v-else class="flex flex-wrap gap-2">
      <button
        type="button"
        @click="openCamera"
        class="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
      >
        <Camera class="h-4 w-4" />
        Cámara
      </button>

      <button
        type="button"
        @click="openGallery"
        class="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
      >
        <Images class="h-4 w-4" />
        Galería
      </button>
    </div>

    <input
      ref="galleryInput"
      type="file"
      accept="image/*"
      class="hidden"
      @change="handleFileChange"
    />

    <input
      ref="cameraInput"
      type="file"
      accept="image/*"
      capture="environment"
      class="hidden"
      @change="handleFileChange"
    />

    <p v-if="errorMessage" class="text-sm text-red-600">
      {{ errorMessage }}
    </p>
  </div>
</template>
