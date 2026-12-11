import { useEffect, useState } from 'react';
import { ArrowLeft, Copy, Download, ExternalLink, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../api.ts';
import type { EventItem, EventStatus, Registration } from '../types.ts';

interface EventManagePageProps {
  token: string;
  eventId: string;
  onNavigate: (path: string) => void;
}

interface EventStatsPayload {
  event: EventItem;
  stats: {
    totalRegistrations: number;
    remainingSeats: number;
    categories: Array<{
      id: string;
      name: string;
      quantity: number;
      registeredCount: number;
      remaining: number;
    }>;
  };
  registrations: Registration[];
}

export function EventManagePage({ token, eventId, onNavigate }: EventManagePageProps) {
  const [data, setData] = useState<EventStatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function loadRegistrations() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter) params.set('category', categoryFilter);
      if (dateFilter) params.set('date', dateFilter);

      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest<EventStatsPayload>(
        `/api/events/${eventId}/registrations${query}`,
        { token }
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load event.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRegistrations();
  }, [eventId, token, categoryFilter, dateFilter]);

  async function changeStatus(status: EventStatus) {
    try {
      await apiRequest(`/api/events/${eventId}/status`, {
        method: 'PATCH',
        body: { status },
        token,
      });
      await loadRegistrations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change status.');
    }
  }

  async function handleDelete() {
    try {
      await apiRequest(`/api/events/${eventId}`, {
        method: 'DELETE',
        token,
      });
      onNavigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete event.');
    }
  }

  async function handleExportCsv() {
    if (!data) return;
    try {
      const res = await fetch(`/api/events/${eventId}/registrations/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${data.event.slug}-participants.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    }
  }

  function copyPublicUrl() {
    if (!data) return;
    const url = `${window.location.origin}/event/${data.event.slug}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800">
          {error || 'Event not found.'}
        </div>
      </div>
    );
  }

  const { event, stats, registrations } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer mt-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs text-slate-500">
              <span>{event.category}</span>
              <span aria-hidden="true"> · </span>
              <span>{event.date}</span>
              <span aria-hidden="true"> · </span>
              <span
                className={`font-semibold ${
                  event.status === 'published'
                    ? 'text-emerald-700'
                    : event.status === 'closed'
                      ? 'text-red-700'
                      : 'text-amber-700'
                }`}
              >
                {event.status === 'published'
                  ? 'Published'
                  : event.status === 'closed'
                    ? 'Closed'
                    : 'Draft'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
              {event.name}
            </h1>
            <div className="text-xs font-mono text-slate-500 mt-1">/event/{event.slug}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(`/events/${event.id}/edit`)}
            className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            Edit Event & Builder
          </button>

          {event.status !== 'published' ? (
            <button
              type="button"
              onClick={() => changeStatus('published')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Publish Event
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => changeStatus('draft')}
                className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Unpublish
              </button>
              <button
                type="button"
                onClick={() => changeStatus('closed')}
                className="px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
              >
                Close Registrations
              </button>
            </>
          )}

          <button
            type="button"
            onClick={copyPublicUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied!' : 'Copy Link'}
          </button>

          {event.status !== 'draft' && (
            <button
              type="button"
              onClick={() => onNavigate(`/event/${event.slug}`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Page
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Per-event Stats & Ticket Categories */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Total Registrations</div>
            <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900">
              {stats.totalRegistrations}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Seats Remaining</div>
            <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900">
              {stats.remainingSeats}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Ticket Category</th>
                <th className="py-2.5 px-4 text-right">Registered</th>
                <th className="py-2.5 px-4 text-right">Limit</th>
                <th className="py-2.5 px-4 text-right">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {stats.categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{cat.name}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {cat.registeredCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                    {cat.quantity}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {cat.remaining}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Participant Management Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Participants ({registrations.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadRegistrations()}
                placeholder="Search name, email, phone..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-52"
              />
            </div>

            <button
              type="button"
              onClick={loadRegistrations}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Search
            </button>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">All Tickets</option>
              {event.ticketCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {registrations.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No matching registrations found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Reg ID</th>
                  <th className="py-3 px-4">Participant</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Ticket Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50">
                    <td className="py-3 px-5 font-mono text-xs tabular-nums text-slate-700">
                      {reg.registrationCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{reg.participantName}</div>
                      <div className="text-xs text-slate-500">{reg.participantEmail}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600 tabular-nums">
                      {reg.participantPhone || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{reg.ticketCategoryName}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums">
                      {reg.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedReg(selectedReg?.id === reg.id ? null : reg)
                        }
                        className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {selectedReg?.id === reg.id ? 'Hide' : 'View Responses'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedReg && (
          <div className="p-5 border-t border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Full Submission: {selectedReg.participantName} ({selectedReg.registrationCode})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReg(null)}
                className="text-xs text-slate-600 hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {event.formFields.map((field) => {
                const rawVal = selectedReg.responses[field.id];
                const displayVal = Array.isArray(rawVal)
                  ? rawVal.join(', ')
                  : typeof rawVal === 'boolean'
                    ? rawVal
                      ? 'Yes'
                      : 'No'
                    : String(rawVal ?? '—');
                return (
                  <div key={field.id} className="bg-white border border-slate-200 rounded-lg p-3">
                    <div className="text-slate-500">{field.label}</div>
                    <div className="mt-1 font-medium text-slate-900 break-words">
                      {displayVal || '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Delete Event Action */}
      <div className="flex justify-end pt-2">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Event
          </button>
        ) : (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-2 text-xs">
            <span className="text-red-800 font-medium">
              Delete this event and all its registrations permanently?
            </span>
            <button
              type="button"
              onClick={handleDelete}
              className="px-3 py-1 bg-red-700 text-white font-semibold rounded cursor-pointer"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="text-slate-700 underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
