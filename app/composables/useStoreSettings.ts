import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { StoreConfig } from '~~/shared/types/store-config';
import { getStoreOpeningStatus } from '~~/shared/utils/store-opening';

export async function useStoreSettings() {
  const { data, pending, error } = await useFetch<{ config: StoreConfig }>(
    '/api/settings',
  );

  // Actualizamos la hora para recalcular el estado cada minuto.
  const currentTime = ref(Date.now());
  let interval: ReturnType<typeof setInterval> | undefined;

  onMounted(() => {
    interval = setInterval(() => {
      currentTime.value = Date.now();
    }, 60_000);
  });

  onBeforeUnmount(() => {
    if (interval) clearInterval(interval);
  });

  const config = computed(() => data.value?.config ?? null);

  const openingStatus = computed(() => {
    if (!config.value) return null;

    return getStoreOpeningStatus(config.value, new Date(currentTime.value));
  });

  const isOpen = computed(() => openingStatus.value?.isOpen ?? false);

  const todayHours = computed(() => {
    const schedule = openingStatus.value?.todaySchedule;

    if (!schedule?.enabled || !schedule.periods.length) {
      return 'Sin atención hoy';
    }

    return schedule.periods
      .map((period) => `${period.open} a ${period.close}`)
      .join(' · ');
  });

  const statusLabel = computed(() => {
    if (!openingStatus.value) return 'Consultando horario...';

    return isOpen.value ? 'Abierto' : 'Cerrado';
  });

  const statusDescription = computed(() => {
    if (!openingStatus.value) return '';

    if (isOpen.value) {
      if (openingStatus.value.mode === 'manual') {
        return todayHours.value;
      }

      const period = openingStatus.value.currentPeriod;

      return period ? `Abierto · hasta las ${period.close}` : 'Abierto';
    }

    if (openingStatus.value.mode === 'manual') {
      return 'El local está cerrado en este momento.';
    }

    const minutes = openingStatus.value.minutesUntilOpen;

    if (minutes === null) {
      return 'No hay una próxima apertura programada.';
    }

    if (minutes < 30) {
      return `Abre en ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
    }

    if (minutes < 60) {
      return `Próxima apertura en ${minutes} minutos.`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours < 24) {
      return remainingMinutes
        ? `Próxima apertura en ${hours} h ${remainingMinutes} min.`
        : `Próxima apertura en ${hours} ${hours === 1 ? 'hora' : 'horas'}.`;
    }

    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    return `Próxima apertura en ${days} ${days === 1 ? 'día' : 'días'}${
      remainingHours ? ` y ${remainingHours} h` : ''
    }.`;
  });

  const availableServices = computed(() => {
    if (!config.value) return [];

    const services: string[] = [];

    if (config.value.ordering.delivery.enabled) {
      services.push('Delivery');
    }

    if (config.value.ordering.pickup.enabled) {
      services.push('Retiro por el local');
    }

    return services;
  });

  return {
    config,
    pending,
    error,
    openingStatus,
    isOpen,
    todayHours,
    statusLabel,
    statusDescription,
    availableServices,
  };
}
