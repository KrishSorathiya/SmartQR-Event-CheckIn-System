import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, ExternalLink, Mail, QrCode, Ticket } from 'lucide-react';
import { publicService } from '@/services/publicService';
import { extractErrorMessage } from '@/lib/apiClient';
import { getSafeExternalUrl } from '@/lib/format';
import type { EnrollResponse } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { QRCodeCard } from '@/components/ui/QRCodeCard';

const enrollSchema = z.object({
  eventId: z
    .number({ error: 'Enter a valid numeric Event ID' })
    .int('Event ID must be a whole number')
    .positive('Event ID must be greater than 0'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name is required')
    .max(120, 'Full name must be 120 characters or fewer'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .max(254, 'Email must be 254 characters or fewer'),
});

type EnrollFormValues = z.infer<typeof enrollSchema>;

export function EnrollPage() {
  const { eventId: routeEventId } = useParams<{ eventId?: string }>();
  const [searchParams] = useSearchParams();
  const queryEventId = searchParams.get('eventId') ?? '';
  const initialEventId = routeEventId ?? queryEventId;

  const [serverError, setServerError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    response: EnrollResponse;
    fullName: string;
    email: string;
    eventId: number;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnrollFormValues>({
    resolver: zodResolver(enrollSchema),
    defaultValues: {
      eventId: initialEventId ? Number(initialEventId) : ('' as unknown as number),
      fullName: '',
      email: '',
    },
  });

  useEffect(() => {
    if (initialEventId && !Number.isNaN(Number(initialEventId))) {
      setValue('eventId', Number(initialEventId));
    }
  }, [initialEventId, setValue]);

  const onSubmit = async (values: EnrollFormValues) => {
    setServerError(null);
    try {
      const response = await publicService.enrollAttendee(values.eventId, {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
      });
      setResult({
        response,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        eventId: values.eventId,
      });
    } catch (error) {
      setServerError(extractErrorMessage(error, 'Enrollment failed. Please verify the Event ID and email.'));
    }
  };

  const handleRegisterAnother = () => {
    setResult(null);
    setServerError(null);
    reset({
      eventId: initialEventId ? Number(initialEventId) : ('' as unknown as number),
      fullName: '',
      email: '',
    });
  };

  return (
    <div className="min-h-screen bg-surface-subtle px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Home</span>
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <QrCode className="h-4 w-4 text-brand-600" />
            <span>SmartQR Pass</span>
          </div>
        </div>

        <Card className="shadow-elevated">
          <CardContent className="p-7 sm:p-8">
            {result ? (
              <div className="space-y-6">
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h1 className="mt-4 text-xl font-bold text-slate-900">Registration Confirmed</h1>
                  <p className="mt-1 text-sm text-slate-600">{result.response.message}</p>
                </div>

                {result.response.ticketPayload ? (
                  <QRCodeCard
                    value={result.response.ticketPayload}
                    title={`Pass for ${result.fullName}`}
                    subtitle={`Event #${result.eventId} • Present this QR code at the entrance`}
                    fileName={`ticket-event-${result.eventId}`}
                  />
                ) : null}

                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  <Mail className="h-4 w-4 shrink-0 text-brand-600" />
                  <span>
                    {result.response.ticketPayload ? 'A copy of this QR ticket has been queued for delivery to ' : 'Your unique QR ticket has been queued for delivery to '}
                    <strong className="text-slate-900">{result.email}</strong>.
                  </span>
                </div>

                {(() => {
                  const safeUrl = getSafeExternalUrl(result.response.redirectUrl);
                  if (!safeUrl) return null;
                  const hostname = new URL(safeUrl).hostname;
                  return (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                    >
                      <span>Continue to {hostname} (External Link)</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  );
                })()}

                <Button variant="outline" className="w-full" onClick={handleRegisterAnother}>
                  Enroll Another Attendee
                </Button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                    <Ticket className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">Event Enrollment</h1>
                    <p className="text-sm text-slate-500">
                      {initialEventId
                        ? `Registering for Event #${initialEventId}`
                        : 'Enter an Event ID and your details to receive your QR ticket'}
                    </p>
                  </div>
                </div>

                {serverError ? (
                  <div className="mt-5">
                    <Alert tone="error">{serverError}</Alert>
                  </div>
                ) : null}

                <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                  <Input
                    label="Event ID"
                    type="number"
                    min={1}
                    placeholder="e.g. 1"
                    required
                    readOnly={Boolean(routeEventId)}
                    hint={
                      routeEventId
                        ? 'Locked to the event link you opened.'
                        : 'Provided by the event organizer.'
                    }
                    error={errors.eventId?.message}
                    {...register('eventId', { valueAsNumber: true })}
                  />

                  <Input
                    label="Full Name"
                    autoComplete="name"
                    placeholder="e.g. Krish Sorathiya"
                    required
                    error={errors.fullName?.message}
                    {...register('fullName')}
                  />

                  <Input
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    hint="Each email can enroll once per event."
                    error={errors.email?.message}
                    {...register('email')}
                  />

                  <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                    Enroll &amp; Get QR Ticket
                  </Button>
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
