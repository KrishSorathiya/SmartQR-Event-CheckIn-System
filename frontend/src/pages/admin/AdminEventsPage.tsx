import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, MapPin, QrCode, Search, Trash2 } from 'lucide-react';
import { adminService } from '@/services/adminService';
import { extractErrorMessage } from '@/lib/apiClient';
import { buildFrontendEnrollUrl, formatDateTime, isUpcomingEvent } from '@/lib/format';
import type { EventItem } from '@/types/api';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { QRCodeCard } from '@/components/ui/QRCodeCard';
import { useToast } from '@/components/ui/Toast';

const PAGE_SIZE = 10;

export function AdminEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const organizerIdParam = searchParams.get('organizerId');
  const selectedOrganizerId = organizerIdParam ? Number(organizerIdParam) : null;

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [page, setPage] = useState(1);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [qrModalEvent, setQrModalEvent] = useState<EventItem | null>(null);

  const organizersQuery = useQuery({
    queryKey: ['admin', 'organizers'],
    queryFn: () => adminService.getAllOrganizers(),
  });

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events', selectedOrganizerId ?? 'all'],
    queryFn: () =>
      selectedOrganizerId && Number.isFinite(selectedOrganizerId)
        ? adminService.getEventsByOrganizer(selectedOrganizerId)
        : adminService.getAllEvents(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteEvent(id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      setDeletingEvent(null);
      showToast({ tone: 'success', title: res.message || 'Event deleted' });
    },
    onError: (error) => {
      showToast({
        tone: 'error',
        title: 'Delete failed',
        description: extractErrorMessage(error),
      });
    },
  });

  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((event) => {
      if (statusFilter === 'upcoming' && !isUpcomingEvent(event.eventDate)) return false;
      if (statusFilter === 'past' && isUpcomingEvent(event.eventDate)) return false;
      if (!q) return true;
      return (
        event.title.toLowerCase().includes(q) ||
        event.venue.toLowerCase().includes(q) ||
        (event.organizer?.username ?? '').toLowerCase().includes(q)
      );
    });
  }, [events, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedEvents = filteredEvents.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleOrganizerChange = (value: string) => {
    setPage(1);
    if (!value) {
      setSearchParams({});
    } else {
      setSearchParams({ organizerId: value });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Events</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse every event across organizers, inspect attendance, or remove events.
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Events Directory ({filteredEvents.length})</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by organizer"
                value={selectedOrganizerId ?? ''}
                onChange={(e) => handleOrganizerChange(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="">All Organizers</option>
                {(organizersQuery.data ?? []).map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.username} ({org.email})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by event status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | 'upcoming' | 'past');
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="all">All Statuses</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>

              <div className="relative flex-1 sm:w-60 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search event or venue..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>
          </CardHeader>

          {eventsQuery.isLoading ? (
            <TableSkeleton rows={5} cols={5} />
          ) : eventsQuery.isError ? (
            <div className="p-6">
              <Alert tone="error">
                {extractErrorMessage(eventsQuery.error, 'Failed to load events.')}
              </Alert>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No events found"
                description="No events match your selected organizer or search filters."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Organizer</th>
                      <th className="px-4 py-3">Venue</th>
                      <th className="px-4 py-3">Date &amp; Time</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedEvents.map((event) => {
                      const upcoming = isUpcomingEvent(event.eventDate);
                      return (
                        <tr key={event.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3.5">
                            <Link
                              to={`/admin/events/${event.id}`}
                              className="font-semibold text-slate-900 hover:text-brand-600"
                            >
                              {event.title}
                            </Link>
                            <p className="text-xs text-slate-500">ID #{event.id}</p>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            {event.organizer?.username ?? '—'}
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>{event.venue}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                            {formatDateTime(event.eventDate)}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge tone={upcoming ? 'success' : 'neutral'}>
                              {upcoming ? 'Upcoming' : 'Past'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setQrModalEvent(event)}
                                leftIcon={<QrCode className="h-3.5 w-3.5" />}
                              >
                                QR
                              </Button>
                              <Link to={`/admin/events/${event.id}`}>
                                <Button variant="outline" size="sm">
                                  Attendees
                                </Button>
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeletingEvent(event)}
                                aria-label={`Delete ${event.title}`}
                                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={currentPage}
                pageSize={PAGE_SIZE}
                totalItems={filteredEvents.length}
                onPageChange={setPage}
              />
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={() => {
          if (deletingEvent) deleteMutation.mutate(deletingEvent.id);
        }}
        isLoading={deleteMutation.isPending}
        title="Delete Event"
        description={
          deletingEvent
            ? `Delete "${deletingEvent.title}" and all associated attendee records?`
            : ''
        }
        confirmLabel="Delete Event"
      />

      <Modal
        open={Boolean(qrModalEvent)}
        onClose={() => setQrModalEvent(null)}
        title={qrModalEvent ? `Enrollment QR: ${qrModalEvent.title}` : 'Enrollment QR'}
      >
        {qrModalEvent ? (
          <QRCodeCard
            value={buildFrontendEnrollUrl(qrModalEvent.id)}
            title={qrModalEvent.title}
            subtitle={`${qrModalEvent.venue} • ${formatDateTime(qrModalEvent.eventDate)}`}
            fileName={`event-${qrModalEvent.id}-qr`}
            openHref={buildFrontendEnrollUrl(qrModalEvent.id)}
          />
        ) : null}
      </Modal>
    </AppShell>
  );
}
