import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Plus, Trash2, Upload } from 'lucide-react';
import { apiRequest, uploadImageFile } from '../api.ts';
import { LandingPreview } from '../components/LandingPreview.tsx';
import type {
  EventItem,
  EventStatus,
  FieldType,
  FormField,
  LandingSection,
  Organization,
  SectionType,
  TicketCategory,
} from '../types.ts';

interface EventWizardPageProps {
  token: string;
  org: Organization;
  eventId?: string;
  onNavigate: (path: string) => void;
}

const DEFAULT_SECTIONS: LandingSection[] = [
  { id: 'sec_about', type: 'about', title: 'About the Event', enabled: true, content: '', items: [] },
  { id: 'sec_schedule', type: 'schedule', title: 'Event Schedule', enabled: true, content: '', items: [] },
  { id: 'sec_speakers', type: 'speakers', title: 'Speakers & Guests', enabled: false, content: '', items: [] },
  { id: 'sec_sponsors', type: 'sponsors', title: 'Sponsors & Partners', enabled: false, content: '', items: [] },
  { id: 'sec_venue', type: 'venue', title: 'Venue Details', enabled: true, content: '', items: [] },
  { id: 'sec_faqs', type: 'faqs', title: 'Frequently Asked Questions', enabled: false, content: '', items: [] },
  { id: 'sec_contact', type: 'contact', title: 'Contact Information', enabled: true, content: '', items: [] },
];

const FIELD_TYPES: Array<{ value: FieldType; label: string }> = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Choice' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
];

