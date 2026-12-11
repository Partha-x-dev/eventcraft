import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Printer } from 'lucide-react';
import { ApiError, apiRequest } from '../api.ts';
import { LandingPreview } from '../components/LandingPreview.tsx';
import type { EventItem, FormField, Registration } from '../types.ts';

interface PublicEventPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

interface PublicEventPayload {
  event: EventItem;
  organization: { name: string; logoUrl?: string; description?: string } | null;
  availability: {
    totalRegistered: number;
    remainingCapacity: number;
    registrationOpen: boolean;
    closedReason: string;
  };
}

export function PublicEventPage({ slug, onNavigate }: PublicEventPageProps) {
  const [data, setData] = useState<PublicEventPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [responses, setResponses] = useState<Record<string, string | boolean | string[]>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Registration | null>(null);

  async function loadPublicEvent() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<PublicEventPayload>(`/api/public/events/${slug}`);
      setData(res);
      const firstAvailable = res.event.ticketCategories.find(
        (c) => (c.remaining ?? c.quantity - c.registeredCount) > 0
      );
      if (firstAvailable && !selectedTicketId) {
        setSelectedTicketId(firstAvailable.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Event not found.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setConfirmed(null);
    setSelectedTicketId('');
    setResponses({});
    loadPublicEvent();
  }, [slug]);

  function setFieldValue(fieldId: string, value: string | boolean | string[]) {
    setResponses((prev) => ({ ...prev, [fieldId]: value }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  }

  function validateClientSide(fields: FormField[]): boolean {
    const errors: Record<string, string> = {};
    for (const field of fields) {
      const val = responses[field.id];
      if (field.type === 'checkbox') {
        if (field.options && field.options.length > 0) {
          const arr = Array.isArray(val) ? val : [];
          if (field.required && arr.length === 0) {
            errors[field.id] = `${field.label} requires at least one selection.`;
          }
        } else if (field.required && !val) {
          errors[field.id] = `${field.label} is required.`;
        }
        continue;
      }

      const strVal = typeof val === 'string' ? val.trim() : '';
      if (field.required && !strVal) {
        errors[field.id] = `${field.label} is required.`;
      } else if (strVal && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
        errors[field.id] = 'Please enter a valid email address.';
      } else if (strVal && field.type === 'phone') {
        const digits = strVal.replace(/[^0-9]/g, '');
        if (digits.length < 7 || digits.length > 15) {
          errors[field.id] = 'Please enter a valid phone number (7–15 digits).';
        }
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSubmitError('');

    if (!selectedTicketId) {
      setSubmitError('Please select a ticket category.');
      return;
    }

    if (!validateClientSide(data.event.formFields)) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ registration: Registration }>(
        `/api/public/events/${slug}/register`,
        {
          method: 'POST',
          body: {
            ticketCategoryId: selectedTicketId,
            responses,
          },
        }
      );
      setConfirmed(res.registration);
      await loadPublicEvent();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setSubmitError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="text-sm text-slate-600">
          {error || 'This event page does not exist or is still in draft mode.'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg cursor-pointer"
        >
          Back to Explore Events
        </button>
      </div>
    );
  }

  const { event, organization, availability } = data;
  const accent = event.landingConfig.accentColor || '#1d4ed8';

  const registrationPanel = confirmed ? (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">Registration Confirmed</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Your free pass has been reserved for {event.name}.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Registration ID</span>
          <span className="font-mono font-bold text-slate-900 tabular-nums">
            {confirmed.registrationCode}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Attendee</span>
          <span className="font-medium text-slate-900">{confirmed.participantName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Ticket Category</span>
          <span className="font-medium text-slate-900">{confirmed.ticketCategoryName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Event Date</span>
          <span className="font-mono text-xs text-slate-800 tabular-nums">
            {event.date} · {event.startTime}
          </span>
        </div>
      </div>

      {confirmed.participantEmail && (
        <p className="text-xs text-slate-600">
          {confirmed.emailDeliveryMode === 'smtp'
            ? `A confirmation email has been sent to ${confirmed.participantEmail}.`
            : `Confirmation recorded for ${confirmed.participantEmail} (local email sandbox log).`}
        </p>
      )}

      <div className="flex items-center gap-3 pt-1 no-print">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Pass
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirmed(null);
            setResponses({});
          }}
          className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
        >
          Register Another Attendee
        </button>
      </div>
    </div>
  ) : (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-lg font-bold text-slate-900">Free Event Registration</h2>
        <div className="text-xs text-slate-600 mt-1 tabular-nums">
          {availability.registrationOpen
            ? `${availability.remainingCapacity} of ${event.maxCapacity} total seats remaining`
            : availability.closedReason}
        </div>
      </div>

      {!availability.registrationOpen ? (
        <div className="rounded-lg bg-slate-100 border border-slate-200 p-4 text-sm text-slate-700">
          {availability.closedReason || 'Registrations are currently closed for this event.'}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
              {submitError}
            </div>
          )}

          {/* Ticket Category Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800">
              Select Ticket Category *
            </label>
            <div className="space-y-2">
              {event.ticketCategories.map((cat) => {
                const left = cat.remaining ?? Math.max(0, cat.quantity - cat.registeredCount);
                const soldOut = left <= 0;
                return (
                  <label
                    key={cat.id}
                    className={`block border rounded-lg p-3 cursor-pointer transition-colors ${
                      soldOut
                        ? 'opacity-50 bg-slate-50 border-slate-200 cursor-not-allowed'
                        : selectedTicketId === cat.id
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="ticketCategory"
                          disabled={soldOut}
                          checked={selectedTicketId === cat.id}
                          onChange={() => setSelectedTicketId(cat.id)}
                          className="mt-0.5 accent-blue-700"
                        />
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{cat.name}</div>
                          {cat.description && (
                            <div className="text-xs text-slate-600 mt-0.5">{cat.description}</div>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                        {soldOut ? 'Full' : `${left} left`}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Dynamic Form Fields */}
          <div className="space-y-4 pt-2 border-t border-slate-200">
            {event.formFields.map((field) => {
              const errMsg = fieldErrors[field.id];
              const value = responses[field.id];

              return (
                <div key={field.id}>
                  {field.type !== 'checkbox' || (field.options && field.options.length > 0) ? (
                    <label className="block text-sm font-medium text-slate-800 mb-1">
                      {field.label} {field.required && <span className="text-red-600">*</span>}
                    </label>
                  ) : null}

                  {field.type === 'textarea' && (
                    <textarea
                      rows={3}
                      value={typeof value === 'string' ? value : ''}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  )}

                  {(field.type === 'text' ||
                    field.type === 'email' ||
                    field.type === 'phone' ||
                    field.type === 'number' ||
                    field.type === 'date') && (
                    <input
                      type={
                        field.type === 'phone'
                          ? 'tel'
                          : field.type === 'text'
                            ? 'text'
                            : field.type
                      }
                      value={typeof value === 'string' ? value : ''}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  )}

                  {field.type === 'dropdown' && (
                    <select
                      value={typeof value === 'string' ? value : ''}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select an option...</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}

                  {field.type === 'radio' && (
                    <div className="space-y-1.5 pt-1">
                      {(field.options || []).map((opt) => (
                        <label
                          key={opt}
                          className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={field.id}
                            checked={value === opt}
                            onChange={() => setFieldValue(field.id, opt)}
                            className="accent-blue-700"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {field.type === 'checkbox' &&
                    (!field.options || field.options.length === 0 ? (
                      <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(value)}
                          onChange={(e) => setFieldValue(field.id, e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-blue-700"
                        />
                        <span>
                          {field.label} {field.required && <span className="text-red-600">*</span>}
                        </span>
                      </label>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        {field.options.map((opt) => {
                          const selected = Array.isArray(value) ? value : [];
                          const isChecked = selected.includes(opt);
                          return (
                            <label
                              key={opt}
                              className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...selected, opt]
                                    : selected.filter((item) => item !== opt);
                                  setFieldValue(field.id, next);
                                }}
                                className="h-4 w-4 accent-blue-700"
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    ))}

                  {errMsg && <p className="text-xs text-red-600 mt-1">{errMsg}</p>}
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: accent }}
            className="w-full py-3 px-4 text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            {submitting ? 'Completing Registration...' : 'Complete Free Registration'}
          </button>
        </form>
      )}
    </div>
  );

  return (
    <LandingPreview
      event={event}
      organizationSummary={organization}
      registrationPanel={registrationPanel}
      onRegisterAnchorClick={() => {
        document.getElementById('registration-panel')?.scrollIntoView({ behavior: 'smooth' });
      }}
    />
  );
}
