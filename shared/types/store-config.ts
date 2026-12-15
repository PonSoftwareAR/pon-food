export type OpeningMode = 'automatic' | 'manual';

export type ManualStoreStatus = 'open' | 'closed';

export type WeekDay =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface OpeningPeriod {
  open: string;
  close: string;
}

export interface DaySchedule {
  enabled: boolean;
  periods: OpeningPeriod[];
}

export interface StoreSchedule {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

export interface StoreConfig {
  name: string;
  logoUrl: string;
  phone: string;
  address: string;

  opening: {
    mode: OpeningMode;
    manualStatus: ManualStoreStatus;
    schedule: StoreSchedule;
  };

  ordering: {
    delivery: {
      enabled: boolean;
      fee: number;
    };
    pickup: {
      enabled: boolean;
    };
  };

  paymentMethods: {
    cash: boolean;
    bankTransfer: {
      enabled: boolean;
      alias: string;
    };
    mercadoPago: boolean;
  };
}
