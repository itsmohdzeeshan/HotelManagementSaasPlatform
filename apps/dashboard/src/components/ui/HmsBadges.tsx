import {
  BOOKING_STATUS_META,
  CLEANING_TASK_STATUS_META,
  HOUSEKEEPING_STATUS_META,
  PAYMENT_METHOD_META,
  ROOM_STATUS_META,
  normalizeBookingStatus,
  normalizeCleaningTaskStatus,
  normalizeHousekeepingStatus,
  normalizePaymentMethod,
  normalizeRoomStatus,
  type BookingStatus,
  type CleaningTaskStatus,
  type HousekeepingStatus,
  type PaymentMethod,
  type RoomStatus,
} from '../../lib/enums';

function Pill({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${className}`}
    >
      {label}
    </span>
  );
}

export function BookingStatusBadge({
  status,
  className = '',
}: {
  status: BookingStatus | number | string;
  className?: string;
}) {
  const meta = BOOKING_STATUS_META[normalizeBookingStatus(status)];
  return <Pill label={meta.label} className={`${meta.badgeClass} ${className}`} />;
}

export function RoomStatusBadge({
  status,
  className = '',
}: {
  status: RoomStatus | number | string;
  className?: string;
}) {
  const meta = ROOM_STATUS_META[normalizeRoomStatus(status)];
  return <Pill label={meta.label} className={`${meta.badgeClass} ${className}`} />;
}

export function HousekeepingStatusBadge({
  status,
  className = '',
}: {
  status: HousekeepingStatus | number | string;
  className?: string;
}) {
  const meta = HOUSEKEEPING_STATUS_META[normalizeHousekeepingStatus(status)];
  return <Pill label={meta.label} className={`${meta.badgeClass} ${className}`} />;
}

export function CleaningTaskStatusBadge({
  status,
  className = '',
}: {
  status: CleaningTaskStatus | number | string;
  className?: string;
}) {
  const meta = CLEANING_TASK_STATUS_META[normalizeCleaningTaskStatus(status)];
  return <Pill label={meta.label} className={`${meta.badgeClass} ${className}`} />;
}

export function PaymentMethodBadge({
  method,
  className = '',
}: {
  method: PaymentMethod | number | string;
  className?: string;
}) {
  const meta = PAYMENT_METHOD_META[normalizePaymentMethod(method)];
  return <Pill label={meta.label} className={`${meta.pillClass} ${className}`} />;
}
