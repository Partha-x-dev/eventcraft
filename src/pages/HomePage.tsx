import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { apiRequest } from '../api.ts';
import type { Organization, PublicEventSummary } from '../types.ts';

interface HomePageProps {
  org: Organization | null;
  onNavigate: (path: string) => void;
}

export function HomePage({ org, onNavigate }: HomePageProps) {
  const [events, setEvents] = useState<PublicEventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ events: PublicEventSummary[] }>('/api/public/events')
      .then((data) => {
        if (active) setEvents(data.events);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight text-balance">
              Launch public event pages and manage registrations without writing code.
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
              Organizations sign up once, build custom event landing pages with reorderable sections, collect tailored participant forms, enforce free ticket capacities, and export attendee rosters in one workspace.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(org ? '/dashboard' : '/signup')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {org ? 'Open Organization Dashboard' : 'Create Organization Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/event/techfest-2027')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Live Sample Event
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
              <img
                src="/src/assets/images/hero_tech_summit_1797006905042.jpg"
                alt="Conference auditorium stage and attendees"
                referrerPolicy="no-referrer"
                className="w-full h-72 object-cover"
              />
              <div className="p-5 bg-white border-t border-slate-200">
                <div className="text-xs text-slate-500">
                  Featured Public Page · Free Registration
                </div>
                <div className="mt-1 text-base font-semibold text-slate-900">
                  TechFest 2027: Systems & Product Summit
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Explore how published pages render custom schedules, speakers, ticket tiers, and dynamic registration forms.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Published Upcoming Events
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Visitors can open any published event page and register immediately without creating an account.
            </p>
          </div>
        </div>

        {loading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-72 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-slate-700 font-medium">No published events yet.</p>
            <p className="text-sm text-slate-500 mt-1">
              Sign in as an organization to create and publish your first event.
            </p>
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((evt) => (
              <article
                key={evt.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={evt.bannerUrl || '/src/assets/images/hero_tech_summit_1797006905042.jpg'}
                      alt={evt.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                      <span>{evt.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.mode === 'online' ? 'Online' : 'In-Person'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.organizerName}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900 leading-snug">
                      {evt.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2">{evt.description}</p>
                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {evt.date} · {evt.startTime} – {evt.endTime}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{evt.venue}</span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {evt.registrationOpen
                            ? `${evt.remainingCapacity} seats remaining`
                            : 'Registrations closed'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500 truncate max-w-[160px]">
                    /event/{evt.slug}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/event/${evt.slug}`)}
                    className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View & Register
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
