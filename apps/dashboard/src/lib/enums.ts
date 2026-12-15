/**
 * Exact enum definitions matching HotelManagementSystem.Enums (.NET System.Text.Json
 * serializes and deserializes enums as 0-based integers by default).
 */

export enum BookingStatus {
  Pending = 0,
  Confirmed = 1,
  CheckedIn = 2,
  CheckedOut = 3,
  Cancelled = 4,
  NoShow = 5,
}

export enum RoomStatus {
  Available = 0,
  Occupied = 1,
  Reserved = 2,
  Maintenance = 3,
  OutOfService = 4,
}

export enum HousekeepingStatus {
  Clean = 0,
  Dirty = 1,
  Cleaning = 2,
  Inspected = 3,
}

export enum CleaningTaskStatus {
  Pending = 0,
  Assigned = 1,
  InProgress = 2,
  Completed = 3,
  Inspected = 4,
}

export enum PaymentMethod {
  Cash = 0,
  Card = 1,
  UPI = 2,
  BankTransfer = 3,
  Other = 4,
}

export const STAFF_ROLES = [
  'Manager',
  'Receptionist',
  'Housekeeping',
  'Accountant',
] as const;

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; key: string; badgeClass: string; chartColor: string }
> = {
  [BookingStatus.Pending]: {
    label: 'Pending',
    key: 'pending',
    badgeClass: 'bg-telivity-yellow/20 text-telivity-navy border border-telivity-yellow/40',
    chartColor: '#eec517',
  },
  [BookingStatus.Confirmed]: {
    label: 'Confirmed',
    key: 'confirmed',
    badgeClass: 'bg-telivity-dark-teal text-white',
    chartColor: '#00a692',
  },
  [BookingStatus.CheckedIn]: {
    label: 'Checked In',
    key: 'checked_in',
    badgeClass: 'bg-telivity-deep-blue text-white',
    chartColor: '#016491',
  },
  [BookingStatus.CheckedOut]: {
    label: 'Checked Out',
    key: 'checked_out',
    badgeClass: 'bg-telivity-slate text-white',
    chartColor: '#444863',
  },
  [BookingStatus.Cancelled]: {
    label: 'Cancelled',
    key: 'cancelled',
    badgeClass: 'bg-gray-200 text-telivity-slate',
    chartColor: '#bbbbc4',
  },
  [BookingStatus.NoShow]: {
    label: 'No-Show',
    key: 'no_show',
    badgeClass: 'bg-telivity-orange text-white',
    chartColor: '#f2641b',
  },
};

export const ROOM_STATUS_META: Record<
  RoomStatus,
  { label: string; key: string; badgeClass: string; cardClass: string; chartColor: string }
> = {
  [RoomStatus.Available]: {
    label: 'Available',
    key: 'available',
    badgeClass: 'bg-telivity-dark-teal text-white',
    cardClass: 'border-telivity-dark-teal/70 bg-telivity-dark-teal/5',
    chartColor: '#00a692',
  },
  [RoomStatus.Occupied]: {
    label: 'Occupied',
    key: 'occupied',
    badgeClass: 'bg-telivity-teal text-white',
    cardClass: 'border-telivity-teal bg-telivity-teal/10',
    chartColor: '#06bdb4',
  },
  [RoomStatus.Reserved]: {
    label: 'Reserved',
    key: 'reserved',
    badgeClass: 'bg-telivity-deep-blue text-white',
    cardClass: 'border-telivity-deep-blue/70 bg-telivity-deep-blue/5',
    chartColor: '#016491',
  },
  [RoomStatus.Maintenance]: {
    label: 'Maintenance',
    key: 'maintenance',
    badgeClass: 'bg-telivity-orange text-white',
    cardClass: 'border-telivity-orange/80 bg-telivity-orange/10',
    chartColor: '#f2641b',
  },
  [RoomStatus.OutOfService]: {
    label: 'Out of Service',
    key: 'out_of_service',
    badgeClass: 'bg-telivity-mid-grey text-white',
    cardClass: 'border-gray-300 bg-gray-100/80',
    chartColor: '#bbbbc4',
  },
};

export const HOUSEKEEPING_STATUS_META: Record<
  HousekeepingStatus,
  { label: string; key: string; badgeClass: string; chartColor: string }
> = {
  [HousekeepingStatus.Clean]: {
    label: 'Clean',
    key: 'clean',
    badgeClass: 'bg-telivity-dark-teal/15 text-telivity-dark-teal border border-telivity-dark-teal/30',
    chartColor: '#00a692',
  },
  [HousekeepingStatus.Dirty]: {
    label: 'Dirty',
    key: 'dirty',
    badgeClass: 'bg-telivity-orange/15 text-telivity-orange border border-telivity-orange/30',
    chartColor: '#f2641b',
  },
  [HousekeepingStatus.Cleaning]: {
    label: 'Cleaning',
    key: 'cleaning',
    badgeClass: 'bg-telivity-teal/15 text-telivity-teal border border-telivity-teal/30',
    chartColor: '#06bdb4',
  },
  [HousekeepingStatus.Inspected]: {
    label: 'Inspected',
    key: 'inspected',
    badgeClass: 'bg-telivity-deep-blue/15 text-telivity-deep-blue border border-telivity-deep-blue/30',
    chartColor: '#016491',
  },
};

