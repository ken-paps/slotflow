import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  LayoutDashboard,
  CheckCircle2,
} from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">SlotFlow</span>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              to="/book/fade-studio"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              Demo Booking
            </Link>
            <Link to="/login" className="btn-secondary py-2">
              Log in
            </Link>
            <Link to="/register" className="btn-primary py-2">
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Scheduling built for modern service businesses
              </div>
              <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                Fill your calendar without the back-and-forth.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Share one clean booking link. Clients pick a service, see real-time open slots in
                seconds, and confirm instantly—with transaction-safe double-booking protection.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/book/fade-studio" className="btn-primary px-5 py-3 text-sm">
                  Try Demo Booking Page
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn-secondary px-5 py-3 text-sm">
                  <LayoutDashboard className="h-4 w-4 text-slate-500" />
                  Provider Dashboard
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  KES pricing built in
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Zero double bookings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Instant booking refs (SF-XXXX)
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="card overflow-hidden p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Live Demo Studio
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">Fade Studio Nairobi</h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Accepting bookings
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    { name: 'Skin Fade & Lineup', meta: '45 min', price: 'KES 1,200' },
                    { name: 'Classic Cut & Wash', meta: '30 min', price: 'KES 800' },
                    { name: 'Executive Beard Grooming', meta: '30 min', price: 'KES 700' },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500">{item.meta}</p>
                      </div>
                      <span className="text-sm font-semibold text-indigo-600">{item.price}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-5">
                  <p className="text-xs font-medium text-slate-500">Next available slots</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {['10:30', '11:15', '14:00'].map((slot, idx) => (
                      <div
                        key={slot}
                        className={`rounded-xl border py-2 text-center text-xs font-semibold ${
                          idx === 1
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {slot}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200/80 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Clock,
                  title: 'Dynamic slot slicing',
                  desc: 'Set your Mon–Sun working hours once. SlotFlow automatically generates slots matching each service duration and hides past times.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Atomic overlap prevention',
                  desc: 'Every booking validates inside a MySQL row-locking transaction so two customers can never claim the same time slot.',
                },
                {
                  icon: LayoutDashboard,
                  title: 'Clean provider workspace',
                  desc: 'Track today’s appointments, completed KES revenue, service pricing, and weekly availability from one calm dashboard.',
                },
              ].map((feat) => (
                <div key={feat.title} className="card p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <feat.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-[#F8FAFC] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>SlotFlow — Full-stack booking &amp; scheduling platform</p>
          <p>Go + Gin + GORM + MySQL &bull; React + TypeScript + Tailwind</p>
        </div>
      </footer>
    </div>
  );
}
