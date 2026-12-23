<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
});

const password = ref('');
const confirmPassword = ref('');

const showPassword = ref(false);
const showConfirmPassword = ref(false);

const isSubmitting = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const passwordMatches = computed(
  () => !confirmPassword.value || password.value === confirmPassword.value,
);

const isPasswordValid = computed(
  () => password.value.length >= 8 && password.value.length <= 200,
);

const canSubmit = computed(
  () =>
    isPasswordValid.value &&
    passwordMatches.value &&
    confirmPassword.value.length > 0 &&
    !isSubmitting.value,
);

async function handleChangePassword() {
  if (!canSubmit.value) return;

  errorMessage.value = '';
  successMessage.value = '';
  isSubmitting.value = true;

  try {
    await $fetch('/api/admin/auth/change-password', {
      method: 'POST',
      body: {
        password: password.value,
        confirmPassword: confirmPassword.value,
      },
    });

    successMessage.value = 'Tu contraseña fue actualizada correctamente.';

    password.value = '';
    confirmPassword.value = '';

    await navigateTo('/admin');
  } catch (error: any) {
    console.error('Password change error:', error);

    errorMessage.value =
      error?.data?.statusMessage ??
      'No se pudo actualizar la contraseña. Intentá nuevamente.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="w-full max-w-md">
    <div
      class="bg-white rounded-2xl shadow-sm border border-stone-200 p-7 sm:p-9"
    >
      <div class="text-center mb-8">
        <div
          class="w-14 h-14 mx-auto rounded-2xl bg-stone-900 text-white flex items-center justify-center mb-4"
        >
          <ShieldCheck :size="25" />
        </div>

        <h1 class="text-2xl font-bold text-stone-900">Cambiar contraseña</h1>

        <p class="text-sm text-stone-500 mt-2">
          Para continuar, necesitás establecer una nueva contraseña para tu
          cuenta.
        </p>
      </div>

      <div
        class="flex items-start gap-3 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 mb-6"
      >
        <LockKeyhole :size="18" class="text-amber-700 shrink-0 mt-0.5" />

        <p class="text-sm text-amber-800">
          Estás utilizando una contraseña temporal. Elegí una nueva contraseña
          personal para proteger tu cuenta.
        </p>
      </div>

      <form @submit.prevent="handleChangePassword" class="space-y-5">
        <div>
          <label
            for="password"
            class="block text-sm font-medium text-stone-700 mb-2"
          >
            Nueva contraseña
          </label>

          <div class="relative">
            <LockKeyhole
              :size="18"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            />

            <input
              id="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Ingresá tu nueva contraseña"
              minlength="8"
              maxlength="200"
              required
              :disabled="isSubmitting"
              class="w-full pl-10 pr-12 py-3 rounded-lg border border-stone-300 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent disabled:bg-stone-50"
            />

            <button
              type="button"
              @click="showPassword = !showPassword"
              :aria-label="
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              "
              class="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors"
            >
              <EyeOff v-if="showPassword" :size="18" />
              <Eye v-else :size="18" />
            </button>
          </div>

          <p class="text-xs text-stone-500 mt-2">
            Debe tener entre 8 y 200 caracteres.
          </p>
        </div>

        <div>
          <label
            for="confirmPassword"
            class="block text-sm font-medium text-stone-700 mb-2"
          >
            Confirmar nueva contraseña
          </label>

          <div class="relative">
            <LockKeyhole
              :size="18"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            />

            <input
              id="confirmPassword"
              v-model="confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Repetí tu nueva contraseña"
              minlength="8"
              maxlength="200"
              required
              :disabled="isSubmitting"
              class="w-full pl-10 pr-12 py-3 rounded-lg border border-stone-300 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent disabled:bg-stone-50"
            />

            <button
              type="button"
              @click="showConfirmPassword = !showConfirmPassword"
              :aria-label="
                showConfirmPassword
                  ? 'Ocultar confirmación'
                  : 'Mostrar confirmación'
              "
              class="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors"
            >
              <EyeOff v-if="showConfirmPassword" :size="18" />
              <Eye v-else :size="18" />
            </button>
          </div>

          <p
            v-if="confirmPassword && !passwordMatches"
            class="text-xs text-red-600 mt-2"
          >
            Las contraseñas no coinciden.
          </p>

          <p
            v-else-if="confirmPassword && passwordMatches"
            class="text-xs text-green-700 mt-2 flex items-center gap-1"
          >
            <CheckCircle2 :size="14" />
            Las contraseñas coinciden.
          </p>
        </div>

        <div
          v-if="errorMessage"
          role="alert"
          class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {{ errorMessage }}
        </div>

        <div
          v-if="successMessage"
          role="status"
          class="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"
        >
          {{ successMessage }}
        </div>

        <button
          type="submit"
          :disabled="!canSubmit"
          class="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-stone-900 text-white font-medium hover:bg-stone-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <LoaderCircle v-if="isSubmitting" :size="18" class="animate-spin" />

          <span>
            {{ isSubmitting ? 'Actualizando...' : 'Guardar nueva contraseña' }}
          </span>
        </button>
      </form>
    </div>
  </div>
</template>