const SECTION_TYPE_OPTIONS: Array<{ type: SectionType; label: string }> = [
  { type: 'about', label: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faqs', label: 'FAQs' },
  { type: 'contact', label: 'Contact Information' },
];

function createEmptyDraft(org: Organization): EventItem {
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  return {
    id: '',
    orgId: org.id,
    slug: '',
    status: 'draft',
    name: '',
    description: '',
    category: 'Technology',
    date: nextMonth,
    startTime: '10:00',
    endTime: '17:00',
    mode: 'offline',
    venue: '',
    organizerName: org.name,
    contactEmail: org.email,
    contactPhone: org.phone,
    bannerUrl: '/src/assets/images/hero_tech_summit_1797006905042.jpg',
    logoUrl: org.logoUrl || '/src/assets/images/logo_horizon_events_1797006904513.jpg',
    maxCapacity: 150,
    regStartDate: today,
    regEndDate: nextMonth,
    landingConfig: {
      template: 'editorial-banner',
      headline: '',
      subheadline: '',
      highlights: ['Free Admission', 'Instant Confirmation ID'],
      accentColor: '#1d4ed8',
      fontStyle: 'modern-sans',
      sections: DEFAULT_SECTIONS,
    },
    formFields: [
      { id: 'full_name', label: 'Full Name', type: 'text', required: true, placeholder: 'Enter full name' },
      { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'you@example.com' },
      { id: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 98765 43210' },
      { id: 'college_or_company', label: 'College / Company', type: 'text', required: false, placeholder: 'Optional' },
    ],
    ticketCategories: [
      {
        id: 'tkt_general',
        name: 'General Admission',
        description: 'Free standard entry ticket.',
        quantity: 100,
        registeredCount: 0,
      },
      {
        id: 'tkt_student',
        name: 'Student Pass',
        description: 'Free pass for college students.',
        quantity: 50,
        registeredCount: 0,
      },
    ],
    createdAt: '',
    updatedAt: '',
  };
}

export function EventWizardPage({ token, org, eventId, onNavigate }: EventWizardPageProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [draft, setDraft] = useState<EventItem>(() => createEmptyDraft(org));
  const [highlightsText, setHighlightsText] = useState('Free Admission, Instant Confirmation ID');
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    apiRequest<{ event: EventItem }>(`/api/events/${eventId}`, { token })
      .then((res) => {
        setDraft(res.event);
        setHighlightsText((res.event.landingConfig.highlights || []).join(', '));
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load event.');
      })
      .finally(() => setLoading(false));
  }, [eventId, token]);

  async function handleImageUpload(file: File | undefined, field: 'bannerUrl' | 'logoUrl') {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadImageFile(file, token);
      setDraft((prev) => ({ ...prev, [field]: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  function updateSection(index: number, patch: Partial<LandingSection>) {
    setDraft((prev) => {
      const next = [...prev.landingConfig.sections];
      next[index] = { ...next[index], ...patch };
      return { ...prev, landingConfig: { ...prev.landingConfig, sections: next } };
    });
  }

  function moveSection(index: number, direction: -1 | 1) {
    setDraft((prev) => {
      const next = [...prev.landingConfig.sections];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return { ...prev, landingConfig: { ...prev.landingConfig, sections: next } };
    });
  }

  function addSection(type: SectionType) {
    const label = SECTION_TYPE_OPTIONS.find((s) => s.type === type)?.label || 'Section';
    const newSec: LandingSection = {
      id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title: label,
      enabled: true,
      content: '',
      items: [],
    };
    setDraft((prev) => ({
      ...prev,
      landingConfig: {
        ...prev.landingConfig,
        sections: [...prev.landingConfig.sections, newSec],
      },
    }));
  }

  function removeSection(index: number) {
    setDraft((prev) => ({
      ...prev,
      landingConfig: {
        ...prev.landingConfig,
        sections: prev.landingConfig.sections.filter((_, i) => i !== index),
      },
    }));
  }

  function addField() {
    const nextField: FormField = {
      id: `field_${Date.now()}`,
      label: 'New Field',
      type: 'text',
      required: false,
      placeholder: '',
      options: [],
    };
    setDraft((prev) => ({ ...prev, formFields: [...prev.formFields, nextField] }));
  }

  function updateField(index: number, patch: Partial<FormField>) {
    setDraft((prev) => {
      const next = [...prev.formFields];
      next[index] = { ...next[index], ...patch };
      return { ...prev, formFields: next };
    });
  }

  function removeField(index: number) {
    setDraft((prev) => ({
      ...prev,
      formFields: prev.formFields.filter((_, i) => i !== index),
    }));
  }

  function addTicketCategory() {
    const newCat: TicketCategory = {
      id: `tkt_${Date.now()}`,
      name: 'VIP Pass',
      description: 'Priority access.',
      quantity: 25,
      registeredCount: 0,
    };
    setDraft((prev) => ({ ...prev, ticketCategories: [...prev.ticketCategories, newCat] }));
  }

  function updateTicketCategory(index: number, patch: Partial<TicketCategory>) {
    setDraft((prev) => {
      const next = [...prev.ticketCategories];
      next[index] = { ...next[index], ...patch };
      return { ...prev, ticketCategories: next };
    });
  }

  function removeTicketCategory(index: number) {
    if (draft.ticketCategories.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      ticketCategories: prev.ticketCategories.filter((_, i) => i !== index),
    }));
  }

  async function saveEvent(targetStatus?: EventStatus) {
    setError('');
    setSuccessMsg('');
    if (!draft.name.trim() || !draft.date.trim() || !draft.venue.trim()) {
      setError('Please complete Event Name, Date, and Venue in Step 1 before saving.');
      setStep(1);
      return;
    }

    const preparedHighlights = highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      ...draft,
      status: targetStatus || draft.status,
      landingConfig: {
        ...draft.landingConfig,
        headline: draft.landingConfig.headline || draft.name,
        subheadline: draft.landingConfig.subheadline || draft.description,
        highlights: preparedHighlights,
      },
    };

    setSaving(true);
    try {
      if (draft.id) {
        const res = await apiRequest<{ event: EventItem }>(`/api/events/${draft.id}`, {
          method: 'PUT',
          body: payload,
          token,
        });
        setDraft(res.event);
        setSuccessMsg(
          targetStatus === 'published'
            ? `Event published! Public URL: /event/${res.event.slug}`
            : 'Event changes saved.'
        );
      } else {
        const res = await apiRequest<{ event: EventItem }>('/api/events', {
          method: 'POST',
          body: payload,
          token,
        });
        onNavigate(`/events/${res.event.id}/manage`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save event.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  const previewEvent: EventItem = {
    ...draft,
    landingConfig: {
      ...draft.landingConfig,
      headline: draft.landingConfig.headline || draft.name || 'Your Event Title',
      subheadline: draft.landingConfig.subheadline || draft.description || 'Event description preview.',
      highlights: highlightsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    },
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate(draft.id ? `/events/${draft.id}/manage` : '/dashboard')}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {draft.id ? `Edit: ${draft.name}` : 'Create New Event'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              4-step workflow: Details · Landing Page Builder · Registration Form · Tickets & Publish
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-4 h-4" />
            {showPreview ? 'Back to Editor' : 'Preview Page'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveEvent()}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving...' : draft.id ? 'Save Changes' : 'Save & Continue'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between gap-4">
          <span>{successMsg}</span>
          {draft.slug && draft.status === 'published' && (
            <button
              type="button"
              onClick={() => onNavigate(`/event/${draft.slug}`)}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Open Public Page
            </button>
          )}
        </div>
      )}

      {showPreview ? (
        <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
          <div className="bg-slate-900 text-white px-4 py-2.5 text-xs flex items-center justify-between">
            <span>Live Landing Page Preview</span>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="underline cursor-pointer"
            >
              Close Preview
            </button>
          </div>
          <LandingPreview event={previewEvent} organizationSummary={org} />
        </div>
      ) : (
        <>
          {/* Step Navigation Tabs */}
          <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
            {[
              { num: 1 as const, label: '1. Event Details' },
              { num: 2 as const, label: '2. Landing Builder' },
              { num: 3 as const, label: '3. Form Builder' },
              { num: 4 as const, label: '4. Tickets & Publish' },
            ].map((item) => (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  step === item.num
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* STEP 1: BASIC DETAILS & MEDIA */}
          {step === 1 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="e.g. TechFest 2027"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    Public URL Slug
                  </label>
                  <input
                    type="text"
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    placeholder="auto-generated-from-name"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Describe who should attend and what they will gain."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Category</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option>Technology</option>
                    <option>Design</option>
                    <option>Business</option>
                    <option>Education</option>
                    <option>Community</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Event Date *</label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={draft.startTime}
                    onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">End Time</label>
                  <input
                    type="time"
                    value={draft.endTime}
                    onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Event Mode</label>
                  <select
                    value={draft.mode}
                    onChange={(e) =>
                      setDraft({ ...draft, mode: e.target.value as 'offline' | 'online' })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="offline">Offline (In-Person)</option>
                    <option value="online">Online (Virtual)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    {draft.mode === 'online' ? 'Meeting Link / Platform *' : 'Venue / Address *'}
                  </label>
                  <input
                    type="text"
                    value={draft.venue}
                    onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
                    placeholder={
                      draft.mode === 'online'
                        ? 'e.g. Zoom Webinar (link shared via email)'
                        : 'e.g. Main Auditorium, Innovation Campus'
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Organizer Name</label>
                  <input
                    type="text"
                    value={draft.organizerName}
                    onChange={(e) => setDraft({ ...draft, organizerName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={draft.contactEmail}
                    onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={draft.contactPhone}
                    onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-800">Event Banner</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.bannerUrl}
                      onChange={(e) => setDraft({ ...draft, bannerUrl: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? '...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], 'bannerUrl')}
                      />
                    </label>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          bannerUrl: '/src/assets/images/hero_tech_summit_1797006905042.jpg',
                        })
                      }
                      className="text-blue-700 hover:underline cursor-pointer"
                    >
                      Use Summit Photo
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          bannerUrl: '/src/assets/images/hero_design_workshop_1797006904099.jpg',
                        })
                      }
                      className="text-blue-700 hover:underline cursor-pointer"
                    >
                      Use Workshop Photo
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-800">Event Logo</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.logoUrl}
                      onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], 'logoUrl')}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Next: Landing Page Builder
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: LANDING PAGE BUILDER */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h2 className="text-lg font-semibold text-slate-900">
                  Layout, Theme & Hero Copy
                </h2>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">
                      Page Layout Template
                    </label>
                    <select
                      value={draft.landingConfig.template}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          landingConfig: {
                            ...draft.landingConfig,
                            template: e.target.value as 'editorial-banner' | 'split-showcase',
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="editorial-banner">Editorial Full Banner</option>
                      <option value="split-showcase">Split Showcase</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">
                      Typography Style
                    </label>
                    <select
                      value={draft.landingConfig.fontStyle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          landingConfig: {
                            ...draft.landingConfig,
                            fontStyle: e.target.value as 'modern-sans' | 'editorial-serif',
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="modern-sans">Modern Geometric Sans</option>
                      <option value="editorial-serif">Editorial Serif</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">
                      Accent Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draft.landingConfig.accentColor}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            landingConfig: {
                              ...draft.landingConfig,
                              accentColor: e.target.value,
                            },
                          })
                        }
                        className="h-9 w-12 rounded border border-slate-300 cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-600">
                        {draft.landingConfig.accentColor}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">
                      Hero Headline
                    </label>
                    <input
                      type="text"
                      value={draft.landingConfig.headline}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          landingConfig: { ...draft.landingConfig, headline: e.target.value },
                        })
                      }
                      placeholder={draft.name || 'Compelling headline for visitors'}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">
                      Key Highlights (comma separated)
                    </label>
                    <input
                      type="text"
                      value={highlightsText}
                      onChange={(e) => setHighlightsText(e.target.value)}
                      placeholder="Free Entry, 6 Speakers, Lunch Included"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    Hero Subheadline
                  </label>
                  <textarea
                    rows={2}
                    value={draft.landingConfig.subheadline}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        landingConfig: { ...draft.landingConfig, subheadline: e.target.value },
                      })
                    }
                    placeholder={draft.description || 'Short summary shown below the headline'}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Page Sections (Reorder, Enable & Edit)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Use Move Up / Move Down to change section order on your public page.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          addSection(e.target.value as SectionType);
                          e.target.value = '';
                        }
                      }}
                      defaultValue=""
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
                    >
                      <option value="" disabled>
                        + Add Section...
                      </option>
                      {SECTION_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.type} value={opt.type}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  {draft.landingConfig.sections.map((section, idx) => (
                    <div
                      key={section.id}
                      className="border border-slate-200 rounded-lg p-4 bg-slate-50/70 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={section.enabled}
                            onChange={(e) => updateSection(idx, { enabled: e.target.checked })}
                            className="h-4 w-4 accent-blue-700"
                          />
                          <input
                            type="text"
                            value={section.title}
                            onChange={(e) => updateSection(idx, { title: e.target.value })}
                            className="font-semibold text-sm text-slate-900 bg-white border border-slate-300 rounded px-2.5 py-1"
                          />
                          <span className="text-xs text-slate-500 font-mono">{section.type}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.landingConfig.sections.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSection(idx)}
                            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-red-50 text-red-600 cursor-pointer"
                            title="Remove Section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {section.enabled && (
                        <div className="space-y-3 pt-1">
                          <textarea
                            rows={2}
                            value={section.content}
                            onChange={(e) => updateSection(idx, { content: e.target.value })}
                            placeholder="Section intro or details..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          />

                          {(section.type === 'schedule' ||
                            section.type === 'speakers' ||
                            section.type === 'sponsors' ||
                            section.type === 'faqs') && (
                            <div className="space-y-2">
                              {section.items.map((item, itemIdx) => (
                                <div
                                  key={itemIdx}
                                  className="grid sm:grid-cols-12 gap-2 bg-white border border-slate-200 rounded-md p-2.5"
                                >
                                  <input
                                    type="text"
                                    value={item.title}
                                    onChange={(e) => {
                                      const nextItems = [...section.items];
                                      nextItems[itemIdx] = { ...item, title: e.target.value };
                                      updateSection(idx, { items: nextItems });
                                    }}
                                    placeholder={
                                      section.type === 'faqs' ? 'Question' : 'Title / Name'
                                    }
                                    className="sm:col-span-4 rounded border border-slate-300 px-2.5 py-1 text-xs"
                                  />
                                  <input
                                    type="text"
                                    value={item.subtitle || ''}
                                    onChange={(e) => {
                                      const nextItems = [...section.items];
                                      nextItems[itemIdx] = { ...item, subtitle: e.target.value };
                                      updateSection(idx, { items: nextItems });
                                    }}
                                    placeholder="Role / Subtitle"
                                    className="sm:col-span-3 rounded border border-slate-300 px-2.5 py-1 text-xs"
                                  />
                                  <input
                                    type="text"
                                    value={item.meta || ''}
                                    onChange={(e) => {
                                      const nextItems = [...section.items];
                                      nextItems[itemIdx] = { ...item, meta: e.target.value };
                                      updateSection(idx, { items: nextItems });
                                    }}
                                    placeholder="Time / Tag"
                                    className="sm:col-span-2 rounded border border-slate-300 px-2.5 py-1 text-xs"
                                  />
                                  <input
                                    type="text"
                                    value={item.description || ''}
                                    onChange={(e) => {
                                      const nextItems = [...section.items];
                                      nextItems[itemIdx] = { ...item, description: e.target.value };
                                      updateSection(idx, { items: nextItems });
                                    }}
                                    placeholder={section.type === 'faqs' ? 'Answer' : 'Notes'}
                                    className="sm:col-span-2 rounded border border-slate-300 px-2.5 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateSection(idx, {
                                        items: section.items.filter((_, i) => i !== itemIdx),
                                      });
                                    }}
                                    className="sm:col-span-1 text-xs text-red-600 hover:underline cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection(idx, {
                                    items: [
                                      ...section.items,
                                      { title: '', subtitle: '', meta: '', description: '' },
                                    ],
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add Item
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Next: Registration Form Builder
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: DYNAMIC FORM BUILDER */}
          {step === 3 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Dynamic Registration Form Fields
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define the fields visitors must fill when registering for this event.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addField}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Field
                </button>
              </div>

              <div className="space-y-3">
                {draft.formFields.map((field, idx) => {
                  const needsOptions =
                    field.type === 'dropdown' ||
                    field.type === 'radio' ||
                    field.type === 'checkbox';
                  return (
                    <div
                      key={field.id}
                      className="border border-slate-200 rounded-lg p-4 bg-slate-50/70 grid sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Field Label
                        </label>
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) => updateField(idx, { label: e.target.value })}
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Field Type
                        </label>
                        <select
                          value={field.type}
                          onChange={(e) =>
                            updateField(idx, { type: e.target.value as FieldType })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                        >
                          {FIELD_TYPES.map((ft) => (
                            <option key={ft.value} value={ft.value}>
                              {ft.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {needsOptions ? 'Options (comma separated)' : 'Placeholder'}
                        </label>
                        {needsOptions ? (
                          <input
                            type="text"
                            value={(field.options || []).join(', ')}
                            onChange={(e) =>
                              updateField(idx, {
                                options: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Option A, Option B"
                            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                          />
                        ) : (
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                          />
                        )}
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-between pt-4 sm:pt-5 gap-2">
                        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => updateField(idx, { required: e.target.checked })}
                            className="h-4 w-4 accent-blue-700"
                          />
                          Required
                        </label>

                        <button
                          type="button"
                          onClick={() => removeField(idx)}
                          className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                          title="Delete field"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Next: Tickets & Publish
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: TICKET CATEGORIES & PUBLISH */}
          {step === 4 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    Event Max Capacity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draft.maxCapacity}
                    onChange={(e) =>
                      setDraft({ ...draft, maxCapacity: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    Registration Opens
                  </label>
                  <input
                    type="date"
                    value={draft.regStartDate}
                    onChange={(e) => setDraft({ ...draft, regStartDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1">
                    Registration Closes
                  </label>
                  <input
                    type="date"
                    value={draft.regEndDate}
                    onChange={(e) => setDraft({ ...draft, regEndDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Free Ticket Categories
                    </h2>
                    <p className="text-xs text-slate-500">
                      All tickets are free. Control seat allocation by category.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addTicketCategory}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Category
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.ticketCategories.map((cat, idx) => (
                    <div
                      key={cat.id}
                      className="grid sm:grid-cols-12 gap-3 items-center border border-slate-200 rounded-lg p-3.5 bg-slate-50/70"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-xs text-slate-600 mb-1">Category Name</label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) => updateTicketCategory(idx, { name: e.target.value })}
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-xs text-slate-600 mb-1">Description</label>
                        <input
                          type="text"
                          value={cat.description}
                          onChange={(e) =>
                            updateTicketCategory(idx, { description: e.target.value })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-600 mb-1">Quantity</label>
                        <input
                          type="number"
                          min={Math.max(1, cat.registeredCount)}
                          value={cat.quantity}
                          onChange={(e) =>
                            updateTicketCategory(idx, {
                              quantity: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono"
                        />
                      </div>
                      <div className="sm:col-span-1 text-right pt-5">
                        <button
                          type="button"
                          disabled={draft.ticketCategories.length <= 1 || cat.registeredCount > 0}
                          onClick={() => removeTicketCategory(idx)}
                          className="text-red-600 disabled:opacity-30 cursor-pointer"
                          title="Remove category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                >
                  Previous
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveEvent('draft')}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveEvent('published')}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    {saving ? 'Publishing...' : 'Publish Event Live'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
