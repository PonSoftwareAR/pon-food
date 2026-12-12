<script setup lang="ts">
//import { computed } from 'vue';
import type { ProductOptionGroup } from '~~/shared/types/product';

const props = defineProps<{
  group: ProductOptionGroup;
  modelValue: string[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
}>();

const selectedCount = computed(() => props.modelValue.length);

function toggleOption(optionId: string) {
  const isSelected = props.modelValue.includes(optionId);

  if (isSelected) {
    emit(
      'update:modelValue',
      props.modelValue.filter((id) => id !== optionId),
    );
    return;
  }

  if (selectedCount.value >= props.group.maxSelections) {
    return;
  }

  emit('update:modelValue', [...props.modelValue, optionId]);
}

const selectionHint = computed(() => {
  const { minSelections, maxSelections } = props.group;

  if (minSelections === maxSelections) {
    return `Elegí ${maxSelections}`;
  }

  if (minSelections === 0) {
    return maxSelections === 1
      ? 'Opcional · Elegí hasta 1'
      : `Opcional · Elegí hasta ${maxSelections}`;
  }

  return `Elegí entre ${minSelections} y ${maxSelections}`;
});

function formatPrice(price: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
}
</script>

<template>
  <section class="border-b border-stone-200 py-5">
    <div class="mb-3">
      <h3 class="font-semibold text-stone-900">
        {{ group.name }}
      </h3>

      <p class="mt-1 text-xs text-stone-500">
        {{ selectionHint }}
        <span v-if="group.required"> · Obligatorio</span>
      </p>
    </div>

    <div class="space-y-3">
      <label
        v-for="option in group.options"
        :key="option.id"
        class="flex cursor-pointer items-center justify-between gap-3"
        :class="{
          'cursor-not-allowed opacity-40': !option.isAvailable,
        }"
      >
        <span class="flex-1">
          <span class="block text-sm font-medium text-stone-800">
            {{ option.name }}
          </span>

          <span class="text-xs text-stone-500">
            <template v-if="!option.isAvailable"> No disponible </template>

            <template v-else-if="option.price > 0">
              +{{ formatPrice(option.price) }}
            </template>

            <template v-else> Sin cargo </template>
          </span>
        </span>

        <input
          type="checkbox"
          :checked="modelValue.includes(option.id)"
          :disabled="
            !option.isAvailable ||
            (!modelValue.includes(option.id) &&
              selectedCount >= group.maxSelections)
          "
          @change="toggleOption(option.id)"
          class="h-5 w-5 rounded border-stone-300 accent-stone-900"
        />
      </label>
    </div>
  </section>
</template>
