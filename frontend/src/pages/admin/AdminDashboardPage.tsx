import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, ShieldCheck, Users } from 'lucide-react';
import { adminService } from '@/services/adminService';
import { extractErrorMessage } from '@/lib/apiClient';
import { formatDateTime, isUpcomingEvent } from '@/lib/format';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function AdminDashboardPage() {
  const organizersQuery = useQuery({
    queryKey: ['admin', 'organizers'],
    queryFn: () => adminService.getAllOrganizers(),
  });

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminService.getAllEvents(),
  });

  const organizers = useMemo(() => organizersQuery.data ?? [], [organizersQuery.data]);
  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);

  const upcomingCount = useMemo(
    () => events.filter((e) => isUpcomingEvent(e.eventDate)).length,
    [events],
  );

  const recentEvents = useMemo(
    () =>
      [...events]
        .sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime())
        .slice(0, 5),
    [events],
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Overview</h1>
            <p className="mt-1 text-sm text-slate-500">
              Platform-wide visibility across organizers, events, and live attendance.
            </p>
          </div>
          <Badge tone="brand">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Administrator Access</span>
          </Badge>
        </div>

        {organizersQuery.isError || eventsQuery.isError ? (
          <Alert tone="error">
            {extractErrorMessage(organizersQuery.error ?? eventsQuery.error)}
          </Alert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Organizers
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{organizers.length}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Users className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Total Events
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{events.length}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <CalendarDays className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Upcoming Events
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">{upcomingCount}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CalendarDays className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Past Events
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-700">
                  {Math.max(0, events.length - upcomingCount)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <CalendarDays className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Recent &amp; Upcoming Events</CardTitle>
              <Link
                to="/admin/events"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            {eventsQuery.isLoading ? (
              <TableSkeleton rows={4} cols={3} />
            ) : recentEvents.length === 0 ? (
              <CardContent>
                <p className="text-sm text-slate-500">No events have been created yet.</p>
              </CardContent>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentEvents.map((event) => (
                  <Link
                    key={event.id}
                    to={`/admin/events/${event.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {event.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {event.venue}
                        {event.organizer?.username ? ` • by ${event.organizer.username}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Badge tone={isUpcomingEvent(event.eventDate) ? 'success' : 'neutral'}>
                        {isUpcomingEvent(event.eventDate) ? 'Upcoming' : 'Past'}
                      </Badge>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatDateTime(event.eventDate)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Organizers Directory</CardTitle>
              <Link
                to="/admin/organizers"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                <span>Manage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            {organizersQuery.isLoading ? (
              <TableSkeleton rows={4} cols={2} />
            ) : organizers.length === 0 ? (
              <CardContent>
                <p className="text-sm text-slate-500">No organizer accounts registered yet.</p>
              </CardContent>
            ) : (
              <div className="divide-y divide-slate-100">
                {organizers.slice(0, 6).map((org) => (
                  <div
                    key={org.id}
                    className="flex items-center justify-between gap-3 px-6 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{org.username}</p>
                      <p className="truncate text-xs text-slate-500">{org.email}</p>
                    </div>
                    <Link
                      to={`/admin/events?organizerId=${org.id}`}
                      className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Events
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
