import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Search, Trash2, Users } from 'lucide-react';
import { adminService } from '@/services/adminService';
import { extractErrorMessage } from '@/lib/apiClient';
import { formatDateTime } from '@/lib/format';
import type { UserProfile } from '@/types/api';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';

const PAGE_SIZE = 10;

export function AdminOrganizersPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'username:asc' | 'createdAt:desc'>('createdAt:desc');
  const [page, setPage] = useState(1);
  const [deletingOrganizer, setDeletingOrganizer] = useState<UserProfile | null>(null);

  const organizersQuery = useQuery({
    queryKey: ['admin', 'organizers'],
    queryFn: () => adminService.getAllOrganizers(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteOrganizer(id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'organizers'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      setDeletingOrganizer(null);
      showToast({
        tone: 'success',
        title: 'Organizer deleted',
        description: res.message,
      });
    },
    onError: (error) => {
      showToast({
        tone: 'error',
        title: 'Could not delete organizer',
        description: extractErrorMessage(error),
      });
    },
  });

  const organizers = useMemo(() => organizersQuery.data ?? [], [organizersQuery.data]);

  const filteredOrganizers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? organizers.filter(
          (org) =>
            org.username.toLowerCase().includes(q) || org.email.toLowerCase().includes(q),
        )
      : organizers;

    return [...list].sort((a, b) => {
      if (sortBy === 'username:asc') {
        return a.username.localeCompare(b.username);
      }
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [organizers, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredOrganizers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedOrganizers = filteredOrganizers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organizers</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage registered organizer accounts and review their events.
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>All Organizers ({organizers.length})</CardTitle>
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
                  placeholder="Search username or email..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <select
                aria-label="Sort organizers by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'username:asc' | 'createdAt:desc')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="createdAt:desc">Newest first</option>
                <option value="username:asc">Username (A–Z)</option>
              </select>
            </div>
          </CardHeader>

          {organizersQuery.isLoading ? (
            <TableSkeleton rows={4} cols={4} />
          ) : organizersQuery.isError ? (
            <div className="p-6">
              <Alert tone="error">
                {extractErrorMessage(organizersQuery.error, 'Failed to load organizers.')}
              </Alert>
            </div>
          ) : filteredOrganizers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="No organizers found"
                description={
                  searchQuery
                    ? 'No organizer accounts match your search.'
                    : 'No organizers have registered yet.'
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3">Organizer</th>
                      <th className="px-6 py-3">Role</th>
                      <th className="px-6 py-3">Created</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedOrganizers.map((org) => (
                      <tr key={org.id} className="hover:bg-slate-50/80">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-900">{org.username}</p>
                          <p className="text-xs text-slate-500">
                            #{org.id} • {org.email}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <Badge tone="neutral">{org.role}</Badge>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {formatDateTime(org.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link to={`/admin/events?organizerId=${org.id}`}>
                              <Button
                                variant="outline"
                                size="sm"
                                leftIcon={<CalendarDays className="h-3.5 w-3.5" />}
                              >
                                View Events
                              </Button>
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeletingOrganizer(org)}
                              aria-label={`Delete organizer ${org.username}`}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={currentPage}
                pageSize={PAGE_SIZE}
                totalItems={filteredOrganizers.length}
                onPageChange={setPage}
              />
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deletingOrganizer)}
        onClose={() => setDeletingOrganizer(null)}
        onConfirm={() => {
          if (deletingOrganizer) deleteMutation.mutate(deletingOrganizer.id);
        }}
        isLoading={deleteMutation.isPending}
        title="Delete Organizer Account"
        description={
          deletingOrganizer
            ? `Deleting "${deletingOrganizer.username}" will permanently cascade-delete all of their events and attendee records. Continue?`
            : ''
        }
        confirmLabel="Delete Organizer"
      />
    </AppShell>
  );
}
