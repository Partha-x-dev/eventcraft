import { useEffect, useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { apiRequest } from '../api.ts';
import type { DashboardResponse, EventItem, Organization } from '../types.ts';

interface DashboardPageProps {
  token: string;
  org: Organization;
  onNavigate: (path: string) => void;
}

export function DashboardPage({ token, org, onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DashboardResponse>('/api/dashboard', { token });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [token]);

  async function togglePublish(evt: EventItem) {
    const nextStatus = evt.status === 'published' ? 'draft' : 'published';
    try {
      await apiRequest(`/api/events/${evt.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
        token,
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    }
  }

  const displayedEvents =
    tab === 'upcoming' ? data?.upcomingEvents || [] : data?.pastEvents || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-4">
          {org.logoUrl ? (
            <img
              src={org.logoUrl}
              alt={org.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-lg shrink-0">
              {org.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{org.name}</h1>
            <p className="text-sm text-slate-600">
              {org.email} · {org.phone}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/events/new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create New Event
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-24 animate-pulse" />
          ))}
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Total Events</div>
                <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums font-mono">
                  {data.stats.totalEvents}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Active Published Events</div>
                <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums font-mono">
                  {data.stats.activeEvents}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Total Registrations</div>
                <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums font-mono">
                  {data.stats.totalRegistrations}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Upcoming Events</div>
                <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums font-mono">
                  {data.stats.upcomingCount}
                </div>
              </div>
            </div>

            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-slate-900">Your Events</h2>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTab('upcoming')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === 'upcoming'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Upcoming ({data.upcomingEvents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('past')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === 'past'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Past ({data.pastEvents.length})
                  </button>
                </div>
              </div>

              {displayedEvents.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No {tab} events found.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/events/new')}
                    className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Create Your First Event
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50">
                        <th className="py-3 px-5">Event</th>
                        <th className="py-3 px-4">Date & Mode</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Registrations</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {displayedEvents.map((evt) => {
                        const registered = evt.ticketCategories.reduce(
                          (sum, t) => sum + t.registeredCount,
                          0
                        );
                        return (
                          <tr key={evt.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-slate-900">{evt.name}</div>
                              <div className="text-xs text-slate-500 font-mono">
                                /event/{evt.slug}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                              <div>{evt.date}</div>
                              <div className="text-xs text-slate-500">
                                {evt.mode === 'online' ? 'Online' : 'In-Person'} · {evt.category}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-xs font-medium ${
                                  evt.status === 'published'
                                    ? 'text-emerald-700'
                                    : evt.status === 'closed'
                                      ? 'text-red-700'
                                      : 'text-amber-700'
                                }`}
                              >
                                {evt.status === 'published'
                                  ? 'Published'
                                  : evt.status === 'closed'
                                    ? 'Closed'
                                    : 'Draft'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                              {registered} / {evt.maxCapacity}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <div className="inline-flex items-center gap-3 justify-end">
                                <button
                                  type="button"
                                  onClick={() => onNavigate(`/events/${evt.id}/manage`)}
                                  className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Manage
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onNavigate(`/events/${evt.id}/edit`)}
                                  className="text-xs font-medium text-slate-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Edit Builder
                                </button>
                                <button
                                  type="button"
                                  onClick={() => togglePublish(evt)}
                                  className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  {evt.status === 'published' ? 'Unpublish' : 'Publish'}
                                </button>
                                {evt.status !== 'draft' && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigate(`/event/${evt.slug}`)}
                                    title="Open public landing page"
                                    className="text-slate-500 hover:text-slate-900 cursor-pointer"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Recent Registrations</h2>
              </div>

              {data.recentRegistrations.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No participant registrations yet. Publish an event and share its public link.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50">
                        <th className="py-3 px-5">Registration ID</th>
                        <th className="py-3 px-4">Participant</th>
                        <th className="py-3 px-4">Event</th>
                        <th className="py-3 px-4">Ticket</th>
                        <th className="py-3 px-5 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {data.recentRegistrations.map((reg) => (
                        <tr key={reg.id} className="hover:bg-slate-50">
                          <td className="py-3 px-5 font-mono text-xs text-slate-700 tabular-nums">
                            {reg.registrationCode}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{reg.participantName}</div>
                            <div className="text-xs text-slate-500">{reg.participantEmail}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{reg.eventName}</td>
                          <td className="py-3 px-4 text-slate-600">{reg.ticketCategoryName}</td>
                          <td className="py-3 px-5 text-right text-xs font-mono text-slate-500 tabular-nums">
                            {reg.createdAt.slice(0, 10)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}
