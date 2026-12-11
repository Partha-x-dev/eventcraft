import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { hashPassword, requireOrgAuth, signToken, verifyPassword, type AuthenticatedRequest } from './auth.ts';
import { readDb, writeDb } from './db.ts';
import { sendRegistrationConfirmationEmail } from './email.ts';
import type { EventDoc, EventStatus, FormField, LandingConfig, OrganizationDoc, RegistrationDoc, TicketCategory } from './types.ts';
import {
  escapeCsvCell,
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  sanitizeImageUrl,
  slugify,
  validateDynamicResponses,
} from './validation.ts';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function publicOrgView(org: OrganizationDoc) {
  return {
    id: org.id,
    name: org.name,
    email: org.email,
    phone: org.phone,
    logoUrl: org.logoUrl,
    description: org.description,
    createdAt: org.createdAt,
  };
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function computeRegistrationAvailability(event: EventDoc) {
  const today = getTodayDateString();
  const totalRegistered = event.ticketCategories.reduce((sum, t) => sum + t.registeredCount, 0);
  const remainingCapacity = Math.max(0, event.maxCapacity - totalRegistered);

  let registrationOpen = event.status === 'published';
  let closedReason = '';

  if (event.status === 'draft') {
    registrationOpen = false;
    closedReason = 'This event is currently in draft mode.';
  } else if (event.status === 'closed') {
    registrationOpen = false;
    closedReason = 'Registrations have been closed by the organizer.';
  } else if (event.regStartDate && today < event.regStartDate) {
    registrationOpen = false;
    closedReason = `Registrations open on ${event.regStartDate}.`;
  } else if (event.regEndDate && today > event.regEndDate) {
    registrationOpen = false;
    closedReason = `Registration closed on ${event.regEndDate}.`;
  } else if (remainingCapacity <= 0) {
    registrationOpen = false;
    closedReason = 'All seats for this event are full.';
  }

  return {
    totalRegistered,
    remainingCapacity,
    registrationOpen,
    closedReason,
  };
}

function makeUniqueSlug(baseSlug: string, events: EventDoc[], excludeEventId?: string): string {
  let candidate = slugify(baseSlug);
  let counter = 2;
  while (events.some((e) => e.slug === candidate && e.id !== excludeEventId)) {
    candidate = `${slugify(baseSlug)}-${counter}`;
    counter += 1;
  }
  return candidate;
}

export function createApiRouter() {
  const router = express.Router();

  // ---------------- MODULE 1: ORGANIZATION AUTH ----------------
  router.post('/auth/signup', (req, res) => {
    const { name, email, phone, password, logoUrl, description } = req.body ?? {};

    if (!isNonEmptyString(name) || !isNonEmptyString(email) || !isNonEmptyString(phone) || !isNonEmptyString(password)) {
      res.status(400).json({ error: 'Organization name, email, phone, and password are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid organization email address.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please provide a valid phone number (7–15 digits).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.organizations.some((org) => org.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An organization with this email already exists.' });
      return;
    }

    const newOrg: OrganizationDoc = {
      id: `org_${crypto.randomBytes(6).toString('hex')}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash: hashPassword(password),
      logoUrl: sanitizeImageUrl(logoUrl, ''),
      description: typeof description === 'string' ? description.trim() : '',
      createdAt: new Date().toISOString(),
    };

    db.organizations.push(newOrg);
    writeDb(db);

    const token = signToken(newOrg.id, newOrg.email);
    res.status(201).json({ token, organization: publicOrgView(newOrg) });
  });

  router.post('/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    const org = db.organizations.find((o) => o.email.toLowerCase() === normalizedEmail);
    if (!org || !verifyPassword(password, org.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(org.id, org.email);
    res.json({ token, organization: publicOrgView(org) });
  });

  router.get('/auth/me', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const org = db.organizations.find((o) => o.id === req.orgId);
    if (!org) {
      res.status(404).json({ error: 'Organization not found.' });
      return;
    }
    res.json({ organization: publicOrgView(org) });
  });

  // ---------------- FILE UPLOAD (SAFE LOCAL STORAGE) ----------------
  router.post('/upload', requireOrgAuth, (req, res) => {
    const { dataUrl } = req.body ?? {};
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Missing image data.' });
      return;
    }

    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, and WebP images are supported.' });
      return;
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 3 MB.' });
      return;
    }

    ensureUploadsDir();
    const safeFilename = `${crypto.randomUUID()}.${ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, safeFilename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }

    fs.writeFileSync(resolvedPath, buffer);
    res.status(201).json({ url: `/uploads/${safeFilename}` });
  });

  // ---------------- MODULE 2: ORGANIZATION DASHBOARD ----------------
  router.get('/dashboard', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const orgEvents = db.events.filter((e) => e.orgId === req.orgId);
    const orgRegistrations = db.registrations
      .filter((r) => r.orgId === req.orgId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const today = getTodayDateString();
    const eventNameById = new Map(orgEvents.map((e) => [e.id, e.name]));

    const upcomingEvents = orgEvents
      .filter((e) => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date));
    const pastEvents = orgEvents
      .filter((e) => e.date < today)
      .sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      stats: {
        totalEvents: orgEvents.length,
        activeEvents: orgEvents.filter((e) => e.status === 'published').length,
        totalRegistrations: orgRegistrations.length,
        upcomingCount: upcomingEvents.length,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations: orgRegistrations.slice(0, 8).map((r) => ({
        ...r,
        eventName: eventNameById.get(r.eventId) || 'Event',
      })),
    });
  });

  // ---------------- MODULES 3-7 & 9: ORG EVENT CRUD ----------------
  router.get('/events', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const events = db.events
      .filter((e) => e.orgId === req.orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ events });
  });

  router.post('/events', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    if (!isNonEmptyString(body.name) || !isNonEmptyString(body.date) || !isNonEmptyString(body.venue)) {
      res.status(400).json({ error: 'Event name, date, and venue/location are required.' });
      return;
    }

    const db = readDb();
    const org = db.organizations.find((o) => o.id === req.orgId);
    const now = new Date().toISOString();

    const maxCapacity = Math.max(1, Number(body.maxCapacity) || 100);
    const requestedTickets: TicketCategory[] = Array.isArray(body.ticketCategories)
      ? body.ticketCategories
          .filter((t: TicketCategory) => isNonEmptyString(t?.name))
          .map((t: TicketCategory) => ({
            id: isNonEmptyString(t.id) ? t.id : `tkt_${crypto.randomBytes(4).toString('hex')}`,
            name: t.name.trim(),
            description: typeof t.description === 'string' ? t.description.trim() : '',
            quantity: Math.max(1, Number(t.quantity) || 50),
            registeredCount: 0,
          }))
      : [
          {
            id: `tkt_${crypto.randomBytes(4).toString('hex')}`,
            name: 'General Admission',
            description: 'Free standard entry pass.',
            quantity: maxCapacity,
            registeredCount: 0,
          },
        ];

    const defaultFields: FormField[] = [
      { id: 'full_name', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
      { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'you@example.com' },
      { id: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 98765 43210' },
    ];

    const defaultLanding: LandingConfig = {
      template: 'editorial-banner',
      headline: body.name.trim(),
      subheadline: typeof body.description === 'string' ? body.description.trim() : '',
      highlights: ['Free Registration', 'Instant Digital Confirmation'],
      accentColor: '#1d4ed8',
      fontStyle: 'modern-sans',
      sections: [
        {
          id: 'sec_about',
          type: 'about',
          title: 'About the Event',
          enabled: true,
          content: typeof body.description === 'string' ? body.description.trim() : '',
          items: [],
        },
        {
          id: 'sec_schedule',
          type: 'schedule',
          title: 'Event Schedule',
          enabled: true,
          content: '',
          items: [],
        },
        {
          id: 'sec_speakers',
          type: 'speakers',
          title: 'Speakers & Guests',
          enabled: false,
          content: '',
          items: [],
        },
        {
          id: 'sec_sponsors',
          type: 'sponsors',
          title: 'Sponsors',
          enabled: false,
          content: '',
          items: [],
        },
        {
          id: 'sec_venue',
          type: 'venue',
          title: 'Venue Details',
          enabled: true,
          content: body.venue.trim(),
          items: [],
        },
        {
          id: 'sec_faqs',
          type: 'faqs',
          title: 'FAQs',
          enabled: false,
          content: '',
          items: [],
        },
        {
          id: 'sec_contact',
          type: 'contact',
          title: 'Contact Information',
          enabled: true,
          content: `Organizer: ${org?.name || 'Event Team'} · ${org?.email || ''}`,
          items: [],
        },
      ],
    };

    const newEvent: EventDoc = {
      id: `evt_${crypto.randomBytes(6).toString('hex')}`,
      orgId: req.orgId!,
      slug: makeUniqueSlug(isNonEmptyString(body.slug) ? body.slug : body.name, db.events),
      status: body.status === 'published' ? 'published' : 'draft',
      name: body.name.trim(),
      description: typeof body.description === 'string' ? body.description.trim() : '',
      category: isNonEmptyString(body.category) ? body.category.trim() : 'General',
      date: body.date.trim(),
      startTime: isNonEmptyString(body.startTime) ? body.startTime.trim() : '10:00',
      endTime: isNonEmptyString(body.endTime) ? body.endTime.trim() : '17:00',
      mode: body.mode === 'online' ? 'online' : 'offline',
      venue: body.venue.trim(),
      organizerName: isNonEmptyString(body.organizerName)
        ? body.organizerName.trim()
        : org?.name || '',
      contactEmail: isNonEmptyString(body.contactEmail)
        ? body.contactEmail.trim()
        : org?.email || '',
      contactPhone: isNonEmptyString(body.contactPhone)
        ? body.contactPhone.trim()
        : org?.phone || '',
      bannerUrl: sanitizeImageUrl(
        body.bannerUrl,
        '/src/assets/images/hero_tech_summit_1797006905042.jpg'
      ),
      logoUrl: sanitizeImageUrl(body.logoUrl, org?.logoUrl || ''),
      maxCapacity,
      regStartDate: isNonEmptyString(body.regStartDate) ? body.regStartDate.trim() : getTodayDateString(),
      regEndDate: isNonEmptyString(body.regEndDate) ? body.regEndDate.trim() : body.date.trim(),
      landingConfig: body.landingConfig ?? defaultLanding,
      formFields: Array.isArray(body.formFields) && body.formFields.length > 0 ? body.formFields : defaultFields,
      ticketCategories: requestedTickets,
      createdAt: now,
      updatedAt: now,
    };

    db.events.push(newEvent);
    writeDb(db);
    res.status(201).json({ event: newEvent });
  });

  router.get('/events/:id', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const event = db.events.find((e) => e.id === req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (event.orgId !== req.orgId) {
      res.status(403).json({ error: 'Access denied: this event belongs to another organization.' });
      return;
    }
    res.json({ event });
  });

  router.put('/events/:id', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const idx = db.events.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    const existing = db.events[idx];
    if (existing.orgId !== req.orgId) {
      res.status(403).json({ error: 'Access denied: this event belongs to another organization.' });
      return;
    }

    const body = req.body ?? {};
    const existingCounts = new Map(
      existing.ticketCategories.map((t) => [t.id, t.registeredCount])
    );

    const updatedTickets: TicketCategory[] = Array.isArray(body.ticketCategories)
      ? body.ticketCategories
          .filter((t: TicketCategory) => isNonEmptyString(t?.name))
          .map((t: TicketCategory) => ({
            id: isNonEmptyString(t.id) ? t.id : `tkt_${crypto.randomBytes(4).toString('hex')}`,
            name: t.name.trim(),
            description: typeof t.description === 'string' ? t.description.trim() : '',
            quantity: Math.max(existingCounts.get(t.id) || 0, Math.max(1, Number(t.quantity) || 1)),
            registeredCount: existingCounts.get(t.id) || 0,
          }))
      : existing.ticketCategories;

    const updated: EventDoc = {
      ...existing,
      name: isNonEmptyString(body.name) ? body.name.trim() : existing.name,
      slug: isNonEmptyString(body.slug)
        ? makeUniqueSlug(body.slug, db.events, existing.id)
        : existing.slug,
      description: typeof body.description === 'string' ? body.description.trim() : existing.description,
      category: isNonEmptyString(body.category) ? body.category.trim() : existing.category,
      date: isNonEmptyString(body.date) ? body.date.trim() : existing.date,
      startTime: isNonEmptyString(body.startTime) ? body.startTime.trim() : existing.startTime,
      endTime: isNonEmptyString(body.endTime) ? body.endTime.trim() : existing.endTime,
      mode: body.mode === 'online' ? 'online' : body.mode === 'offline' ? 'offline' : existing.mode,
      venue: isNonEmptyString(body.venue) ? body.venue.trim() : existing.venue,
      organizerName: typeof body.organizerName === 'string' ? body.organizerName.trim() : existing.organizerName,
      contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail.trim() : existing.contactEmail,
      contactPhone: typeof body.contactPhone === 'string' ? body.contactPhone.trim() : existing.contactPhone,
      bannerUrl:
        body.bannerUrl !== undefined
          ? sanitizeImageUrl(body.bannerUrl, existing.bannerUrl)
          : existing.bannerUrl,
      logoUrl:
        body.logoUrl !== undefined ? sanitizeImageUrl(body.logoUrl, existing.logoUrl) : existing.logoUrl,
      maxCapacity:
        body.maxCapacity !== undefined ? Math.max(1, Number(body.maxCapacity) || 1) : existing.maxCapacity,
      regStartDate: typeof body.regStartDate === 'string' ? body.regStartDate.trim() : existing.regStartDate,
      regEndDate: typeof body.regEndDate === 'string' ? body.regEndDate.trim() : existing.regEndDate,
      status:
        body.status === 'draft' || body.status === 'published' || body.status === 'closed'
          ? body.status
          : existing.status,
      landingConfig: body.landingConfig ?? existing.landingConfig,
      formFields: Array.isArray(body.formFields) ? body.formFields : existing.formFields,
      ticketCategories: updatedTickets,
      updatedAt: new Date().toISOString(),
    };

    db.events[idx] = updated;
    writeDb(db);
    res.json({ event: updated });
  });

  router.patch('/events/:id/status', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const { status } = req.body ?? {};
    const allowed: EventStatus[] = ['draft', 'published', 'closed'];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid status. Must be draft, published, or closed.' });
      return;
    }

    const db = readDb();
    const idx = db.events.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (db.events[idx].orgId !== req.orgId) {
      res.status(403).json({ error: 'Access denied: this event belongs to another organization.' });
      return;
    }

    db.events[idx].status = status;
    db.events[idx].updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({ event: db.events[idx] });
  });

  router.delete('/events/:id', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const event = db.events.find((e) => e.id === req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (event.orgId !== req.orgId) {
      res.status(403).json({ error: 'Access denied: this event belongs to another organization.' });
      return;
    }

    db.events = db.events.filter((e) => e.id !== event.id);
    db.registrations = db.registrations.filter((r) => r.eventId !== event.id);
    writeDb(db);
    res.json({ deleted: true });
  });

  // ---------------- MODULE 9: PARTICIPANT MANAGEMENT & CSV EXPORT ----------------
  router.get('/events/:id/registrations', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const event = db.events.find((e) => e.id === req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (event.orgId !== req.orgId) {
      res.status(403).json({ error: 'Access denied: this event belongs to another organization.' });
      return;
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';

    let items = db.registrations
      .filter((r) => r.eventId === event.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (search) {
      items = items.filter(
        (r) =>
          r.participantName.toLowerCase().includes(search) ||
          r.participantEmail.toLowerCase().includes(search) ||
          r.participantPhone.toLowerCase().includes(search) ||
          r.registrationCode.toLowerCase().includes(search)
      );
    }
    if (category) {
      items = items.filter((r) => r.ticketCategoryId === category);
    }
    if (date) {
      items = items.filter((r) => r.createdAt.slice(0, 10) === date);
    }

    const availability = computeRegistrationAvailability(event);
    res.json({
      event,
      stats: {
        totalRegistrations: availability.totalRegistered,
        remainingSeats: availability.remainingCapacity,
        categories: event.ticketCategories.map((c) => ({
          id: c.id,
          name: c.name,
          quantity: c.quantity,
          registeredCount: c.registeredCount,
          remaining: Math.max(0, c.quantity - c.registeredCount),
        })),
      },
      registrations: items,
    });
  });

  router.get('/events/:id/registrations/export', requireOrgAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const event = db.events.find((e) => e.id === req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (event.orgId !== req.orgId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const rows = db.registrations
      .filter((r) => r.eventId === event.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const headers = [
      'Registration ID',
      'Ticket Category',
      'Participant Name',
      'Email',
      'Phone',
      'Registered At',
      ...event.formFields.map((f) => f.label),
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const reg of rows) {
      const base = [
        reg.registrationCode,
        reg.ticketCategoryName,
        reg.participantName,
        reg.participantEmail,
        reg.participantPhone,
        reg.createdAt,
      ];
      const dynamicCols = event.formFields.map((f) => reg.responses[f.id] ?? '');
      lines.push([...base, ...dynamicCols].map(escapeCsvCell).join(','));
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);
    res.send(lines.join('\n'));
  });

  // ---------------- MODULES 7 & 8: PUBLIC EVENT VIEW & REGISTRATION ----------------
  router.get('/public/events', (_req, res) => {
    const db = readDb();
    const published = db.events
      .filter((e) => e.status === 'published')
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => {
        const org = db.organizations.find((o) => o.id === e.orgId);
        const availability = computeRegistrationAvailability(e);
        return {
          id: e.id,
          slug: e.slug,
          name: e.name,
          description: e.description,
          category: e.category,
          date: e.date,
          startTime: e.startTime,
          endTime: e.endTime,
          mode: e.mode,
          venue: e.venue,
          bannerUrl: e.bannerUrl,
          organizerName: e.organizerName || org?.name || 'Organizer',
          remainingCapacity: availability.remainingCapacity,
          registrationOpen: availability.registrationOpen,
        };
      });

    res.json({ events: published });
  });

  router.get('/public/events/:slug', (req, res) => {
    const db = readDb();
    const event = db.events.find((e) => e.slug === req.params.slug);
    if (!event || event.status === 'draft') {
      res.status(404).json({ error: 'Event not found or not yet published.' });
      return;
    }

    const org = db.organizations.find((o) => o.id === event.orgId);
    const availability = computeRegistrationAvailability(event);

    res.json({
      event: {
        ...event,
        ticketCategories: event.ticketCategories.map((c) => ({
          ...c,
          remaining: Math.max(0, c.quantity - c.registeredCount),
        })),
      },
      organization: org
        ? { name: org.name, logoUrl: org.logoUrl, description: org.description }
        : null,
      availability,
    });
  });

  router.post('/public/events/:slug/register', async (req, res) => {
    const { ticketCategoryId, responses } = req.body ?? {};
    if (!isNonEmptyString(ticketCategoryId)) {
      res.status(400).json({ error: 'Please select a ticket category.' });
      return;
    }

    const db = readDb();
    const eventIdx = db.events.findIndex((e) => e.slug === req.params.slug);
    if (eventIdx === -1) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    const event = db.events[eventIdx];
    const availability = computeRegistrationAvailability(event);
    if (!availability.registrationOpen) {
      res.status(400).json({ error: availability.closedReason || 'Registrations are closed.' });
      return;
    }

    const catIdx = event.ticketCategories.findIndex((c) => c.id === ticketCategoryId);
    if (catIdx === -1) {
      res.status(400).json({ error: 'Selected ticket category does not exist.' });
      return;
    }

    const category = event.ticketCategories[catIdx];
    if (category.registeredCount >= category.quantity) {
      res.status(400).json({ error: `${category.name} tickets are sold out.` });
      return;
    }

    const validation = validateDynamicResponses(event.formFields, responses);
    if (!validation.valid) {
      res.status(400).json({ error: 'Please fix the highlighted fields.', fieldErrors: validation.errors });
      return;
    }

    // Extract standard participant summary columns cleanly from dynamic responses
    const nameField = event.formFields.find(
      (f) => f.id === 'full_name' || f.label.toLowerCase().includes('name')
    );
    const emailField = event.formFields.find((f) => f.type === 'email');
    const phoneField = event.formFields.find((f) => f.type === 'phone');

    const participantName = nameField
      ? String(validation.cleaned[nameField.id] || 'Participant')
      : 'Participant';
    const participantEmail = emailField ? String(validation.cleaned[emailField.id] || '') : '';
    const participantPhone = phoneField ? String(validation.cleaned[phoneField.id] || '') : '';

    const registrationCode = `REG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    let emailDeliveryMode: 'smtp' | 'sandbox-log' = 'sandbox-log';
    if (participantEmail) {
      emailDeliveryMode = await sendRegistrationConfirmationEmail({
        to: participantEmail,
        participantName,
        eventName: event.name,
        eventDate: event.date,
        eventTime: `${event.startTime} – ${event.endTime}`,
        venue: event.venue,
        ticketCategoryName: category.name,
        registrationCode,
      });
    }

    const newRegistration: RegistrationDoc = {
      id: `reg_${crypto.randomBytes(6).toString('hex')}`,
      registrationCode,
      eventId: event.id,
      orgId: event.orgId,
      ticketCategoryId: category.id,
      ticketCategoryName: category.name,
      participantName,
      participantEmail,
      participantPhone,
      responses: validation.cleaned,
      emailDeliveryMode,
      createdAt: new Date().toISOString(),
    };

    // Safely increment seat count and save registration
    db.events[eventIdx].ticketCategories[catIdx].registeredCount += 1;
    db.registrations.push(newRegistration);
    if (participantEmail) {
      db.emailLogs.push({
        id: `eml_${crypto.randomBytes(4).toString('hex')}`,
        to: participantEmail,
        subject: `Registration Confirmed: ${event.name}`,
        registrationCode,
        eventName: event.name,
        mode: emailDeliveryMode,
        sentAt: newRegistration.createdAt,
      });
    }
    writeDb(db);

    res.status(201).json({
      registration: newRegistration,
      eventSummary: {
        name: event.name,
        slug: event.slug,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        venue: event.venue,
        mode: event.mode,
      },
    });
  });

  return router;
}
