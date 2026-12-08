import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { organizerService } from '@/services/organizerService';
import { adminService } from '@/services/adminService';
import { extractErrorMessage } from '@/lib/apiClient';
import { downloadCsv, formatDateTime } from '@/lib/format';
import { isAttendeePresent, type AttendeeItem } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';

type FilterTab = 'all' | 'present' | 'pending';
type SortField = 'enrolledAt' | 'checkInTime' | 'fullName';

interface EventAttendeesPanelProps {
  eventId: number;
  eventTitle?: string;
  mode: 'organizer' | 'admin';
}

const PAGE_SIZE = 10;

export function EventAttendeesPanel({ eventId, eventTitle, mode }: EventAttendeesPanelProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('enrolledAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const api = mode === 'admin' ? adminService : organizerService;

  const attendeesQuery = useQuery({
    queryKey: [mode, 'event-attendees', eventId],
    queryFn: () => api.getEventAttendees(eventId),
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const presentQuery = useQuery({
    queryKey: [mode, 'event-attendees-present', eventId],
    queryFn: () => api.getPresentAttendees(eventId),
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const statsQuery = useQuery({
    queryKey: [mode, 'event-stats', eventId],
    queryFn: () => api.getAttendanceStats(eventId),
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const allAttendees = useMemo(() => attendeesQuery.data ?? [], [attendeesQuery.data]);
  const presentFromEndpoint = useMemo(() => presentQuery.data ?? [], [presentQuery.data]);

  const totalCount = allAttendees.length;
  const presentCount = statsQuery.data?.presentCount ?? presentFromEndpoint.length;
  const pendingCount = Math.max(0, totalCount - presentCount);
  const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const filteredAndSorted = useMemo(() => {
    let source: AttendeeItem[] = allAttendees;
    if (filterTab === 'present') {
      source = presentFromEndpoint.length > 0
        ? presentFromEndpoint
        : allAttendees.filter((a) => isAttendeePresent(a));
    } else if (filterTab === 'pending') {
      source = allAttendees.filter((a) => !isAttendeePresent(a));
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? source.filter(
          (a) =>
            a.fullName.toLowerCase().includes(q) ||
            a.email.toLowerCase().includes(q) ||
            a.ticketPayload.toLowerCase().includes(q),
        )
      : source;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'fullName') {
        cmp = a.fullName.localeCompare(b.fullName);
      } else if (sortField === 'checkInTime') {
        const ta = a.checkInTime ? new Date(a.checkInTime).getTime() : 0;
        const tb = b.checkInTime ? new Date(b.checkInTime).getTime() : 0;
        cmp = ta - tb;
      } else {
        const ta = a.enrolledAt ? new Date(a.enrolledAt).getTime() : 0;
        const tb = b.enrolledAt ? new Date(b.enrolledAt).getTime() : 0;
        cmp = ta - tb;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [allAttendees, presentFromEndpoint, filterTab, searchQuery, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = filteredAndSorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const handleRefresh = () => {
    void attendeesQuery.refetch();
    void presentQuery.refetch();
    void statsQuery.refetch();
  };

  const handleExportCsv = () => {
    downloadCsv(
      `event-${eventId}-attendees.csv`,
      ['ID', 'Full Name', 'Email', 'Ticket Payload', 'Status', 'Check-in Time', 'Enrolled At'],
      filteredAndSorted.map((a) => [
        a.id,
        a.fullName,
        a.email,
        a.ticketPayload,
        isAttendeePresent(a) ? 'Present' : 'Pending',
        a.checkInTime ?? '',
        a.enrolledAt ?? '',
      ]),
    );
  };

  const isRefreshing =
    attendeesQuery.isFetching || presentQuery.isFetching || statsQuery.isFetching;

  return (
    <div className="space-y-6">
      {/* Live Attendance Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Enrolled
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{totalCount}</p>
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
                Checked In
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{presentCount}</p>
              <p className="mt-0.5 text-xs text-slate-500">{attendanceRate}% check-in rate</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Awaiting Check-in
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{pendingCount}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Attendee Roster */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Attendee Roster</CardTitle>
            <p className="mt-0.5 text-sm text-slate-500">
              {eventTitle ? `Live registrations & check-ins for ${eventTitle}` : 'Live registrations & check-ins'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Auto-refresh (5s)</span>
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredAndSorted.length === 0}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              Export CSV
            </Button>
          </div>
        </CardHeader>

        {/* Controls Bar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'all', label: `All (${totalCount})` },
                { id: 'present', label: `Present (${presentCount})` },
                { id: 'pending', label: `Pending (${pendingCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterTab(tab.id);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterTab === tab.id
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
                placeholder="Search name, email, or ticket..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <select
              aria-label="Sort attendees by"
              value={`${sortField}:${sortDirection}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(':') as [SortField, 'asc' | 'desc'];
                setSortField(field);
                setSortDirection(dir);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="enrolledAt:desc">Newest enrolled</option>
              <option value="enrolledAt:asc">Oldest enrolled</option>
              <option value="checkInTime:desc">Latest check-in</option>
              <option value="fullName:asc">Name (A–Z)</option>
              <option value="fullName:desc">Name (Z–A)</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        {attendeesQuery.isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : attendeesQuery.isError ? (
          <div className="p-6">
            <Alert tone="error">
              {extractErrorMessage(attendeesQuery.error, 'Failed to load attendees.')}
            </Alert>
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No attendees found"
              description={
                searchQuery || filterTab !== 'all'
                  ? 'No attendees match your current search or filter criteria.'
                  : 'Share the event registration QR code or link so attendees can enroll.'
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Attendee</th>
                    <th className="px-6 py-3">Ticket ID</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Check-in Time</th>
                    <th className="px-6 py-3">Enrolled At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedRows.map((person) => {
                    const present = isAttendeePresent(person);
                    return (
                      <tr key={person.id} className="hover:bg-slate-50/80">
                        <td className="px-6 py-3.5">
                          <p className="font-medium text-slate-900">{person.fullName}</p>
                          <p className="text-xs text-slate-500">{person.email}</p>
                        </td>
                        <td className="px-6 py-3.5">
                          <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                            {person.ticketPayload}
                          </code>
                        </td>
                        <td className="px-6 py-3.5">
                          {present ? (
                            <Badge tone="success">Present</Badge>
                          ) : (
                            <Badge tone="warning">Pending</Badge>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-slate-600">
                          {formatDateTime(person.checkInTime)}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500">
                          {formatDateTime(person.enrolledAt)}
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
              totalItems={filteredAndSorted.length}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
