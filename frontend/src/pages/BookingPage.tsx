import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';
import { formatDuration, formatKes, formatReadableDate, todayISO } from '../lib/format';
import { useToast } from '../components/Toast';
import type { Booking, PublicProvider, Service, TimeSlot } from '../types';

export function BookingPage() {
  const { slug = 'fade-studio' } = useParams<{ slug: string }>();
  const { showToast } = useToast();

  const [provider, setProvider] = useState<PublicProvider | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [pageError, setPageError] = useState('');

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [date, setDate] = useState(todayISO());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [closedDay, setClosedDay] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingPage(true);
    setPageError('');

    apiRequest<{ provider: PublicProvider; services: Service[] }>(`/public/${slug}`)
      .then((res) => {
        if (!active) return;
        setProvider(res.provider);
        setServices(res.services || []);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(err instanceof Error ? err.message : 'Unable to load booking page');
      })
      .finally(() => {
        if (active) setLoadingPage(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!selectedService || !date || step !== 2) return;
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot(null);

    apiRequest<{ date: string; closed: boolean; slots: TimeSlot[] }>(
      `/public/${slug}/slots?service_id=${selectedService.id}&date=${date}`,
    )
      .then((res) => {
        if (!active) return;
        setClosedDay(Boolean(res.closed));
        setSlots(res.slots || []);
      })
      .catch(() => {
        if (!active) return;
        setClosedDay(false);
        setSlots([]);
        showToast('Could not load available slots for that date.', 'error');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [slug, selectedService, date, step, showToast]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedSlot) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await apiRequest<{ booking: Booking }>(`/public/${slug}/bookings`, {
        method: 'POST',
        body: JSON.stringify({
          service_id: selectedService.id,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_email: customerEmail,
          booking_date: date,
          start_time: selectedSlot.start_time,
          notes,
        }),
      });
      setConfirmedBooking(res.booking);
      setStep(4);
      showToast('Booking confirmed!', 'success');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setSubmitError(err.message);
        showToast('That slot was just taken. Pick another time.', 'error');
        setStep(2);
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Failed to create booking.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setConfirmedBooking(null);
    setSelectedService(null);
    setSelectedSlot(null);
    setDate(todayISO());
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setNotes('');
    setSubmitError('');
    setStep(1);
  };

  if (loadingPage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Loading booking page...
        </div>
      </div>
    );
  }

  if (pageError || !provider) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-lg font-bold text-slate-900">Booking page unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{pageError || 'Provider not found.'}</p>
          <Link to="/" className="btn-primary mt-6">
            Back to SlotFlow
          </Link>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1, label: 'Service' },
    { num: 2, label: 'Date & Time' },
    { num: 3, label: 'Your Details' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <CalendarCheck className="h-4 w-4" />
            </div>
            SlotFlow
          </Link>
          <Link to="/login" className="text-xs font-medium text-slate-500 hover:text-indigo-600">
            Provider Login
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        <div className="card p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3 w-3" />
                Online Booking
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                {provider.business_name}
              </h1>
              {provider.bio && <p className="mt-1 text-sm text-slate-600">{provider.bio}</p>}
            </div>
            {provider.phone && (
              <a
                href={`tel:${provider.phone}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Phone className="h-3.5 w-3.5 text-slate-500" />
                {provider.phone}
              </a>
            )}
          </div>

          {step < 4 && (
            <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5">
              {steps.map((s, idx) => {
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <React.Fragment key={s.num}>
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : active
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {done ? '✓' : s.num}
                      </span>
                      <span
                        className={`text-xs font-medium sm:text-sm ${
                          active ? 'text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < steps.length - 1 && <div className="h-px flex-1 bg-slate-200" />}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 1: Select Service */}
        {step === 1 && (
          <section className="mt-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">Choose a service</h2>
            {services.length === 0 ? (
              <div className="card p-8 text-center text-sm text-slate-500">
                No active services are listed yet. Please check back later.
              </div>
            ) : (
              <div className="grid gap-3">
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      setSelectedService(svc);
                      setStep(2);
                    }}
                    className="card flex w-full items-center justify-between gap-4 p-4 text-left transition hover:border-indigo-300 hover:shadow-md sm:p-5"
                  >
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900">{svc.name}</h3>
                      {svc.description && (
                        <p className="mt-1 text-sm text-slate-500">{svc.description}</p>
                      )}
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDuration(svc.duration_minutes)}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-base font-bold text-indigo-600">{formatKes(svc.price_kes)}</p>
                      <span className="mt-1 inline-block text-xs font-medium text-slate-500">
                        Select &rarr;
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Step 2: Select Date & Time */}
        {step === 2 && selectedService && (
          <section className="card mt-6 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Selected service</p>
                <h2 className="text-base font-semibold text-slate-900">
                  {selectedService.name} &middot; {formatDuration(selectedService.duration_minutes)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change service
              </button>
            </div>

            {submitError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {submitError}
              </div>
            )}

            <div className="mt-5">
              <label htmlFor="booking-date" className="block text-sm font-semibold text-slate-700">
                Pick a date
              </label>
              <div className="relative mt-2 max-w-xs">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="booking-date"
                  type="date"
                  min={todayISO()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-700">
                Available times for {formatReadableDate(date)}
              </h3>

              {loadingSlots ? (
                <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                  Checking open slots...
                </div>
              ) : closedDay ? (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
                  Closed on this day. Please select another date.
                </div>
              ) : slots.length === 0 ? (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
                  No remaining slots available for this date. Try another day.
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot?.start_time === slot.start_time;
                    return (
                      <button
                        key={slot.start_time}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60'
                        }`}
                      >
                        {slot.start_time}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                Back
              </button>
              <button
                type="button"
                disabled={!selectedSlot}
                onClick={() => {
                  setSubmitError('');
                  setStep(3);
                }}
                className="btn-primary"
              >
                Continue
              </button>
            </div>
          </section>
        )}

        {/* Step 3: Customer Details */}
        {step === 3 && selectedService && selectedSlot && (
          <form onSubmit={handleConfirm} className="card mt-6 p-5 sm:p-6">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{selectedService.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {formatReadableDate(date)} &middot; {selectedSlot.start_time} – {selectedSlot.end_time}
                  </p>
                </div>
                <span className="text-sm font-bold text-indigo-700">
                  {formatKes(selectedService.price_kes)}
                </span>
              </div>
            </div>

            {submitError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {submitError}
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="cust-name" className="block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="cust-name"
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g. Brian Mwangi"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cust-phone" className="block text-sm font-medium text-slate-700">
                  Phone number
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  required
                  minLength={7}
                  placeholder="0712 345 678"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="cust-email" className="block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <input
                  id="cust-email"
                  type="email"
                  required
                  placeholder="brian@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cust-notes" className="block text-sm font-medium text-slate-700">
                  Notes (optional)
                </label>
                <textarea
                  id="cust-notes"
                  rows={2}
                  placeholder="Any preference or special request..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
              <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                Back
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Booking
              </button>
            </div>
          </form>
        )}

        {/* Step 4: Confirmation Card */}
        {step === 4 && confirmedBooking && (
          <section className="card mt-6 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Booking Received
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              You’re booked, {confirmedBooking.customer_name}!
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Save your booking reference below for check-in at {provider.business_name}.
            </p>

            <div className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-left text-sm">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono text-base font-bold text-indigo-700">
                  {confirmedBooking.booking_ref}
                </span>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Service</span>
                  <span className="font-semibold text-slate-900">
                    {confirmedBooking.service?.name || selectedService?.name}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Date</span>
                  <span className="font-medium text-slate-900">
                    {formatReadableDate(confirmedBooking.booking_date)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Time</span>
                  <span className="font-medium text-slate-900">
                    {confirmedBooking.start_time} – {confirmedBooking.end_time}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200/80 pt-2">
                  <span className="text-slate-500">Price</span>
                  <span className="font-bold text-slate-900">
                    {formatKes(confirmedBooking.service?.price_kes ?? selectedService?.price_kes ?? 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" onClick={resetFlow} className="btn-primary">
                Book Another Appointment
              </button>
              <Link to="/" className="btn-secondary">
                Back to Home
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
