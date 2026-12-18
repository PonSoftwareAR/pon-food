<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { LockKeyhole, User, Eye, EyeOff, LoaderCircle } from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
});

const username = ref('');
const password = ref('');
const showPassword = ref(false);
const isSubmitting = ref(false);
const isCheckingSession = ref(true);
const errorMessage = ref('');

// Si ya existe una sesión válida, redirigimos al panel.
onMounted(async () => {
  try {
    await $fetch('/api/admin/auth/me');
    await navigateTo('/admin');
  } catch {
    // No hay una sesión válida: puede continuar con el login.
  } finally {
    isCheckingSession.value = false;
  }
});

async function handleLogin() {
  if (isSubmitting.value) return;

  errorMessage.value = '';
  isSubmitting.value = true;

  try {
    const response = await $fetch('/api/admin/auth/login', {
      method: 'POST',
      body: {
        username: username.value.trim(),
        password: password.value,
      },
    });

    console.log('Login response:', response);

    const session = await $fetch('/api/admin/auth/me');

    console.log('Session response:', session);

    await navigateTo('/admin');
  } catch (error) {
    console.error('Login error:', error);
    errorMessage.value = 'No se pudo completar el inicio de sesión.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="w-full max-w-md">
    <div v-if="isCheckingSession" class="flex justify-center py-16">
      <LoaderCircle class="w-7 h-7 text-stone-400 animate-spin" />
    </div>

    <div
      v-else
      class="bg-white rounded-2xl shadow-sm border border-stone-200 p-7 sm:p-9"
    >
      <div class="text-center mb-8">
        <div
          class="w-14 h-14 mx-auto rounded-2xl bg-stone-900 text-white flex items-center justify-center mb-4"
        >
          <LockKeyhole :size="25" />
        </div>

        <h1 class="text-2xl font-bold text-stone-900">Iniciar sesión</h1>

        <p class="text-sm text-stone-500 mt-2">
          Ingresá tus credenciales para acceder al panel.
        </p>
      </div>

      <form @submit.prevent="handleLogin" class="space-y-5">
        <div>
          <label
            for="username"
            class="block text-sm font-medium text-stone-700 mb-2"
          >
            Usuario
          </label>

          <div class="relative">
            <User
              :size="18"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            />

            <input
              id="username"
              v-model="username"
              type="text"
              autocomplete="username"
              placeholder="Tu usuario"
              required
              :disabled="isSubmitting"
              class="w-full pl-10 pr-4 py-3 rounded-lg border border-stone-300 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent disabled:bg-stone-50"
            />
          </div>
        </div>

        <div>
          <label
            for="password"
            class="block text-sm font-medium text-stone-700 mb-2"
          >
            Contraseña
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
              autocomplete="current-password"
              placeholder="Tu contraseña"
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
        </div>

        <div
          v-if="errorMessage"
          role="alert"
          class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {{ errorMessage }}
        </div>

        <button
          type="submit"
          :disabled="isSubmitting || !username.trim() || !password"
          class="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-stone-900 text-white font-medium hover:bg-stone-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <LoaderCircle v-if="isSubmitting" :size="18" class="animate-spin" />

          <span>
            {{ isSubmitting ? 'Ingresando...' : 'Ingresar' }}
          </span>
        </button>
      </form>
    </div>
  </div>
</template>
