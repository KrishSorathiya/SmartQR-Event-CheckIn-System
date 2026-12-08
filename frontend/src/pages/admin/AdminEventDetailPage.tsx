import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, MapPin, Trash2, User } from 'lucide-react';
import { adminService } from '@/services/adminService';
import { extractErrorMessage } from '@/lib/apiClient';
import { buildFrontendEnrollUrl, formatDateTime, isUpcomingEvent } from '@/lib/format';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { QRCodeCard } from '@/components/ui/QRCodeCard';
import { useToast } from '@/components/ui/Toast';
import { EventAttendeesPanel } from '@/components/events/EventAttendeesPanel';

export function AdminEventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const numericEventId = Number(eventId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminService.getAllEvents(),
    enabled: Number.isFinite(numericEventId) && numericEventId > 0,
  });

  const event = eventsQuery.data?.find((item) => item.id === numericEventId);

  const deleteMutation = useMutation({
    mutationFn: () => adminService.deleteEvent(numericEventId),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      showToast({ tone: 'success', title: res.message || 'Event deleted' });
      navigate('/admin/events', { replace: true });
    },
    onError: (error) => {
      showToast({ tone: 'error', title: 'Delete failed', description: extractErrorMessage(error) });
    },
  });

  if (!Number.isFinite(numericEventId) || numericEventId <= 0) {
    return (
      <AppShell>
        <Alert tone="error">Invalid event ID.</Alert>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all events</span>
          </Link>

          {event ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              Delete Event
            </Button>
          ) : null}
        </div>

        {eventsQuery.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : eventsQuery.isError ? (
          <Alert tone="error">{extractErrorMessage(eventsQuery.error)}</Alert>
        ) : !event ? (
          <Alert tone="warning">Event #{numericEventId} was not found.</Alert>
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardContent className="p-6">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge tone={isUpcomingEvent(event.eventDate) ? 'success' : 'neutral'}>
                      {isUpcomingEvent(event.eventDate) ? 'Upcoming' : 'Past'}
                    </Badge>
                    <span className="text-xs font-mono text-slate-400">Event #{event.id}</span>
                  </div>

                  <h1 className="mt-3 text-2xl font-bold text-slate-900">{event.title}</h1>
                  {event.description ? (
                    <p className="mt-2 text-sm text-slate-600">{event.description}</p>
                  ) : null}

                  <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Venue
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        <span>{event.venue}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Date &amp; Time
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        <span>{formatDateTime(event.eventDate)}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Organizer
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                        <User className="h-4 w-4 text-slate-400" />
                        <span>{event.organizer?.username ?? '—'}</span>
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              <div className="lg:col-span-4">
                <QRCodeCard
                  value={buildFrontendEnrollUrl(event.id)}
                  title="Enrollment QR"
                  subtitle="Public attendee registration link"
                  fileName={`event-${event.id}-qr`}
                  openHref={buildFrontendEnrollUrl(event.id)}
                />
              </div>
            </div>

            <EventAttendeesPanel
              eventId={event.id}
              eventTitle={event.title}
              mode="admin"
            />

            <ConfirmDialog
              open={deleteOpen}
              onClose={() => setDeleteOpen(false)}
              onConfirm={() => deleteMutation.mutate()}
              isLoading={deleteMutation.isPending}
              title="Delete Event"
              description={`Delete "${event.title}" and all enrolled attendees?`}
              confirmLabel="Delete Event"
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
