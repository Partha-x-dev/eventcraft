import type { ReactNode } from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import type { EventItem } from '../types.ts';

interface LandingPreviewProps {
  event: EventItem;
  organizationSummary?: { name: string; logoUrl?: string; description?: string } | null;
  registrationPanel?: ReactNode;
  onRegisterAnchorClick?: () => void;
}

export function LandingPreview({
  event,
  organizationSummary,
  registrationPanel,
  onRegisterAnchorClick,
}: LandingPreviewProps) {
  const { landingConfig } = event;
  const accent = landingConfig.accentColor || '#1d4ed8';
  const enabledSections = landingConfig.sections.filter((s) => s.enabled);
  const isSerif = landingConfig.fontStyle === 'editorial-serif';

  const headingFontClass = isSerif ? 'font-serif' : '';

  return (
    <div className="bg-white text-slate-900">
      {/* Hero Layout Template 1 or 2 */}
      {landingConfig.template === 'split-showcase' ? (
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  {event.logoUrl && (
                    <img
                      src={event.logoUrl}
                      alt={event.organizerName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-md object-cover border border-slate-200"
                    />
                  )}
                  <span>{event.organizerName || organizationSummary?.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{event.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{event.mode === 'online' ? 'Online Event' : 'In-Person'}</span>
                </div>

                <h1
                  className={`text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight text-balance ${headingFontClass}`}
                >
                  {landingConfig.headline || event.name}
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  {landingConfig.subheadline || event.description}
                </p>

                {landingConfig.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-sm font-medium text-slate-700">
                    {landingConfig.highlights.map((h, i) => (
                      <span key={i}>
                        {i > 0 && <span className="text-slate-300 mr-5">/</span>}
                        {h}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 space-y-4">
                <div className="flex flex-wrap gap-5 text-sm text-slate-700 tabular-nums">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    {event.date}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    {event.startTime} – {event.endTime}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {event.venue}
                  </span>
                </div>

                {onRegisterAnchorClick && (
                  <button
                    type="button"
                    onClick={onRegisterAnchorClick}
                    style={{ backgroundColor: accent }}
                    className="px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    Register for Free
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                <img
                  src={event.bannerUrl || '/src/assets/images/hero_tech_summit_1797006905042.jpg'}
                  alt={event.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative bg-slate-900 text-white overflow-hidden">
          <img
            src={event.bannerUrl || '/src/assets/images/hero_tech_summit_1797006905042.jpg'}
            alt={event.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="relative bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-slate-950/40">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24 space-y-6">
              <div className="flex items-center gap-3 text-xs text-slate-200">
                {event.logoUrl && (
                  <img
                    src={event.logoUrl}
                    alt={event.organizerName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-md object-cover border border-white/20"
                  />
                )}
                <span>{event.organizerName || organizationSummary?.name}</span>
                <span aria-hidden="true">·</span>
                <span>{event.category}</span>
                <span aria-hidden="true">·</span>
                <span>{event.mode === 'online' ? 'Online' : 'In-Person'}</span>
              </div>

              <h1
                className={`text-3xl sm:text-5xl font-bold tracking-tight leading-tight max-w-3xl text-balance ${headingFontClass}`}
              >
                {landingConfig.headline || event.name}
              </h1>

              <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                {landingConfig.subheadline || event.description}
              </p>

              {landingConfig.highlights.length > 0 && (
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-200">
                  {landingConfig.highlights.map((h, i) => (
                    <span key={i}>
                      {i > 0 && <span className="text-slate-500 mr-5">/</span>}
                      {h}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-slate-200 tabular-nums">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-300" />
                  {event.date}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-300" />
                  {event.startTime} – {event.endTime}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-300" />
                  {event.venue}
                </span>
              </div>

              {onRegisterAnchorClick && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onRegisterAnchorClick}
                    style={{ backgroundColor: accent }}
                    className="px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    Register for Free
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Main Content + Registration Form Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid lg:grid-cols-12 gap-12 items-start">
        <div className={`${registrationPanel ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-10`}>
          {enabledSections.map((section) => (
            <section key={section.id} className="border-b border-slate-200 pb-8 last:border-b-0">
              <h2 className={`text-xl font-bold text-slate-900 mb-3 ${headingFontClass}`}>
                {section.title}
              </h2>

              {section.content && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                  {section.content}
                </p>
              )}

              {section.items && section.items.length > 0 && (
                <div
                  className={`mt-4 grid gap-4 ${
                    section.type === 'speakers' || section.type === 'sponsors'
                      ? 'sm:grid-cols-2'
                      : 'grid-cols-1'
                  }`}
                >
                  {section.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 p-4 bg-slate-50/70"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                        {item.meta && (
                          <span className="text-xs font-mono text-slate-500 shrink-0 tabular-nums">
                            {item.meta}
                          </span>
                        )}
                      </div>
                      {item.subtitle && (
                        <div className="text-xs font-medium text-slate-600 mt-0.5">
                          {item.subtitle}
                        </div>
                      )}
                      {item.description && (
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {registrationPanel && (
          <aside className="lg:col-span-5 lg:sticky lg:top-20" id="registration-panel">
            {registrationPanel}
          </aside>
        )}
      </div>
    </div>
  );
}
