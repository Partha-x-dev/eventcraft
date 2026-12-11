import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { hashPassword } from './auth.ts';
import type { DatabaseSchema, EventDoc, OrganizationDoc, RegistrationDoc } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createSeedDatabase(): DatabaseSchema {
  const demoOrgId = 'org_horizon_demo';
  const now = new Date().toISOString();

  const demoOrg: OrganizationDoc = {
    id: demoOrgId,
    name: 'Horizon Events Collective',
    email: 'demo@horizonevents.com',
    phone: '+91 98765 43210',
    passwordHash: hashPassword('DemoPass123!'),
    logoUrl: '/src/assets/images/logo_horizon_events_1797006904513.jpg',
    description:
      'Independent developer conferences, campus hackathons, and design workshops across India.',
    createdAt: now,
  };

  const event1: EventDoc = {
    id: 'evt_techfest_2027',
    orgId: demoOrgId,
    slug: 'techfest-2027',
    status: 'published',
    name: 'TechFest 2027: Systems & Product Summit',
    description:
      'A one-day engineering and product conference bringing together student builders, systems engineers, and startup founders for practical talks and live demos.',
    category: 'Technology',
    date: '2027-04-15',
    startTime: '09:30',
    endTime: '17:30',
    mode: 'offline',
    venue: 'Main Auditorium, Chitkara Innovation Campus, Chandigarh',
    organizerName: 'Horizon Events Collective',
    contactEmail: 'team@horizonevents.com',
    contactPhone: '+91 98765 43210',
    bannerUrl: '/src/assets/images/hero_tech_summit_1797006905042.jpg',
    logoUrl: '/src/assets/images/logo_horizon_events_1797006904513.jpg',
    maxCapacity: 250,
    regStartDate: '2026-12-01',
    regEndDate: '2027-04-14',
    landingConfig: {
      template: 'editorial-banner',
      headline: 'Build Reliable Systems That Scale.',
      subheadline:
        'Join 250 engineers, designers, and student founders for full-day technical sessions, hands-on architecture reviews, and open networking.',
      highlights: [
        '6 Practical Engineering Talks',
        'Live Architecture Critique Desk',
        'Free Lunch & Verified Attendance Pass',
      ],
      accentColor: '#1d4ed8',
      fontStyle: 'modern-sans',
      sections: [
        {
          id: 'sec_about',
          type: 'about',
          title: 'About the Event',
          enabled: true,
          content:
            'TechFest 2027 focuses on practical full-stack engineering, database design, and product craft. Instead of surface-level keynotes, every session walks through real trade-offs, production failures, and measurable results.',
          items: [],
        },
        {
          id: 'sec_schedule',
          type: 'schedule',
          title: 'Event Schedule',
          enabled: true,
          content: 'Check-in opens at 08:45 AM with coffee and badge pickup.',
          items: [
            {
              title: 'Opening Keynote: Designing Data Models That Last',
              subtitle: 'Ananya Sharma · Principal Architect',
              meta: '09:30 – 10:30',
              description: 'Relational vs. document schemas with real migration lessons.',
            },
            {
              title: 'Zero-Downtime APIs with Fast & Simple Tooling',
              subtitle: 'Rohan Verma · Staff Backend Engineer',
              meta: '11:00 – 12:15',
              description: 'How small teams keep latency low and deployments predictable.',
            },
            {
              title: 'Builder Showcase & Networking Lunch',
              subtitle: 'Main Atrium',
              meta: '12:30 – 14:00',
              description: 'Meet speakers, student teams, and hiring engineers.',
            },
          ],
        },
        {
          id: 'sec_speakers',
          type: 'speakers',
          title: 'Speakers & Guests',
          enabled: true,
          content: 'Practitioners sharing hands-on engineering and product lessons.',
          items: [
            {
              title: 'Ananya Sharma',
              subtitle: 'Principal Architect, CloudScale Systems',
              meta: 'Keynote Speaker',
              description: '12 years building distributed databases and developer platforms.',
            },
            {
              title: 'Rohan Verma',
              subtitle: 'Staff Engineer, FinStack Labs',
              meta: 'Backend Track',
              description: 'Specializes in high-throughput APIs and clean authentication flows.',
            },
            {
              title: 'Meera Nair',
              subtitle: 'Design Lead, Studio Grid',
              meta: 'Product Track',
              description: 'Leads design systems and accessibility audits for B2B products.',
            },
          ],
        },
        {
          id: 'sec_sponsors',
          type: 'sponsors',
          title: 'Sponsors & Partners',
          enabled: true,
          content: 'Supported by engineering-first teams and campus communities.',
          items: [
            { title: 'CloudScale Systems', subtitle: 'Presenting Partner' },
            { title: 'FinStack Labs', subtitle: 'Track Sponsor' },
            { title: 'Campus Dev Guild', subtitle: 'Community Partner' },
          ],
        },
        {
          id: 'sec_venue',
          type: 'venue',
          title: 'Venue Details',
          enabled: true,
          content:
            'Main Auditorium, Chitkara Innovation Campus, Chandigarh. Free parking is available at Gate 2; bring a valid photo ID or college ID for campus entry.',
          items: [],
        },
        {
          id: 'sec_faqs',
          type: 'faqs',
          title: 'Frequently Asked Questions',
          enabled: true,
          content: '',
          items: [
            {
              title: 'Is registration completely free?',
              description: 'Yes. All ticket categories are 100% free with advance registration.',
            },
            {
              title: 'Can students from any college attend?',
              description: 'Yes, select the Student Pass category and enter your college name.',
            },
          ],
        },
        {
          id: 'sec_contact',
          type: 'contact',
          title: 'Contact Information',
          enabled: true,
          content:
            'Questions about accessibility, group passes, or speaker slots? Reach us at team@horizonevents.com or +91 98765 43210.',
          items: [],
        },
      ],
    },
    formFields: [
      {
        id: 'full_name',
        label: 'Full Name',
        type: 'text',
        required: true,
        placeholder: 'Enter your full name',
      },
      {
        id: 'email',
        label: 'Email Address',
        type: 'email',
        required: true,
        placeholder: 'you@example.com',
      },
      {
        id: 'phone',
        label: 'Phone Number',
        type: 'phone',
        required: true,
        placeholder: '+91 98765 43210',
      },
      {
        id: 'organization_or_college',
        label: 'College / Company',
        type: 'text',
        required: true,
        placeholder: 'University or company name',
      },
      {
        id: 'experience_level',
        label: 'Track Interest',
        type: 'dropdown',
        required: true,
        options: ['Backend & Systems', 'Frontend & Design', 'AI & Data', 'Student Builder'],
      },
      {
        id: 'tshirt_size',
        label: 'Badge / Kit Preference',
        type: 'radio',
        required: false,
        options: ['Standard Pass', 'Workshop Kit'],
      },
      {
        id: 'agree_updates',
        label: 'Send me schedule updates before the event',
        type: 'checkbox',
        required: false,
      },
    ],
    ticketCategories: [
      {
        id: 'tkt_student',
        name: 'Student Pass',
        description: 'Free admission for college and university students with valid ID.',
        quantity: 120,
        registeredCount: 2,
      },
      {
        id: 'tkt_general',
        name: 'General Admission',
        description: 'Open pass for working professionals, founders, and community members.',
        quantity: 100,
        registeredCount: 1,
      },
      {
        id: 'tkt_vip',
        name: 'VIP / Speaker Guest',
        description: 'Priority seating and speaker lounge access.',
        quantity: 30,
        registeredCount: 0,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const event2: EventDoc = {
    id: 'evt_design_workshop_2027',
    orgId: demoOrgId,
    slug: 'product-design-studio-2027',
    status: 'draft',
    name: 'Product Design & Prototyping Studio',
    description:
      'Hands-on weekend workshop covering UI hierarchy, responsive grids, and rapid user testing.',
    category: 'Design',
    date: '2027-05-20',
    startTime: '10:00',
    endTime: '16:00',
    mode: 'online',
    venue: 'Live Zoom Workshop Room (Link sent 24h prior)',
    organizerName: 'Horizon Events Collective',
    contactEmail: 'design@horizonevents.com',
    contactPhone: '+91 98765 43210',
    bannerUrl: '/src/assets/images/hero_design_workshop_1797006904099.jpg',
    logoUrl: '/src/assets/images/logo_horizon_events_1797006904513.jpg',
    maxCapacity: 80,
    regStartDate: '2026-12-01',
    regEndDate: '2027-05-19',
    landingConfig: {
      template: 'split-showcase',
      headline: 'Design Clear Interfaces from First Principles.',
      subheadline:
        'A focused 6-hour online studio for developers and early-career product designers.',
      highlights: ['Live Critique Exercises', 'Figma-to-Code Checklist', 'Small 80-Seat Cohort'],
      accentColor: '#0f766e',
      fontStyle: 'modern-sans',
      sections: [
        {
          id: 'sec_about_2',
          type: 'about',
          title: 'About the Workshop',
          enabled: true,
          content:
            'Learn how to structure dashboards, landing pages, and forms without clutter.',
          items: [],
        },
        {
          id: 'sec_contact_2',
          type: 'contact',
          title: 'Contact Information',
          enabled: true,
          content: 'Reach the workshop coordinators at design@horizonevents.com.',
          items: [],
        },
      ],
    },
    formFields: [
      { id: 'full_name', label: 'Full Name', type: 'text', required: true, placeholder: 'Your name' },
      { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'you@example.com' },
      { id: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 98765 43210' },
    ],
    ticketCategories: [
      {
        id: 'tkt_workshop',
        name: 'Workshop Seat',
        description: 'Full live session access and workbook templates.',
        quantity: 80,
        registeredCount: 0,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const sampleRegistrations: RegistrationDoc[] = [
    {
      id: 'reg_1001',
      registrationCode: 'REG-270401',
      eventId: event1.id,
      orgId: demoOrgId,
      ticketCategoryId: 'tkt_student',
      ticketCategoryName: 'Student Pass',
      participantName: 'Aarav Mehta',
      participantEmail: 'aarav.mehta@university.edu',
      participantPhone: '+91 98111 22334',
      responses: {
        full_name: 'Aarav Mehta',
        email: 'aarav.mehta@university.edu',
        phone: '+91 98111 22334',
        organization_or_college: 'Chitkara University',
        experience_level: 'Backend & Systems',
        tshirt_size: 'Standard Pass',
        agree_updates: true,
      },
      emailDeliveryMode: 'sandbox-log',
      createdAt: '2026-12-09T10:15:00.000Z',
    },
    {
      id: 'reg_1002',
      registrationCode: 'REG-270402',
      eventId: event1.id,
      orgId: demoOrgId,
      ticketCategoryId: 'tkt_student',
      ticketCategoryName: 'Student Pass',
      participantName: 'Priya Kulkarni',
      participantEmail: 'priya.k@college.ac.in',
      participantPhone: '+91 98222 33445',
      responses: {
        full_name: 'Priya Kulkarni',
        email: 'priya.k@college.ac.in',
        phone: '+91 98222 33445',
        organization_or_college: 'PEC Chandigarh',
        experience_level: 'Frontend & Design',
        tshirt_size: 'Workshop Kit',
        agree_updates: true,
      },
      emailDeliveryMode: 'sandbox-log',
      createdAt: '2026-12-10T14:20:00.000Z',
    },
    {
      id: 'reg_1003',
      registrationCode: 'REG-270403',
      eventId: event1.id,
      orgId: demoOrgId,
      ticketCategoryId: 'tkt_general',
      ticketCategoryName: 'General Admission',
      participantName: 'Kabir Malhotra',
      participantEmail: 'kabir@finstack.io',
      participantPhone: '+91 99000 11223',
      responses: {
        full_name: 'Kabir Malhotra',
        email: 'kabir@finstack.io',
        phone: '+91 99000 11223',
        organization_or_college: 'FinStack Labs',
        experience_level: 'Backend & Systems',
        tshirt_size: 'Standard Pass',
        agree_updates: false,
      },
      emailDeliveryMode: 'sandbox-log',
      createdAt: '2026-12-11T06:45:00.000Z',
    },
  ];

  return {
    organizations: [demoOrg],
    events: [event1, event2],
    registrations: sampleRegistrations,
    emailLogs: [],
  };
}

export function readDb(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createSeedDatabase();
    writeDb(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

export function writeDb(data: DatabaseSchema): void {
  ensureDataDir();
  const tempPath = path.join(DATA_DIR, `db.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_FILE);
}
