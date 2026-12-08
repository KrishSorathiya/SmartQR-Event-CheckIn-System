import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react';
import { organizerService } from '@/services/organizerService';
import { extractErrorMessage } from '@/lib/apiClient';
import { buildFrontendEnrollUrl, formatDateTime, isUpcomingEvent } from '@/lib/format';
import type { EventItem, EventPayload } from '@/types/api';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { QRCodeCard } from '@/components/ui/QRCodeCard';
import { useToast } from '@/components/ui/Toast';
import { EventFormModal } from '@/components/events/EventFormModal';

type EventFilter = 'all' | 'upcoming' | 'past';
type EventSort = 'eventDate:asc' | 'eventDate:desc' | 'title:asc';

const PAGE_SIZE = 8;

export function OrganizerDashboardPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<EventFilter>('all');
  const [sort, setSort] = useState<EventSort>('eventDate:asc');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [qrModalEvent, setQrModalEvent] = useState<EventItem | null>(null);

  const eventsQuery = useQuery({
    queryKey: ['organizer', 'events'],
    queryFn: () => organizerService.getMyEvents(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: EventPayload) => organizerService.createEvent(payload),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'events'] });
      setFormOpen(false);
      setFormError(null);
      setQrModalEvent(created);
      showToast({
        tone: 'success',
        title: 'Event created',
        description: `"${created.title}" is live with its registration QR code.`,
      });
    },
    onError: (error) => {
      setFormError(extractErrorMessage(error, 'Failed to create event.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: EventPayload }) =>
      organizerService.updateEvent(id, payload),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'events'] });
      setFormOpen(false);
      setEditingEvent(null);
      setFormError(null);
      showToast({
        tone: 'success',
        title: 'Event updated',
        description: `Saved changes to "${updated.title}".`,
      });
    },
    onError: (error) => {
      setFormError(extractErrorMessage(error, 'Failed to update event.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => organizerService.deleteEvent(id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'events'] });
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
  const upcomingCount = useMemo(
    () => events.filter((e) => isUpcomingEvent(e.eventDate)).length,
    [events],
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = events.filter((item) => {
      if (filter === 'upcoming' && !isUpcomingEvent(item.eventDate)) return false;
      if (filter === 'past' && isUpcomingEvent(item.eventDate)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sort === 'title:asc') {
        return a.title.localeCompare(b.title);
      }
      const ta = new Date(a.eventDate).getTime();
      const tb = new Date(b.eventDate).getTime();
      return sort === 'eventDate:asc' ? ta - tb : tb - ta;
    });
  }, [events, filter, searchQuery, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedEvents = filteredEvents.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload: EventPayload) => {
    setFormError(null);
    if (editingEvent) {
      await updateMutation.mutateAsync({ id: editingEvent.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Organizer Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create events, share registration QR links, and track real-time check-ins.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() => navigate('/organizer/scanner')}
              leftIcon={<ScanLine className="h-4 w-4" />}
            >
              Open Door Scanner
            </Button>
            <Button onClick={openCreateModal} leftIcon={<Plus className="h-4 w-4" />}>
              Create Event
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Total Events
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{events.length}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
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
                <QrCode className="h-5 w-5" />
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

        {/* Events Table */}
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Your Events</CardTitle>
              <p className="mt-0.5 text-sm text-slate-500">
                Click any event to view live attendance counts and checked-in guests.
              </p>
            </div>
          </CardHeader>

          <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 md:flex-row md:items-center md:justify-between">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'upcoming', label: 'Upcoming' },
                  { id: 'past', label: 'Past' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setPage(1);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search title or venue..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <select
                aria-label="Sort events by"
                value={sort}
                onChange={(e) => setSort(e.target.value as EventSort)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="eventDate:asc">Date (Soonest first)</option>
                <option value="eventDate:desc">Date (Latest first)</option>
                <option value="title:asc">Title (A–Z)</option>
              </select>
            </div>
          </div>

          {eventsQuery.isLoading ? (
            <TableSkeleton rows={4} cols={4} />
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
                title="No events yet"
                description={
                  searchQuery || filter !== 'all'
                    ? 'No events match your search or filter.'
                    : 'Create your first event to generate a registration link and QR pass.'
                }
                action={
                  !searchQuery && filter === 'all' ? (
                    <Button onClick={openCreateModal} leftIcon={<Plus className="h-4 w-4" />}>
                      Create Event
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Venue</th>
                      <th className="px-4 py-3">Date &amp; Time</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedEvents.map((eventItem) => {
                      const upcoming = isUpcomingEvent(eventItem.eventDate);
                      return (
                        <tr key={eventItem.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3.5">
                            <Link
                              to={`/organizer/events/${eventItem.id}`}
                              className="font-semibold text-slate-900 hover:text-brand-600"
                            >
                              {eventItem.title}
                            </Link>
                            <p className="mt-0.5 text-xs text-slate-500">
                              ID #{eventItem.id}
                              {eventItem.description ? ` • ${eventItem.description}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>{eventItem.venue}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                            {formatDateTime(eventItem.eventDate)}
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
                                onClick={() => setQrModalEvent(eventItem)}
                                leftIcon={<QrCode className="h-3.5 w-3.5" />}
                              >
                                QR Link
                              </Button>
                              <Link to={`/organizer/events/${eventItem.id}`}>
                                <Button variant="outline" size="sm">
                                  Manage
                                </Button>
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditModal(eventItem)}
                                aria-label={`Edit ${eventItem.title}`}
                                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingEvent(eventItem)}
                                aria-label={`Delete ${eventItem.title}`}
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

      {/* Create / Edit Modal */}
      <EventFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
          setFormError(null);
        }}
        onSubmit={handleFormSubmit}
        initialEvent={editingEvent}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        serverError={formError}
      />

      {/* Delete Confirmation */}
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
            ? `Are you sure you want to delete "${deletingEvent.title}"? All enrolled attendees and check-in records for this event will be permanently removed.`
            : ''
        }
        confirmLabel="Delete Event"
      />

      {/* Share Enrollment QR Modal */}
      <Modal
        open={Boolean(qrModalEvent)}
        onClose={() => setQrModalEvent(null)}
        title={qrModalEvent ? `Share Enrollment: ${qrModalEvent.title}` : 'Share Enrollment'}
        description="Attendees scan this QR code or open the link to register and receive their ticket."
      >
        {qrModalEvent ? (
          <div className="space-y-4">
            <QRCodeCard
              value={buildFrontendEnrollUrl(qrModalEvent.id)}
              title={qrModalEvent.title}
              subtitle={`${qrModalEvent.venue} • ${formatDateTime(qrModalEvent.eventDate)}`}
              fileName={`event-${qrModalEvent.id}-enrollment-qr`}
              openHref={buildFrontendEnrollUrl(qrModalEvent.id)}
            />
            {qrModalEvent.registrationUrl ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-medium text-slate-700">Backend Enrollment API Endpoint:</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-[11px] text-slate-500 break-all">
                  <span>{qrModalEvent.registrationUrl}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
