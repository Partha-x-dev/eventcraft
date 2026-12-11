# EventCraft — Event Management & Registration Platform

EventCraft is a full-stack web application where organizations sign up, create events, customize public landing pages with reorderable sections, build dynamic registration forms, manage free ticket categories, publish shareable event URLs (`/event/<slug>`), collect registrations, and export attendee lists to CSV.

---

## Tech Stack & Why These Choices

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 — simple functional components, zero unnecessary state libraries, and fast Vite builds.
- **Backend**: Express + TypeScript (`server.ts` & `server/`) — keeps API routing, JWT authentication, and server-side validation in clear, modular files that are easy to walk through line-by-line.
- **Document Storage (`data/db.json`)**: Structured as NoSQL-style document collections (`organizations`, `events`, `registrations`, `emailLogs`), matching MongoDB's document model.
  - **Why Document/NoSQL Modeling Fits This App**: Every event can have a completely different set of landing page sections (`landingConfig.sections`), a custom list of registration form fields (`formFields`), and dynamic participant answers (`responses`). Storing those directly inside JSON documents avoids complex SQL join tables and schema migrations whenever an organizer adds or reorders fields.
- **Email**: Nodemailer (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` via `.env`), with a clean local sandbox log fallback when SMTP credentials are not configured.

---

## Project Structure

```text
├── server.ts                  # Express + Vite server entry point (port 3000)
├── server/
│   ├── auth.ts                # Password hashing (crypto.scrypt) & HMAC-SHA256 JWT helpers
│   ├── db.ts                  # Document collections store (data/db.json) + demo seed data
│   ├── email.ts               # Nodemailer confirmation email + sandbox fallback
│   ├── routes.ts              # REST API routes with server-side organization isolation
│   ├── types.ts               # Shared backend TypeScript interfaces
│   └── validation.ts          # Dynamic form validation, safe URL check & CSV escaping
├── src/
│   ├── App.tsx                # SPA router and in-memory auth state
│   ├── api.ts                 # Fetch wrapper & image upload helper
│   ├── types.ts               # Frontend TypeScript interfaces
│   ├── components/
│   │   ├── Navbar.tsx         # Top navigation bar
│   │   └── LandingPreview.tsx # Shared renderer for live preview & public event pages
│   └── pages/
│       ├── HomePage.tsx       # Explore published events & platform entry
│       ├── AuthPages.tsx      # Organization Sign Up & Login
│       ├── DashboardPage.tsx  # Org KPIs, upcoming/past events & recent registrations
│       ├── EventWizardPage.tsx# 4-step creator: Details, Page Builder, Form Builder, Tickets
│       ├── EventManagePage.tsx# Per-event stats, participant search/filter & CSV export
│       └── PublicEventPage.tsx# Public landing page, ticket selector & confirmation receipt
└── .env.example               # Environment variable template
```

---

## Database Collections Schema

1. **`organizations`**
   - `id`, `name`, `email` (unique), `phone`, `passwordHash` (`salt:scryptHash`), `logoUrl`, `description`, `createdAt`
2. **`events`**
   - `id`, `orgId` (owner reference), `slug` (unique public URL slug), `status` (`draft | published | closed`)
   - Core metadata: `name`, `description`, `category`, `date`, `startTime`, `endTime`, `mode`, `venue`, `organizerName`, `contactEmail`, `contactPhone`, `bannerUrl`, `logoUrl`
   - Capacity & window: `maxCapacity`, `regStartDate`, `regEndDate`
   - Embedded `landingConfig`: `template`, `headline`, `subheadline`, `highlights[]`, `accentColor`, `fontStyle`, `sections[]`
   - Embedded `formFields[]`: `id`, `label`, `type`, `required`, `placeholder`, `options[]`
   - Embedded `ticketCategories[]`: `id`, `name`, `description`, `quantity`, `registeredCount`
3. **`registrations`**
   - `id`, `registrationCode` (`REG-XXXXXX`), `eventId`, `orgId`, `ticketCategoryId`, `ticketCategoryName`, `participantName`, `participantEmail`, `participantPhone`, `responses` (key-value map of dynamic answers), `emailDeliveryMode`, `createdAt`
4. **`emailLogs`**
   - `id`, `to`, `subject`, `registrationCode`, `eventName`, `mode`, `sentAt`

---

## Local Setup Steps

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables (optional for SMTP)**
   ```bash
   cp .env.example .env
   ```
   Leave `SMTP_*` empty to use the built-in local email sandbox log, or add your Gmail/Mailtrap/Resend SMTP credentials.
3. **Start the full-stack server**
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.
4. **Build for production**
   ```bash
   npm run build
   npm start
   ```

---

## Test Credentials (Pre-Seeded Demo Organization)

- **Email**: `demo@horizonevents.com`
- **Password**: `DemoPass123!`
- **Pre-seeded Public Event**: `/event/techfest-2027`

*(You can also click "Sign In with Demo Organization" directly on the Login page or create a brand-new organization account.)*

---

## Features Completed (Core Modules 1–9)

- **Module 1 (Organization Auth & Isolation)**: Sign-up, login, logout, hashed passwords (`scrypt`), JWT bearer auth, and strict `event.orgId === req.orgId` server-side enforcement on every protected endpoint.
- **Module 2 (Organization Dashboard)**: Total events, published events, total registrations, upcoming vs. past event tabs, recent registrations table, and quick create action.
- **Module 3 (Event Creation)**: Event details, online/offline mode, organizer/contact info, and local image upload (`/api/upload` -> `/uploads/`).
- **Module 4 (Landing Page Builder)**: 2 selectable layouts (`Editorial Full Banner` and `Split Showcase`), editable hero copy & highlights, accent color picker, font toggle, add/remove/toggle/reorder sections (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`) with Up/Down buttons, and full Live Preview.
- **Module 5 (Dynamic Registration Form Builder)**: Add/remove custom fields across 9 field types (`text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), required/optional toggles, custom options, and client + server validation.
- **Module 6 (Ticket Categories & Capacity)**: Multiple free ticket tiers, per-category limits, event max capacity, registration start/end dates, live remaining seat counts, and automatic closing when full or past end date.
- **Module 7 (Publishing & Public Link)**: Unique readable `/event/<slug>` URLs, publish/unpublish/close actions, and login-free public viewing and registration.
- **Module 8 (Participant Registration)**: Saves dynamic answers, safely increments seat counts, generates unique `REG-XXXXXX` ID, shows printable confirmation receipt, and sends email via Nodemailer or sandbox log.
- **Module 9 (Event Management Dashboard)**: Per-event stats, category seat breakdown, search by name/email/phone/ID, filter by ticket category & date, full response inspection, CSV export (with formula-injection escaping), and delete event.

## Features Skipped & Assumptions

- **Skipped Bonus Items**: Platform-wide super-admin panel (Module 10), QR code image generation, drag-and-drop section sorting (replaced with clean Up/Down controls), and registration-over-time charts were skipped to keep the core codebase small, reliable, and easy to explain.
- **Assumptions**:
  - All registrations are free (no payment gateway required).
  - Auth tokens are held in React memory (`Authorization: Bearer`) to avoid storing sensitive tokens in `localStorage`.
  - When SMTP credentials are not configured in `.env`, confirmation emails are logged cleanly to `emailLogs` and server output so visitor registration never fails during local evaluation.
