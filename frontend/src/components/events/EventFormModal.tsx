import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import {
  getMinDateTimeLocal,
  getSafeExternalUrl,
  toBackendLocalDateTime,
  toDateTimeLocalInput,
} from '@/lib/format';
import type { EventItem, EventPayload } from '@/types/api';

const eventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Event title is required (at least 2 characters)')
    .max(150, 'Event title must be 150 characters or fewer'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue is required')
    .max(200, 'Venue must be 200 characters or fewer'),
  eventDate: z
    .string()
    .min(1, 'Event date and time is required')
    .refine(
      (val) => {
        const parsed = new Date(val);
        return !Number.isNaN(parsed.getTime()) && parsed.getTime() >= Date.now() - 60_000;
      },
      { message: 'Event date cannot be in the past' },
    ),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be 2000 characters or fewer')
    .optional(),
  redirectUrl: z
    .string()
    .trim()
    .max(500, 'Redirect URL must be 500 characters or fewer')
    .refine(
      (val) => !val || Boolean(getSafeExternalUrl(val)),
      { message: 'Enter a valid http:// or https:// URL without embedded credentials' },
    )
    .optional(),
});

type EventFormValues = z.infer<typeof eventSchema>;

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: EventPayload) => Promise<void>;
  initialEvent?: EventItem | null;
  isSubmitting?: boolean;
  serverError?: string | null;
}

export function EventFormModal({
  open,
  onClose,
  onSubmit,
  initialEvent,
  isSubmitting = false,
  serverError,
}: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: '',
      venue: '',
      eventDate: '',
      description: '',
      redirectUrl: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialEvent) {
      reset({
        title: initialEvent.title ?? '',
        venue: initialEvent.venue ?? '',
        eventDate: toDateTimeLocalInput(initialEvent.eventDate),
        description: initialEvent.description ?? '',
        redirectUrl: initialEvent.redirectUrl ?? '',
      });
    } else {
      reset({
        title: '',
        venue: '',
        eventDate: '',
        description: '',
        redirectUrl: '',
      });
    }
  }, [open, initialEvent, reset]);

  const handleFormSubmit = async (values: EventFormValues) => {
    await onSubmit({
      title: values.title.trim(),
      venue: values.venue.trim(),
      eventDate: toBackendLocalDateTime(values.eventDate),
      description: values.description?.trim() || undefined,
      redirectUrl: values.redirectUrl?.trim() || undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Event' : 'Create New Event'}
      description={
        isEditing
          ? 'Update event details. Registration URL remains linked to this event.'
          : 'Create an event to generate its public enrollment link and QR code.'
      }
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}

        <Input
          label="Event Title"
          placeholder="e.g. Annual Tech Fest 2026"
          required
          error={errors.title?.message}
          {...register('title')}
        />

        <Input
          label="Venue"
          placeholder="e.g. Main Auditorium, Block A"
          required
          error={errors.venue?.message}
          {...register('venue')}
        />

        <Input
          label="Event Date & Time"
          type="datetime-local"
          min={getMinDateTimeLocal()}
          required
          error={errors.eventDate?.message}
          {...register('eventDate')}
        />

        <Textarea
          label="Description"
          rows={3}
          placeholder="Optional details about schedule, speakers, or entry instructions"
          error={errors.description?.message}
          {...register('description')}
        />

        <Input
          label="Post-Enrollment Redirect URL"
          type="url"
          placeholder="https://chat.whatsapp.com/..."
          hint="Optional link returned to attendees after enrollment (e.g. community group)."
          error={errors.redirectUrl?.message}
          {...register('redirectUrl')}
        />

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
