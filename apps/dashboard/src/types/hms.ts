import type {
  BookingStatus,
  CleaningTaskStatus,
  HousekeepingStatus,
  PaymentMethod,
  RoomStatus,
} from '../lib/enums';

export interface RegisterDto {
  fullName: string;
  tenantName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  tenantId: number;
  userId: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  userId: string;
  tenantId: number | null;
}

export interface DecodedUser {
  userId: string;
  name: string;
  email: string;
  tenantId: number | null;
  exp?: number;
}

export interface TenantInfo {
  tenantId: number;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
}

export interface HotelDto {
  hotelId: number;
  tenantId: number;
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  phone: string;
  email: string;
  checkInTime: string;
  checkOutTime: string;
  isActive: boolean;
  createdAt: string;
  tenant?: TenantInfo | null;
}

export interface CreateHotelDto {
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  phone: string;
  email: string;
  checkInTime: string;
  checkOutTime: string;
}

export interface PatchHotelDto {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  phone?: string;
  email?: string;
  checkInTime?: string;
  checkOutTime?: string;
}

export interface RoomTypeDto {
  roomTypeId: number;
  name: string;
  description?: string | null;
  capacity: number;
  numberOfBeds: number;
  numberOfBedrooms: number;
  basePrice: number;
  isActive: boolean;
}

export interface CreateRoomTypeDto {
  name: string;
  description?: string | null;
  capacity: number;
  numberOfBeds: number;
  numberOfBedrooms: number;
  basePrice: number;
}

export interface UpdateRoomTypeDto {
  name?: string;
  description?: string | null;
  capacity?: number;
  numberOfBeds?: number;
  numberOfBedrooms?: number;
  basePrice?: number;
}

export interface RoomDto {
  roomId: number;
  hotelId: number;
  roomTypeId: number;
  roomTypeName?: string;
  roomNumber: string;
  floor: number;
  price: number;
  status: RoomStatus;
  housekeepingStatus: HousekeepingStatus;
  isActive: boolean;
}

export interface CreateRoomDto {
  roomNumber: string;
  floor: number;
  roomTypeId: number;
  price: number;
  status: RoomStatus;
  housekeepingStatus: HousekeepingStatus;
}

export interface PatchRoomDto {
  roomNumber?: string;
  roomTypeId?: number;
  price?: number;
}

export interface RoomFilterParams {
  floor?: number;
  roomTypeId?: number;
  status?: RoomStatus;
  housekeepingStatus?: HousekeepingStatus;
}

export interface GuestDto {
  guestId: number;
  fullName: string;
  email?: string | null;
  phone: string;
  address?: string | null;
  identificationType?: string | null;
  identificationNumber?: string | null;
  createdAt?: string;
}

export interface CreateGuestDto {
  fullName: string;
  email?: string;
  phone: string;
  address?: string;
  identificationType?: string;
  identificationNumber?: string;
}

export interface PatchGuestDto {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  identificationType?: string;
  identificationNumber?: string;
}

export interface BookingDto {
  bookingId: number;
  bookingNumber: string;
  guestId: number;
  guestName: string;
  roomId: number;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  bookingStatus: BookingStatus;
  createdAt: string;
}

export interface CreateBookingDto {
  guestId: number;
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
}

export interface PatchBookingDto {
  guestId?: number;
  roomId?: number;
  checkInDate?: string;
  checkOutDate?: string;
  numberOfGuests?: number;
}

export interface BookingFilterParams {
  bookingStatus?: BookingStatus;
  guestId?: number;
  roomId?: number;
  fromDate?: string;
  toDate?: string;
}

export interface AvailabilityParams {
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests?: number;
  roomTypeId?: number;
}

export interface AvailableRoomDto {
  roomId: number;
  roomNumber: string;
  floor: number;
  roomTypeId: number;
  roomTypeName: string;
  capacity: number;
  price: number;
  roomStatus: RoomStatus;
}

export interface CleaningTaskDto {
  cleaningTaskId: number;
  roomId: number;
  roomNumber: string;
  taskDescription: string;
  cleaningTaskStatus: CleaningTaskStatus;
  createdAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface CreateCleaningTaskDto {
  roomId: number;
  taskDescription: string;
}

export interface CleaningTaskFilterParams {
  status?: CleaningTaskStatus;
  roomId?: number;
  fromDate?: string;
  toDate?: string;
}

export interface PaymentDto {
  paymentId: number;
  bookingId: number;
  bookingNumber: string;
  guestName: string;
  roomNumber: string;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string | null;
  notes?: string | null;
  paymentDate: string;
  createdAt: string;
}

export interface CreatePaymentDto {
  bookingId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  notes?: string;
}

export interface PaymentFilterParams {
  bookingId?: number;
  paymentMethod?: PaymentMethod;
  fromDate?: string;
  toDate?: string;
}

export interface PaymentMethodSummaryDto {
  paymentMethod: PaymentMethod;
  totalAmount: number;
  paymentCount: number;
}

export interface PaymentSummaryDto {
  totalCollected: number;
  totalPayments: number;
  outstandingAmount: number;
  methodBreakdown: PaymentMethodSummaryDto[];
}

export interface StaffDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  isActive: boolean;
  createdAt: string;
  roles: string[];
}

export interface CreateStaffDto {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  role: StaffRole;
}

export interface UpdateStaffDto {
  fullName?: string;
  phoneNumber?: string;
}

export type StaffRole = 'Manager' | 'Receptionist' | 'Housekeeping' | 'Accountant';

export interface DashboardOverviewDto {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  reservedRooms: number;
  maintenanceRooms: number;
  outOfServiceRooms: number;
  totalGuests: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  checkedInBookings: number;
  checkedOutBookings: number;
  cancelledBookings: number;
  noShowBookings: number;
  totalRevenueCollected: number;
  outstandingAmount: number;
  pendingCleaningTasks: number;
  assignedCleaningTasks: number;
  inProgressCleaningTasks: number;
  completedCleaningTasks: number;
  inspectedCleaningTasks: number;
}

export interface BookingReportDto {
  totalBookings: number;
  statusBreakdown: { bookingStatus: BookingStatus; count: number }[];
}

export interface RevenueReportDto {
  totalCollected: number;
  totalPayments: number;
  averagePayment: number;
  methodBreakdown: {
    paymentMethod: PaymentMethod;
    totalAmount: number;
    paymentCount: number;
  }[];
}

export interface OccupancyReportDto {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  reservedRooms: number;
  maintenanceRooms: number;
  outOfServiceRooms: number;
  occupancyPercentage: number;
}

export interface HousekeepingReportDto {
  totalRooms: number;
  roomStatusBreakdown: { housekeepingStatus: HousekeepingStatus; count: number }[];
  totalTasks: number;
  taskStatusBreakdown: { cleaningTaskStatus: CleaningTaskStatus; count: number }[];
}

export interface RecentBookingDto {
  bookingId: number;
  bookingNumber: string;
  guestName: string;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  bookingStatus: BookingStatus;
  createdAt: string;
}
