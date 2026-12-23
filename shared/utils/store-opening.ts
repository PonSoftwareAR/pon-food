import type {
  DaySchedule,
  OpeningPeriod,
  StoreConfig,
  WeekDay,
} from '../types/store-config';

const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const WEEK_DAYS: WeekDay[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const DAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

export interface StoreOpeningStatus {
  isOpen: boolean;
  mode: StoreConfig['opening']['mode'];
  today: WeekDay;
  todaySchedule: DaySchedule;
  currentPeriod: OpeningPeriod | null;
  minutesUntilOpen: number | null;
}

function getLocalTimeParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  const dayIndex = DAY_INDEX[values.weekday ?? ''];

  if (dayIndex === undefined) {
    throw new Error('No se pudo determinar el día de la semana.');
  }

  const hour = Number(values.hour);
  const minute = Number(values.minute);

  return {
    dayIndex,
    minuteOfDay: hour * 60 + minute,
  };
}

function parseTime(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);

  return hours! * 60 + minutes!;
}

function getPeriodBounds(dayIndex: number, period: OpeningPeriod) {
  const start = dayIndex * MINUTES_PER_DAY + parseTime(period.open);
  let end = dayIndex * MINUTES_PER_DAY + parseTime(period.close);

  // Si el cierre es anterior o igual a la apertura,
  // el período termina al día siguiente.
  if (end <= start) {
    end += MINUTES_PER_DAY;
  }

  return { start, end };
}

export function getStoreOpeningStatus(
  config: StoreConfig,
  date: Date = new Date(),
): StoreOpeningStatus {
  const { dayIndex, minuteOfDay } = getLocalTimeParts(date);

  const today = WEEK_DAYS[dayIndex]!;
  const todaySchedule = config.opening.schedule[today];

  if (config.opening.mode === 'manual') {
    return {
      isOpen: config.opening.manualStatus === 'open',
      mode: 'manual',
      today,
      todaySchedule,
      currentPeriod: null,
      minutesUntilOpen: null,
    };
  }

  const currentMinute = dayIndex * MINUTES_PER_DAY + minuteOfDay;

  let currentPeriod: OpeningPeriod | null = null;
  let nextOpening: number | null = null;

  WEEK_DAYS.forEach((weekDay, index) => {
    const schedule = config.opening.schedule[weekDay];

    if (!schedule.enabled) return;

    schedule.periods.forEach((period) => {
      const { start, end } = getPeriodBounds(index, period);

      // Comprobamos también períodos que comenzaron ayer
      // y continúan después de la medianoche.
      for (const weekOffset of [-1, 0, 1]) {
        const adjustedStart = start + weekOffset * MINUTES_PER_WEEK;
        const adjustedEnd = end + weekOffset * MINUTES_PER_WEEK;

        if (currentMinute >= adjustedStart && currentMinute < adjustedEnd) {
          currentPeriod = period;
        }
      }

      // Buscamos la próxima apertura futura.
      let minutesUntil = (start - currentMinute) % MINUTES_PER_WEEK;

      if (minutesUntil < 0) {
        minutesUntil += MINUTES_PER_WEEK;
      }

      if (minutesUntil === 0) {
        minutesUntil = MINUTES_PER_WEEK;
      }

      if (nextOpening === null || minutesUntil < nextOpening) {
        nextOpening = minutesUntil;
      }
    });
  });

  const isOpen = currentPeriod !== null;

  return {
    isOpen,
    mode: 'automatic',
    today,
    todaySchedule,
    currentPeriod,
    minutesUntilOpen: isOpen ? null : nextOpening,
  };
}
