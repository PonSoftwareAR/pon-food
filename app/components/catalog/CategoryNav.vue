<script setup lang="ts">
defineProps<{
  categories: {
    name: string;
    slug: string;
  }[];
}>();
</script>

<template>
  <nav class="flex gap-3 overflow-x-auto pb-2">
    <NuxtLink
      v-for="category in categories"
      :key="category.slug"
      :to="`/categoria/${category.slug}`"
      class="shrink-0 rounded-full bg-white border border-stone-200 px-5 py-2.5 text-sm font-medium text-stone-700 hover:bg-orange-500 hover:text-white hover:border-orange-500 transition"
    >
      {{ category.name }}
    </NuxtLink>
  </nav>
</template>
