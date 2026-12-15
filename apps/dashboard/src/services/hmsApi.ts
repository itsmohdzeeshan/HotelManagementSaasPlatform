import { api } from '../lib/api';
import type {
  AvailabilityParams,
  AvailableRoomDto,
  BookingDto,
  BookingFilterParams,
  BookingReportDto,
  CleaningTaskDto,
  CleaningTaskFilterParams,
  CreateBookingDto,
  CreateCleaningTaskDto,
  CreateGuestDto,
  CreateHotelDto,
  CreatePaymentDto,
  CreateRoomDto,
  CreateRoomTypeDto,
  CreateStaffDto,
  DashboardOverviewDto,
  GuestDto,
  HotelDto,
  HousekeepingReportDto,
  LoginDto,
  LoginResponse,
  OccupancyReportDto,
  PatchBookingDto,
  PatchGuestDto,
  PatchHotelDto,
  PatchRoomDto,
  PaymentDto,
  PaymentFilterParams,
  PaymentSummaryDto,
  RecentBookingDto,
  RegisterDto,
  RegisterResponse,
  RevenueReportDto,
  RoomDto,
  RoomFilterParams,
  RoomTypeDto,
  StaffDto,
  StaffRole,
  UpdateRoomTypeDto,
  UpdateStaffDto,
} from '../types/hms';
import type { BookingStatus, CleaningTaskStatus, HousekeepingStatus, RoomStatus } from '../lib/enums';

