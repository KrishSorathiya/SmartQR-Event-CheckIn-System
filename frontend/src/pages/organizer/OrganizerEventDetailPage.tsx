import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  MapPin,
  Pencil,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { organizerService } from '@/services/organizerService';
import { extractErrorMessage } from '@/lib/apiClient';
import { buildFrontendEnrollUrl, formatDateTime, getSafeExternalUrl, isUpcomingEvent } from '@/lib/format';
import type { EventPayload } from '@/types/api';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { QRCodeCard } from '@/components/ui/QRCodeCard';
import { useToast } from '@/components/ui/Toast';
import { EventFormModal } from '@/components/events/EventFormModal';
import { EventAttendeesPanel } from '@/components/events/EventAttendeesPanel';

export function OrganizerEventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const numericEventId = Number(eventId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const eventsQuery = useQuery({
    queryKey: ['organizer', 'events'],
    queryFn: () => organizerService.getMyEvents(),
    enabled: Number.isFinite(numericEventId) && numericEventId > 0,
  });

  const event = eventsQuery.data?.find((item) => item.id === numericEventId);

  const updateMutation = useMutation({
    mutationFn: (payload: EventPayload) => organizerService.updateEvent(numericEventId, payload),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'events'] });
      setEditOpen(false);
      setEditError(null);
      showToast({ tone: 'success', title: `Updated "${updated.title}"` });
    },
    onError: (error) => {
      setEditError(extractErrorMessage(error, 'Failed to update event.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => organizerService.deleteEvent(numericEventId),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'events'] });
      showToast({ tone: 'success', title: res.message || 'Event deleted' });
      navigate('/organizer', { replace: true });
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/organizer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to events</span>
          </Link>

          {event ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/organizer/scanner')}
                leftIcon={<ScanLine className="h-4 w-4" />}
              >
                Door Scanner
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditError(null);
                  setEditOpen(true);
                }}
                leftIcon={<Pencil className="h-4 w-4" />}
              >
                Edit
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteOpen(true)}
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                Delete
              </Button>
            </div>
          ) : null}
        </div>

        {eventsQuery.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : eventsQuery.isError ? (
          <Alert tone="error">{extractErrorMessage(eventsQuery.error)}</Alert>
        ) : !event ? (
          <Alert tone="warning">
            Event #{numericEventId} was not found in your organizer events.
          </Alert>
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
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{event.description}</p>
                  ) : null}

                  <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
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
                        Event Date &amp; Time
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        <span>{formatDateTime(event.eventDate)}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Created
                      </dt>
                      <dd className="mt-1 text-sm text-slate-600">
                        {formatDateTime(event.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Post-Enrollment Redirect
                      </dt>
                      <dd className="mt-1 text-sm text-slate-600">
                        {getSafeExternalUrl(event.redirectUrl) ? (
                          <a
                            href={getSafeExternalUrl(event.redirectUrl)!}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1 text-brand-600 hover:underline break-all"
                          >
                            <span>{event.redirectUrl}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        ) : (
                          'None configured'
                        )}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              <div className="lg:col-span-4">
                <QRCodeCard
                  value={buildFrontendEnrollUrl(event.id)}
                  title="Attendee Registration QR"
                  subtitle="Share this QR or enrollment link"
                  fileName={`event-${event.id}-qr`}
                  openHref={buildFrontendEnrollUrl(event.id)}
                />
              </div>
            </div>

            <EventAttendeesPanel
              eventId={event.id}
              eventTitle={event.title}
              mode="organizer"
            />

            <EventFormModal
              open={editOpen}
              onClose={() => {
                setEditOpen(false);
                setEditError(null);
              }}
              onSubmit={async (payload) => {
                await updateMutation.mutateAsync(payload);
              }}
              initialEvent={event}
              isSubmitting={updateMutation.isPending}
              serverError={editError}
            />

            <ConfirmDialog
              open={deleteOpen}
              onClose={() => setDeleteOpen(false)}
              onConfirm={() => deleteMutation.mutate()}
              isLoading={deleteMutation.isPending}
              title="Delete Event"
              description={`Delete "${event.title}" and all enrolled attendees? This action cannot be undone.`}
              confirmLabel="Delete Event"
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
