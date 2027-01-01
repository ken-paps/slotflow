import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CalendarCheck,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  X,
  Clock,
  ListChecks,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { StatusPill } from '../components/StatusPill';
import { apiRequest } from '../lib/api';
import {
  DAY_NAMES,
  ORDERED_DAYS,
  formatDuration,
  formatKes,
  formatReadableDate,
  todayISO,
} from '../lib/format';
import type { AvailabilityRule, Booking, BookingStatus, DashboardStats, Service } from '../types';

type TabKey = 'overview' | 'bookings' | 'services' | 'availability';

interface ServiceFormState {
  id?: number;
  name: string;
  duration_minutes: string;
  price_kes: string;
  description: string;
  is_active: boolean;
}

const EMPTY_SERVICE_FORM: ServiceFormState = {
  name: '',
  duration_minutes: '45',
  price_kes: '1000',
  description: '',
  is_active: true,
};

function defaultWeeklyRules(): AvailabilityRule[] {
  return ORDERED_DAYS.map((day) => ({
    day_of_week: day,
    start_time: '09:00',
    end_time: '18:00',
    is_open: day !== 0,
  }));
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<TabKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState<DashboardStats>({
    today_bookings: 0,
    upcoming_bookings: 0,
    completed_revenue_kes: 0,
    active_services: 0,
  });
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [rules, setRules] = useState<AvailabilityRule[]>(defaultWeeklyRules());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updatingBookingId, setUpdatingBookingId] = useState<number | null>(null);

  // Bookings filters
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [loadingBookings, setLoadingBookings] = useState(false);

  // Service modal
  const [modalOpen, setModalOpen] = useState(false);
  const [serviceForm, setServiceForm] = useState<ServiceFormState>(EMPTY_SERVICE_FORM);
  const [savingService, setSavingService] = useState(false);

  // Availability save
  const [savingRules, setSavingRules] = useState(false);

  const sharePath = `/book/${user?.slug || 'fade-studio'}`;
  const shareUrl = `${window.location.origin}${sharePath}`;

  const loadCoreData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [statsRes, bookingsRes, servicesRes, rulesRes] = await Promise.all([
        apiRequest<DashboardStats>('/dashboard/stats', { auth: true }),
        apiRequest<{ bookings: Booking[] }>('/bookings', { auth: true }),
        apiRequest<{ services: Service[] }>('/services', { auth: true }),
        apiRequest<{ rules: AvailabilityRule[] }>('/availability', { auth: true }),
      ]);
      setStats(statsRes);
      setAllBookings(bookingsRes.bookings || []);
      setServices(servicesRes.services || []);

      const fetchedMap = new Map((rulesRes.rules || []).map((r) => [r.day_of_week, r]));
      setRules(
        ORDERED_DAYS.map(
          (day) =>
            fetchedMap.get(day) || {
              day_of_week: day,
              start_time: '09:00',
              end_time: '18:00',
              is_open: day !== 0,
            },
        ),
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  const loadFilteredBookings = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (dateFilter) params.set('date', dateFilter);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest<{ bookings: Booking[] }>(`/bookings${query}`, { auth: true });
      setFilteredBookings(res.bookings || []);
    } catch {
      showToast('Failed to filter bookings.', 'error');
    } finally {
      setLoadingBookings(false);
    }
  }, [statusFilter, dateFilter, showToast]);

  useEffect(() => {
    if (tab === 'bookings') {
      loadFilteredBookings();
    }
  }, [tab, loadFilteredBookings]);

  const upcomingBookings = useMemo(() => {
    const today = todayISO();
    return allBookings.filter(
      (b) => b.booking_date >= today && (b.status === 'pending' || b.status === 'confirmed'),
    );
  }, [allBookings]);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Booking link copied to clipboard!', 'success');
    } catch {
      showToast('Could not copy automatically. Copy the URL manually.', 'info');
    }
  };

  const handleStatusChange = async (bookingId: number, status: BookingStatus) => {
    setUpdatingBookingId(bookingId);
    try {
      const res = await apiRequest<{ booking: Booking }>(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({ status }),
      });

      setAllBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
      setFilteredBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));

      const freshStats = await apiRequest<DashboardStats>('/dashboard/stats', { auth: true });
      setStats(freshStats);

      showToast(`Booking marked as ${status}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const openCreateService = () => {
    setServiceForm(EMPTY_SERVICE_FORM);
    setModalOpen(true);
  };

  const openEditService = (svc: Service) => {
    setServiceForm({
      id: svc.id,
      name: svc.name,
      duration_minutes: String(svc.duration_minutes),
      price_kes: String(svc.price_kes),
      description: svc.description || '',
      is_active: svc.is_active,
    });
    setModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingService(true);
    const payload = {
      name: serviceForm.name.trim(),
      duration_minutes: Number(serviceForm.duration_minutes),
      price_kes: Number(serviceForm.price_kes),
      description: serviceForm.description.trim(),
      is_active: serviceForm.is_active,
    };

    try {
      if (serviceForm.id) {
        const res = await apiRequest<{ service: Service }>(`/services/${serviceForm.id}`, {
          method: 'PATCH',
          auth: true,
          body: JSON.stringify(payload),
        });
        setServices((prev) => prev.map((s) => (s.id === serviceForm.id ? res.service : s)));
        showToast('Service updated.', 'success');
      } else {
        const res = await apiRequest<{ service: Service }>('/services', {
          method: 'POST',
          auth: true,
          body: JSON.stringify(payload),
        });
        setServices((prev) => [res.service, ...prev]);
        showToast('Service created.', 'success');
      }

      const freshStats = await apiRequest<DashboardStats>('/dashboard/stats', { auth: true });
      setStats(freshStats);
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save service.', 'error');
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (svc: Service) => {
    try {
      await apiRequest<{ message: string }>(`/services/${svc.id}`, {
        method: 'DELETE',
        auth: true,
      });
      setServices((prev) => prev.filter((s) => s.id !== svc.id));
      const freshStats = await apiRequest<DashboardStats>('/dashboard/stats', { auth: true });
      setStats(freshStats);
      showToast('Service deleted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete service.', 'error');
    }
  };

  const updateRuleField = (day: number, patch: Partial<AvailabilityRule>) => {
    setRules((prev) => prev.map((r) => (r.day_of_week === day ? { ...r, ...patch } : r)));
  };

  const handleSaveAvailability = async () => {
    setSavingRules(true);
    try {
      const res = await apiRequest<{ rules: AvailabilityRule[] }>('/availability', {
        method: 'PUT',
        auth: true,
        body: JSON.stringify({ rules }),
      });
      const map = new Map((res.rules || []).map((r) => [r.day_of_week, r]));
      setRules(ORDERED_DAYS.map((day) => map.get(day) || rules.find((r) => r.day_of_week === day)!));
      showToast('Weekly availability saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save availability.', 'error');
    } finally {
      setSavingRules(false);
    }
  };

  const navItems: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'bookings', label: 'Bookings', icon: ListChecks },
    { key: 'services', label: 'Services', icon: Briefcase },
    { key: 'availability', label: 'Availability', icon: Clock },
  ];

  const renderBookingActions = (b: Booking) => {
    const busy = updatingBookingId === b.id;
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {b.status === 'pending' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleStatusChange(b.id, 'confirmed')}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            Confirm
          </button>
        )}
        {(b.status === 'pending' || b.status === 'confirmed') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleStatusChange(b.id, 'completed')}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-200 disabled:opacity-50"
          >
            Complete
          </button>
        )}
        {(b.status === 'pending' || b.status === 'confirmed') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleStatusChange(b.id, 'cancelled')}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 transition hover:bg-rose-100 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200/80 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <CalendarCheck className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">SlotFlow</span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <item.icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.business_name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          <Link
            to={sharePath}
            className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Booking Page
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold capitalize text-slate-900">{tab}</h1>
          </div>

          <button type="button" onClick={copyShareLink} className="btn-secondary py-2 text-xs">
            <Copy className="h-3.5 w-3.5" />
            Copy Booking Link
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
              Loading workspace...
            </div>
          ) : loadError ? (
            <div className="card p-6 text-center">
              <p className="text-sm font-medium text-rose-700">{loadError}</p>
              <button type="button" onClick={loadCoreData} className="btn-primary mt-4">
                Try Again
              </button>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  {/* Shareable booking link bar */}
                  <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        Your Shareable Booking Link
                      </p>
                      <p className="mt-1 truncate font-mono text-sm font-medium text-slate-800">
                        {shareUrl}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" onClick={copyShareLink} className="btn-secondary py-2 text-xs">
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                      <Link to={sharePath} className="btn-primary py-2 text-xs">
                        Open
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* 4 KPI cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        label: "Today's Bookings",
                        value: stats.today_bookings,
                        icon: CalendarCheck,
                        accent: 'bg-indigo-50 text-indigo-600',
                      },
                      {
                        label: 'Upcoming Bookings',
                        value: stats.upcoming_bookings,
                        icon: CalendarClock,
                        accent: 'bg-amber-50 text-amber-600',
                      },
                      {
                        label: 'Completed Revenue',
                        value: formatKes(stats.completed_revenue_kes),
                        icon: TrendingUp,
                        accent: 'bg-emerald-50 text-emerald-600',
                      },
                      {
                        label: 'Active Services',
                        value: stats.active_services,
                        icon: Briefcase,
                        accent: 'bg-slate-100 text-slate-700',
                      },
                    ].map((kpi) => (
                      <div key={kpi.label} className="card p-5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.accent}`}>
                            <kpi.icon className="h-4 w-4" />
                          </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                          {kpi.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Upcoming bookings table */}
                  <div className="card overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                      <h2 className="text-base font-semibold text-slate-900">Upcoming Bookings</h2>
                      <button
                        type="button"
                        onClick={() => setTab('bookings')}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        View all &rarr;
                      </button>
                    </div>

                    {upcomingBookings.length === 0 ? (
                      <div className="px-6 py-12 text-center text-sm text-slate-500">
                        No upcoming appointments yet. Share your booking link to get started.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-5 py-3">Ref</th>
                              <th className="px-5 py-3">Customer</th>
                              <th className="px-5 py-3">Service</th>
                              <th className="px-5 py-3">Date &amp; Time</th>
                              <th className="px-5 py-3">Status</th>
                              <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {upcomingBookings.map((b) => (
                              <tr key={b.id} className="hover:bg-slate-50/60">
                                <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                                  {b.booking_ref}
                                </td>
                                <td className="px-5 py-3.5">
                                  <p className="font-medium text-slate-900">{b.customer_name}</p>
                                  <p className="text-xs text-slate-500">{b.customer_phone}</p>
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                                  {b.service?.name || 'Service'}
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                                  <p className="font-medium text-slate-800">{formatReadableDate(b.booking_date)}</p>
                                  <p className="text-xs text-slate-500">
                                    {b.start_time} – {b.end_time}
                                  </p>
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5">
                                  <StatusPill status={b.status} />
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                  {renderBookingActions(b)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* BOOKINGS TAB */}
              {tab === 'bookings' && (
                <div className="space-y-4">
                  <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setStatusFilter(s)}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                            statusFilter === s
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                      {dateFilter && (
                        <button
                          type="button"
                          onClick={() => setDateFilter('')}
                          className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="card overflow-hidden">
                    {loadingBookings ? (
                      <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                        Filtering bookings...
                      </div>
                    ) : filteredBookings.length === 0 ? (
                      <div className="px-6 py-12 text-center text-sm text-slate-500">
                        No bookings match the selected filters.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-5 py-3">Ref</th>
                              <th className="px-5 py-3">Customer</th>
                              <th className="px-5 py-3">Service</th>
                              <th className="px-5 py-3">Date &amp; Time</th>
                              <th className="px-5 py-3">Price</th>
                              <th className="px-5 py-3">Status</th>
                              <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredBookings.map((b) => (
                              <tr key={b.id} className="hover:bg-slate-50/60">
                                <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                                  {b.booking_ref}
                                </td>
                                <td className="px-5 py-3.5">
                                  <p className="font-medium text-slate-900">{b.customer_name}</p>
                                  <p className="text-xs text-slate-500">{b.customer_email}</p>
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                                  {b.service?.name || 'Service'}
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5">
                                  <p className="font-medium text-slate-800">{formatReadableDate(b.booking_date)}</p>
                                  <p className="text-xs text-slate-500">
                                    {b.start_time} – {b.end_time}
                                  </p>
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">
                                  {formatKes(b.service?.price_kes ?? 0)}
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5">
                                  <StatusPill status={b.status} />
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                  {renderBookingActions(b)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SERVICES TAB */}
              {tab === 'services' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-600">
                      Manage the services and KES pricing shown on your public booking page.
                    </p>
                    <button type="button" onClick={openCreateService} className="btn-primary py-2 text-xs">
                      <Plus className="h-4 w-4" />
                      Add Service
                    </button>
                  </div>

                  {services.length === 0 ? (
                    <div className="card p-12 text-center">
                      <p className="text-sm text-slate-500">No services yet. Add your first one to start taking bookings.</p>
                      <button type="button" onClick={openCreateService} className="btn-primary mt-4">
                        <Plus className="h-4 w-4" />
                        Create Service
                      </button>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {services.map((svc) => (
                        <div key={svc.id} className="card flex flex-col justify-between p-5">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-base font-semibold text-slate-900">{svc.name}</h3>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                  svc.is_active
                                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                    : 'bg-slate-100 text-slate-600 ring-slate-200'
                                }`}
                              >
                                {svc.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                            {svc.description && (
                              <p className="mt-1.5 text-sm text-slate-500">{svc.description}</p>
                            )}
                            <div className="mt-4 flex items-center gap-4 text-sm">
                              <span className="font-bold text-indigo-600">{formatKes(svc.price_kes)}</span>
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Clock className="h-3.5 w-3.5" />
                                {formatDuration(svc.duration_minutes)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                            <button
                              type="button"
                              onClick={() => openEditService(svc)}
                              className="btn-secondary py-1.5 text-xs"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteService(svc)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AVAILABILITY TAB */}
              {tab === 'availability' && (
                <div className="card p-5 sm:p-6">
                  <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">Weekly Schedule</h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        Configure which days you’re open and your working hours.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={savingRules}
                      onClick={handleSaveAvailability}
                      className="btn-primary py-2 text-xs"
                    >
                      {savingRules && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Save Changes
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {rules.map((r) => (
                      <div
                        key={r.day_of_week}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3 sm:w-48">
                          <input
                            type="checkbox"
                            checked={r.is_open}
                            onChange={(e) => updateRuleField(r.day_of_week, { is_open: e.target.checked })}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            id={`day-${r.day_of_week}`}
                          />
                          <label
                            htmlFor={`day-${r.day_of_week}`}
                            className={`text-sm font-medium ${r.is_open ? 'text-slate-900' : 'text-slate-400'}`}
                          >
                            {DAY_NAMES[r.day_of_week]}
                          </label>
                        </div>

                        {r.is_open ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={r.start_time}
                              onChange={(e) => updateRuleField(r.day_of_week, { start_time: e.target.value })}
                              className="input-field w-32 py-1.5 text-xs"
                            />
                            <span className="text-xs text-slate-400">to</span>
                            <input
                              type="time"
                              value={r.end_time}
                              onChange={(e) => updateRuleField(r.day_of_week, { end_time: e.target.value })}
                              className="input-field w-32 py-1.5 text-xs"
                            />
                          </div>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                            Closed
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Create / Edit Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {serviceForm.id ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Service name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Skin Fade & Lineup"
                  className="input-field mt-1.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Duration (min)</label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={480}
                    step={5}
                    value={serviceForm.duration_minutes}
                    onChange={(e) => setServiceForm((f) => ({ ...f, duration_minutes: e.target.value }))}
                    className="input-field mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Price (KES)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={serviceForm.price_kes}
                    onChange={(e) => setServiceForm((f) => ({ ...f, price_kes: e.target.value }))}
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Short description shown to customers..."
                  className="input-field mt-1.5"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={serviceForm.is_active}
                  onChange={(e) => setServiceForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Active (visible on public booking page)
              </label>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingService} className="btn-primary">
                  {savingService && <Loader2 className="h-4 w-4 animate-spin" />}
                  {serviceForm.id ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