/** Ensure .NET TimeSpan receives HH:mm:ss format. */
export function formatTimeSpan(value: string): string {
  const trimmed = value.trim();
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`;
  return trimmed;
}

export const authApi = {
  register: (dto: RegisterDto) =>
    api.post<RegisterResponse>('/Auth/register', dto).then((r) => r.data),
  login: (dto: LoginDto) =>
    api.post<LoginResponse>('/Auth/login', dto).then((r) => r.data),
};

export const hotelsApi = {
  getMyHotel: () =>
    api.get<HotelDto>('/Hotels/my-hotel', { skipErrorToast: true }).then((r) => r.data),
  createHotel: (dto: CreateHotelDto) =>
    api
      .post<{ message: string; hotelId: number }>('/Hotels', {
        ...dto,
        checkInTime: formatTimeSpan(dto.checkInTime),
        checkOutTime: formatTimeSpan(dto.checkOutTime),
      })
      .then((r) => r.data),
  patchMyHotel: (dto: PatchHotelDto) =>
    api
      .patch<{ message: string }>('/Hotels/my-hotel', {
        ...dto,
        ...(dto.checkInTime ? { checkInTime: formatTimeSpan(dto.checkInTime) } : {}),
        ...(dto.checkOutTime ? { checkOutTime: formatTimeSpan(dto.checkOutTime) } : {}),
      })
      .then((r) => r.data),
  deactivateMyHotel: () =>
    api.delete<{ message: string }>('/Hotels/my-hotel').then((r) => r.data),
};

export const roomTypesApi = {
  getAll: () => api.get<RoomTypeDto[]>('/RoomTypes').then((r) => r.data),
  getById: (id: number) => api.get<RoomTypeDto>(`/RoomTypes/${id}`).then((r) => r.data),
  create: (dto: CreateRoomTypeDto) =>
    api.post<{ message: string; roomType: RoomTypeDto }>('/RoomTypes', dto).then((r) => r.data),
  patch: (id: number, dto: UpdateRoomTypeDto) =>
    api
      .patch<{ message: string; roomType: RoomTypeDto }>(`/RoomTypes/${id}`, dto)
      .then((r) => r.data),
  remove: (id: number) =>
    api.delete<{ message: string }>(`/RoomTypes/${id}`).then((r) => r.data),
};

export const roomsApi = {
  getAll: (params?: RoomFilterParams) =>
    api.get<RoomDto[]>('/Rooms', { params }).then((r) => r.data),
  getById: (id: number) => api.get<RoomDto>(`/Rooms/${id}`).then((r) => r.data),
  create: (dto: CreateRoomDto) => api.post<RoomDto>('/Rooms', dto).then((r) => r.data),
  patch: (id: number, dto: PatchRoomDto) =>
    api.patch<RoomDto>(`/Rooms/${id}`, dto).then((r) => r.data),
  updateStatus: (id: number, status: RoomStatus) =>
    api.patch(`/Rooms/${id}/status`, { status }).then((r) => r.data),
  updateHousekeeping: (id: number, housekeepingStatus: HousekeepingStatus) =>
    api.patch(`/Rooms/${id}/housekeeping`, { housekeepingStatus }).then((r) => r.data),
  remove: (id: number) => api.delete(`/Rooms/${id}`).then((r) => r.data),
};

export const guestsApi = {
  getAll: () => api.get<GuestDto[]>('/Guests').then((r) => r.data),
  getById: (id: number) => api.get<GuestDto>(`/Guests/${id}`).then((r) => r.data),
  search: (term: string) =>
    api.get<GuestDto[]>('/Guests/search', { params: { term } }).then((r) => r.data),
  create: (dto: CreateGuestDto) =>
    api.post<GuestDto & { message: string }>('/Guests', dto).then((r) => r.data),
  patch: (id: number, dto: PatchGuestDto) =>
    api.patch<GuestDto>(`/Guests/${id}`, dto).then((r) => r.data),
  remove: (id: number) => api.delete(`/Guests/${id}`).then((r) => r.data),
  activate: (id: number) => api.patch(`/Guests/${id}/activate`).then((r) => r.data),
};

export const bookingsApi = {
  getAll: (params?: BookingFilterParams) =>
    api.get<BookingDto[]>('/Bookings', { params }).then((r) => r.data),
  getById: (id: number) => api.get<BookingDto>(`/Bookings/${id}`).then((r) => r.data),
  create: (dto: CreateBookingDto) =>
    api.post<BookingDto>('/Bookings', dto).then((r) => r.data),
  patch: (id: number, dto: PatchBookingDto) =>
    api.patch<BookingDto>(`/Bookings/${id}`, dto).then((r) => r.data),
  updateStatus: (id: number, bookingStatus: BookingStatus) =>
    api.patch(`/Bookings/${id}/status`, { bookingStatus }).then((r) => r.data),
  cancel: (id: number) => api.delete(`/Bookings/${id}`).then((r) => r.data),
  checkAvailability: (params: AvailabilityParams) =>
    api.get<AvailableRoomDto[]>('/Bookings/availability', { params }).then((r) => r.data),
};

export const cleaningTasksApi = {
  getAll: (params?: CleaningTaskFilterParams) =>
    api.get<CleaningTaskDto[]>('/CleaningTasks', { params }).then((r) => r.data),
  getById: (id: number) =>
    api.get<CleaningTaskDto>(`/CleaningTasks/${id}`).then((r) => r.data),
  create: (dto: CreateCleaningTaskDto) =>
    api.post<CleaningTaskDto>('/CleaningTasks', dto).then((r) => r.data),
  patch: (id: number, taskDescription: string) =>
    api.patch(`/CleaningTasks/${id}`, { taskDescription }).then((r) => r.data),
  updateStatus: (id: number, status: CleaningTaskStatus) =>
    api.patch(`/CleaningTasks/${id}/status`, { status }).then((r) => r.data),
  remove: (id: number) => api.delete(`/CleaningTasks/${id}`).then((r) => r.data),
};

export const paymentsApi = {
  getAll: (params?: PaymentFilterParams) =>
    api.get<PaymentDto[]>('/Payments', { params }).then((r) => r.data),
  getSummary: (params?: { fromDate?: string; toDate?: string }) =>
    api.get<PaymentSummaryDto>('/Payments/summary', { params }).then((r) => r.data),
  getById: (id: number) => api.get<PaymentDto>(`/Payments/${id}`).then((r) => r.data),
  getByBooking: (bookingId: number) =>
    api.get<PaymentDto[]>(`/Payments/booking/${bookingId}`).then((r) => r.data),
  create: (dto: CreatePaymentDto) =>
    api.post<PaymentDto>('/Payments', dto).then((r) => r.data),
};

export const staffApi = {
  getAll: (params?: { role?: string; includeInactive?: boolean }) =>
    api.get<StaffDto[]>('/Staff', { params, skipErrorToast: true }).then((r) => r.data),
  getById: (id: string) => api.get<StaffDto>(`/Staff/${id}`).then((r) => r.data),
  create: (dto: CreateStaffDto) =>
    api.post<{ message: string; staff: StaffDto }>('/Staff', dto).then((r) => r.data),
  patch: (id: string, dto: UpdateStaffDto) =>
    api.patch<{ message: string; staff: StaffDto }>(`/Staff/${id}`, dto).then((r) => r.data),
  updateStatus: (id: string, isActive: boolean) =>
    api.patch(`/Staff/${id}/status`, { isActive }).then((r) => r.data),
  updateRole: (id: string, role: StaffRole) =>
    api.patch(`/Staff/${id}/role`, { role }).then((r) => r.data),
  remove: (id: string) => api.delete(`/Staff/${id}`).then((r) => r.data),
};

export const dashboardApi = {
  getOverview: () =>
    api.get<DashboardOverviewDto>('/Dashboard/overview').then((r) => r.data),
  getBookingReport: (params?: { fromDate?: string; toDate?: string }) =>
    api.get<BookingReportDto>('/Dashboard/booking-report', { params }).then((r) => r.data),
  getRevenueReport: (params?: { fromDate?: string; toDate?: string }) =>
    api.get<RevenueReportDto>('/Dashboard/revenue-report', { params }).then((r) => r.data),
  getOccupancyReport: () =>
    api.get<OccupancyReportDto>('/Dashboard/occupancy-report').then((r) => r.data),
  getHousekeepingReport: () =>
    api.get<HousekeepingReportDto>('/Dashboard/housekeeping-report').then((r) => r.data),
  getRecentBookings: (limit = 10) =>
    api.get<RecentBookingDto[]>('/Dashboard/recent-bookings', { params: { limit } }).then((r) => r.data),
};
