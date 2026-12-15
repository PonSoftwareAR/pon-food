<script setup lang="ts">
import { LockKeyhole } from 'lucide-vue-next';
</script>

<template>
  <footer class="bg-stone-900 text-stone-300 py-8 mt-12">
    <div class="max-w-6xl mx-auto px-4 text-center">
      <p class="font-semibold text-white">PonFood</p>
      <p class="text-sm mt-2">Comida rica, hecha con dedicación.</p>

      <div class="flex justify-end mt-5">
        <NuxtLink
          to="/admin/login"
          class="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-300 transition-colors"
        >
          <LockKeyhole :size="13" />
          Acceso administrativo
        </NuxtLink>
      </div>

      <p class="text-xs text-stone-500 mt-5">
        © {{ new Date().getFullYear() }} PonFood
      </p>
    </div>
  </footer>
</template>
