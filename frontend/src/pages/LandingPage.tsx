import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  MailCheck,
  QrCode,
  ScanLine,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

export function LandingPage() {
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const [quickEventId, setQuickEventId] = useState('');

  const portalPath = role === 'ROLE_ADMIN' ? '/admin' : '/organizer';

  const handleQuickEnroll = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = quickEventId.trim();
    if (!cleaned) {
      navigate('/enroll');
      return;
    }
    navigate(`/enroll/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-surface-subtle text-ink">
      {/* Top Bar */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <QrCode className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              SmartQR Check-in
            </span>
          </Link>

          <nav className="flex items-center gap-2.5">
            <Link
              to="/enroll"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
            >
              Attendee Enrollment
            </Link>
            {isAuthenticated ? (
              <Button onClick={() => navigate(portalPath)} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Open Dashboard
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Sign in
                </Link>
                <Button onClick={() => navigate('/register')} size="sm">
                  Create Organizer Account
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <QrCode className="h-3.5 w-3.5" />
              <span>Event Attendance &amp; QR Ticketing Platform</span>
            </div>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Seamless event registration and instant QR door check-in.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Create events, share scannable enrollment links, issue unique QR passes by email,
              and verify guests at the entrance using your webcam or USB scanner with live
              attendance tracking.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Button
                  size="lg"
                  onClick={() => navigate(portalPath)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Go to {role === 'ROLE_ADMIN' ? 'Admin Console' : 'Organizer Workspace'}
                </Button>
              ) : (
                <>
                  <Button
                    size="lg"
                    onClick={() => navigate('/register')}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Get Started as Organizer
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => navigate('/login')}>
                    Sign in to Portal
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Quick Attendee Ticket Card */}
          <div className="lg:col-span-5">
            <Card className="border-slate-200 shadow-elevated">
              <CardContent className="p-6 sm:p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Ticket className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Attending an event?
                    </h2>
                    <p className="text-xs text-slate-500">
                      Enter your Event ID to register and receive your QR ticket.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleQuickEnroll} className="mt-5 space-y-3">
                  <div>
                    <label
                      htmlFor="quick-event-id"
                      className="block text-xs font-medium uppercase tracking-wider text-slate-500"
                    >
                      Event ID
                    </label>
                    <input
                      id="quick-event-id"
                      type="number"
                      min={1}
                      value={quickEventId}
                      onChange={(e) => setQuickEventId(e.target.value)}
                      placeholder="e.g. 1"
                      className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                  <Button type="submit" variant="secondary" className="w-full">
                    Open Enrollment Form
                  </Button>
                </form>

                <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  Have a direct invitation link? Open <code className="font-mono text-slate-700">/enroll/&lt;eventId&gt;</code> directly.
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="border-t border-slate-200/80 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: CalendarCheck,
                title: 'Organizer Event Control',
                body: 'Create, edit, and manage events with shareable registration links and QR codes.',
              },
              {
                icon: MailCheck,
                title: 'Automated QR Tickets',
                body: 'Attendees enroll without an account and receive a unique TICKET-UUID pass via email.',
              },
              {
                icon: ScanLine,
                title: 'Camera & USB Scanner',
                body: 'Verify tickets at the door in real time with duplicate-scan cooldown protection.',
              },
              {
                icon: ShieldCheck,
                title: 'Admin Oversight',
                body: 'Role-protected administration to monitor all events, attendance counts, and organizers.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200/80 bg-surface-subtle p-5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-brand-600 shadow-card ring-1 ring-slate-200/70">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
