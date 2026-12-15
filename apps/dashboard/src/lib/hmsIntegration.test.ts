import { describe, it, expect } from 'vitest';
import {
  BOOKING_TRANSITIONS,
  BookingStatus,
  CLEANING_TASK_TRANSITIONS,
  CleaningTaskStatus,
  HousekeepingStatus,
  PaymentMethod,
  RoomStatus,
  normalizeBookingStatus,
  normalizeCleaningTaskStatus,
  normalizeHousekeepingStatus,
  normalizePaymentMethod,
  normalizeRoomStatus,
} from './enums';
import { decodeJwtUser, extractApiErrorMessage } from './api';
import { formatTimeSpan } from '../services/hmsApi';

describe('.NET Enum normalization and state transitions', () => {
  it('normalizes integer and string enum values cleanly', () => {
    expect(normalizeBookingStatus(1)).toBe(BookingStatus.Confirmed);
    expect(normalizeBookingStatus('CheckedIn')).toBe(BookingStatus.CheckedIn);
    expect(normalizeBookingStatus('no_show')).toBe(BookingStatus.NoShow);

    expect(normalizeRoomStatus(3)).toBe(RoomStatus.Maintenance);
    expect(normalizeRoomStatus('OutOfService')).toBe(RoomStatus.OutOfService);

    expect(normalizeHousekeepingStatus(2)).toBe(HousekeepingStatus.Cleaning);
    expect(normalizeHousekeepingStatus('Inspected')).toBe(HousekeepingStatus.Inspected);

    expect(normalizeCleaningTaskStatus(2)).toBe(CleaningTaskStatus.InProgress);
    expect(normalizeCleaningTaskStatus('Completed')).toBe(CleaningTaskStatus.Completed);

    expect(normalizePaymentMethod(2)).toBe(PaymentMethod.UPI);
    expect(normalizePaymentMethod('BankTransfer')).toBe(PaymentMethod.BankTransfer);
  });

  it('matches exact BookingController and CleaningTasksController state machines', () => {
    expect(BOOKING_TRANSITIONS[BookingStatus.Pending]).toEqual([
      BookingStatus.Confirmed,
      BookingStatus.Cancelled,
    ]);
    expect(BOOKING_TRANSITIONS[BookingStatus.Confirmed]).toEqual([
      BookingStatus.CheckedIn,
      BookingStatus.NoShow,
      BookingStatus.Cancelled,
    ]);
    expect(BOOKING_TRANSITIONS[BookingStatus.CheckedIn]).toEqual([BookingStatus.CheckedOut]);
    expect(BOOKING_TRANSITIONS[BookingStatus.CheckedOut]).toEqual([]);

    expect(CLEANING_TASK_TRANSITIONS[CleaningTaskStatus.Pending]).toEqual([
      CleaningTaskStatus.Assigned,
      CleaningTaskStatus.InProgress,
    ]);
    expect(CLEANING_TASK_TRANSITIONS[CleaningTaskStatus.Completed]).toEqual([
      CleaningTaskStatus.Inspected,
    ]);
  });
});

describe('.NET API helpers', () => {
  it('formats TimeSpan values to HH:mm:ss', () => {
    expect(formatTimeSpan('14:00')).toBe('14:00:00');
    expect(formatTimeSpan('11:30:00')).toBe('11:30:00');
  });

  it('extracts message, Identity errors array, and ValidationProblemDetails errors', () => {
    expect(
      extractApiErrorMessage({
        response: { data: { message: 'Room number already exists.' } },
      }),
    ).toBe('Room number already exists.');

    expect(
      extractApiErrorMessage({
        response: {
          data: { errors: ['Passwords must have at least one uppercase letter.'] },
        },
      }),
    ).toBe('Passwords must have at least one uppercase letter.');

    expect(
      extractApiErrorMessage({
        response: {
          data: {
            title: 'One or more validation errors occurred.',
            errors: { Phone: ['The Phone field is not valid.'] },
          },
        },
      }),
    ).toBe('The Phone field is not valid.');

    expect(
      extractApiErrorMessage({
        response: {
          data: 'MySqlConnector.MySqlException (0x80004005): Unable to connect to any of the specified MySQL hosts.',
        },
      }),
    ).toBe('Database connection error in backend API (ensure MySQL80 service is running).');
  });

  it('decodes .NET JWT claims including TenantId', () => {
    const payload = {
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'user-123',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Aarav Mehta',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'aarav@hotel.com',
      TenantId: '42',
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const encoded = btoa(JSON.stringify(payload));
    const user = decodeJwtUser(`header.${encoded}.sig`);
    expect(user).toMatchObject({
      userId: 'user-123',
      name: 'Aarav Mehta',
      email: 'aarav@hotel.com',
      tenantId: 42,
    });
  });
});