export const CLEANING_TASK_STATUS_META: Record<
  CleaningTaskStatus,
  { label: string; key: string; badgeClass: string; chartColor: string }
> = {
  [CleaningTaskStatus.Pending]: {
    label: 'Pending',
    key: 'pending',
    badgeClass: 'bg-telivity-orange text-white',
    chartColor: '#f2641b',
  },
  [CleaningTaskStatus.Assigned]: {
    label: 'Assigned',
    key: 'assigned',
    badgeClass: 'bg-telivity-deep-blue text-white',
    chartColor: '#016491',
  },
  [CleaningTaskStatus.InProgress]: {
    label: 'In Progress',
    key: 'in_progress',
    badgeClass: 'bg-telivity-teal text-white',
    chartColor: '#06bdb4',
  },
  [CleaningTaskStatus.Completed]: {
    label: 'Completed',
    key: 'completed',
    badgeClass: 'bg-telivity-dark-teal text-white',
    chartColor: '#00a692',
  },
  [CleaningTaskStatus.Inspected]: {
    label: 'Inspected',
    key: 'inspected',
    badgeClass: 'bg-telivity-purple text-white',
    chartColor: '#5838c0',
  },
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; chartColor: string; pillClass: string }
> = {
  [PaymentMethod.Cash]: {
    label: 'Cash',
    chartColor: '#00a692',
    pillClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  },
  [PaymentMethod.Card]: {
    label: 'Card',
    chartColor: '#016491',
    pillClass: 'bg-sky-50 text-sky-700 border border-sky-200',
  },
  [PaymentMethod.UPI]: {
    label: 'UPI',
    chartColor: '#5838c0',
    pillClass: 'bg-violet-50 text-violet-700 border border-violet-200',
  },
  [PaymentMethod.BankTransfer]: {
    label: 'Bank Transfer',
    chartColor: '#06bdb4',
    pillClass: 'bg-teal-50 text-teal-700 border border-teal-200',
  },
  [PaymentMethod.Other]: {
    label: 'Other',
    chartColor: '#bbbbc4',
    pillClass: 'bg-gray-100 text-telivity-slate border border-gray-200',
  },
};

/** Exact state transitions allowed by BookingsController.cs */
export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.Pending]: [BookingStatus.Confirmed, BookingStatus.Cancelled],
  [BookingStatus.Confirmed]: [BookingStatus.CheckedIn, BookingStatus.NoShow, BookingStatus.Cancelled],
  [BookingStatus.CheckedIn]: [BookingStatus.CheckedOut],
  [BookingStatus.CheckedOut]: [],
  [BookingStatus.Cancelled]: [],
  [BookingStatus.NoShow]: [],
};

/** Exact state transitions allowed by CleaningTasksController.cs */
export const CLEANING_TASK_TRANSITIONS: Record<CleaningTaskStatus, CleaningTaskStatus[]> = {
  [CleaningTaskStatus.Pending]: [CleaningTaskStatus.Assigned, CleaningTaskStatus.InProgress],
  [CleaningTaskStatus.Assigned]: [CleaningTaskStatus.InProgress],
  [CleaningTaskStatus.InProgress]: [CleaningTaskStatus.Completed],
  [CleaningTaskStatus.Completed]: [CleaningTaskStatus.Inspected],
  [CleaningTaskStatus.Inspected]: [],
};

function createEnumNormalizer<T extends number>(
  enumObj: Record<string, number | string>,
  meta: Record<number, unknown>,
  fallback: T,
) {
  return (value: T | string | number | null | undefined): T => {
    if (typeof value === 'number' && value in meta) return value as T;
    if (typeof value === 'string') {
      const asNum = Number(value);
      if (value.trim() !== '' && !Number.isNaN(asNum) && asNum in meta) return asNum as T;
      const needle = value.replace(/[\s_-]/g, '').toLowerCase();
      for (const [key, val] of Object.entries(enumObj)) {
        if (typeof val === 'number' && key.toLowerCase() === needle) {
          return val as T;
        }
      }
    }
    return fallback;
  };
}

export const normalizeBookingStatus = createEnumNormalizer<BookingStatus>(
  BookingStatus,
  BOOKING_STATUS_META,
  BookingStatus.Pending,
);

export const normalizeRoomStatus = createEnumNormalizer<RoomStatus>(
  RoomStatus,
  ROOM_STATUS_META,
  RoomStatus.Available,
);

export const normalizeHousekeepingStatus = createEnumNormalizer<HousekeepingStatus>(
  HousekeepingStatus,
  HOUSEKEEPING_STATUS_META,
  HousekeepingStatus.Clean,
);

export const normalizeCleaningTaskStatus = createEnumNormalizer<CleaningTaskStatus>(
  CleaningTaskStatus,
  CLEANING_TASK_STATUS_META,
  CleaningTaskStatus.Pending,
);

export const normalizePaymentMethod = createEnumNormalizer<PaymentMethod>(
  PaymentMethod,
  PAYMENT_METHOD_META,
  PaymentMethod.Cash,
);
