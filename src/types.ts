export type SectionType =
  | 'about'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export interface SectionItem {
  title: string;
  subtitle?: string;
  meta?: string;
  description?: string;
}

export interface LandingSection {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  content: string;
  items: SectionItem[];
}

export interface LandingConfig {
  template: 'editorial-banner' | 'split-showcase';
  headline: string;
  subheadline: string;
  highlights: string[];
  accentColor: string;
  fontStyle: 'modern-sans' | 'editorial-serif';
  sections: LandingSection[];
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date';

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface TicketCategory {
  id: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
  remaining?: number;
}

export type EventStatus = 'draft' | 'published' | 'closed';

export interface Organization {
  id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string;
  description: string;
  createdAt: string;
}

export interface EventItem {
  id: string;
  orgId: string;
  slug: string;
  status: EventStatus;
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'offline' | 'online';
  venue: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string;
  logoUrl: string;
  maxCapacity: number;
  regStartDate: string;
  regEndDate: string;
  landingConfig: LandingConfig;
  formFields: FormField[];
  ticketCategories: TicketCategory[];
  createdAt: string;
  updatedAt: string;
}

export interface Registration {
  id: string;
  registrationCode: string;
  eventId: string;
  orgId: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  responses: Record<string, string | boolean | string[]>;
  emailDeliveryMode: 'smtp' | 'sandbox-log';
  createdAt: string;
  eventName?: string;
}

export interface DashboardResponse {
  stats: {
    totalEvents: number;
    activeEvents: number;
    totalRegistrations: number;
    upcomingCount: number;
  };
  upcomingEvents: EventItem[];
  pastEvents: EventItem[];
  recentRegistrations: Registration[];
}

export interface PublicEventSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'offline' | 'online';
  venue: string;
  bannerUrl: string;
  organizerName: string;
  remainingCapacity: number;
  registrationOpen: boolean;
}
