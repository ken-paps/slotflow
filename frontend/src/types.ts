export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface User {
  id: number;
  name: string;
  business_name: string;
  slug: string;
  email: string;
  phone: string;
  bio: string;
  created_at?: string;
  updated_at?: string;
}

export interface PublicProvider {
  id: number;
  name: string;
  business_name: string;
  slug: string;
  phone: string;
  bio: string;
}

export interface Service {
  id: number;
  user_id: number;
  name: string;
  duration_minutes: number;
  price_kes: number;
  description: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AvailabilityRule {
  id?: number;
  user_id?: number;
  day_of_week: number; // 0 = Sun .. 6 = Sat
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  is_open: boolean;
}

export interface TimeSlot {
  start_time: string;
  end_time: string;
}

export interface Booking {
  id: number;
  user_id: number;
  service_id: number;
  booking_ref: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  status: BookingStatus;
  notes: string;
  service?: Service;
  created_at?: string;
  updated_at?: string;
}

export interface DashboardStats {
  today_bookings: number;
  upcoming_bookings: number;
  completed_revenue_kes: number;
  active_services: number;
}
