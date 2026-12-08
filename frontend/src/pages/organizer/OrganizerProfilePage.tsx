import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Mail, Shield, User } from 'lucide-react';
import { organizerService } from '@/services/organizerService';
import { extractErrorMessage } from '@/lib/apiClient';
import { formatDateTime } from '@/lib/format';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';

export function OrganizerProfilePage() {
  const profileQuery = useQuery({
    queryKey: ['organizer', 'profile'],
    queryFn: () => organizerService.getProfile(),
  });

  const eventsQuery = useQuery({
    queryKey: ['organizer', 'events'],
    queryFn: () => organizerService.getMyEvents(),
  });

  const profile = profileQuery.data;

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organizer Profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Account details retrieved from your authenticated session.
          </p>
        </div>

        {profileQuery.isLoading ? (
          <Skeleton className="h-56 w-full" />
        ) : profileQuery.isError ? (
          <Alert tone="error">
            {extractErrorMessage(profileQuery.error, 'Unable to load organizer profile.')}
          </Alert>
        ) : profile ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>{profile.username}</CardTitle>
                  <p className="text-xs text-slate-500">Account ID #{profile.id}</p>
                </div>
              </div>
              <Badge tone="brand">{profile.role}</Badge>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-5 sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email</span>
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">{profile.email}</dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                    <Shield className="h-3.5 w-3.5" />
                    <span>Role Authority</span>
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">{profile.role}</dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>Events Owned</span>
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {eventsQuery.data ? eventsQuery.data.length : '—'}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Member Since
                  </dt>
                  <dd className="mt-1 text-sm text-slate-700">
                    {formatDateTime(profile.createdAt)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AppShell>
  );
}
