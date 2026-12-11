# EventCraft — Event Management & Registration Platform

**Live Deployment:** [https://eventcraft-9dml.onrender.com](https://eventcraft-9dml.onrender.com)  
**Sample Public Event Page:** [https://eventcraft-9dml.onrender.com/event/techfest-2027](https://eventcraft-9dml.onrender.com/event/techfest-2027)  
**GitHub Repository:** [https://github.com/Partha-x-dev/eventcraft](https://github.com/Partha-x-dev/eventcraft)

*(Note: Because the app runs on Render's free tier, the first load after 15 minutes of inactivity may take ~30–50 seconds to wake up.)*

---

## 1. Project Overview & Tech Stack

EventCraft is a full-stack web application where organizations sign up, create events, design custom event landing pages without writing code, configure dynamic registration forms, manage free ticket categories with capacity limits, publish shareable `/event/<slug>` links, collect visitor registrations, and export attendee rosters to CSV.

### Tech Stack & Reasons for Choices
- **Frontend — React 19 + TypeScript + Tailwind CSS v4 (Vite):** Component-based UI with strict TypeScript interfaces (`src/types.ts`) and utility-first styling so dashboards, builders, and public event pages stay responsive across mobile, tablet, and desktop.
- **Backend — Node.js + Express + TypeScript (`server.ts`, `server/`):** Lightweight, easy-to-follow REST API architecture where both the API (`/api/*`) and the React frontend are served from a single server—simplifying deployment and avoiding cross-origin (CORS) issues.
- **Database — JSON Document Store (`data/db.json`) Modeled as NoSQL Collections:** Stores `organizations`, `events`, `registrations`, and `emailLogs` as structured JSON documents.
  - **Why NoSQL / Document Modeling Fits Here:** Each event has variable landing page sections (`landingConfig.sections`), a custom list of dynamic registration fields (`formFields`), and dynamic participant answers (`responses`). A document schema handles nested and evolving event layouts cleanly without rigid join tables or migrations, and maps 1:1 to MongoDB collections.
- **Authentication & Security:** Salted `crypto.scrypt` password hashing, HMAC-SHA256 JWT bearer tokens (`Authorization: Bearer`), and server-side ownership checks (`event.orgId === req.orgId`) on every protected route.
- **Email — Nodemailer:** Supports real SMTP (e.g., Gmail SMTP) via `.env` variables, with an automatic local sandbox log fallback when SMTP credentials are omitted.

---

## 2. Database Schema & ER Diagram

```text
+-----------------------+          +----------------------------------+
|    organizations      |          |             events               |
+-----------------------+          +----------------------------------+
| PK id                 | 1      * | PK id                            |
|    name               |--------->| FK orgId                         |
|    email (unique)     |          |    slug (unique public URL)      |
|    phone              |          |    status (draft|published|closed)|
|    passwordHash       |          |    name, description, category   |
|    logoUrl            |          |    date, startTime, endTime      |
|    description        |          |    mode, venue, organizerName    |
|    createdAt          |          |    maxCapacity, regStart/EndDate |
+-----------------------+          |    landingConfig (embedded JSON) |
                                   |    formFields[] (embedded JSON)  |
                                   |    ticketCategories[] (embedded) |
                                   +----------------------------------+
                                                    | 1
                                                    |
                                                    v *
+-----------------------+          +----------------------------------+
|      emailLogs        |          |          registrations           |
+-----------------------+          +----------------------------------+
| PK id                 |          | PK id                            |
|    to                 |          |    registrationCode (REG-XXXXXX) |
|    subject            |          | FK eventId                       |
|    registrationCode   |          | FK orgId                         |
|    eventName          |          | FK ticketCategoryId              |
|    mode               |          |    ticketCategoryName            |
|    sentAt             |          |    participantName/Email/Phone   |
+-----------------------+          |    responses (dynamic key-value) |
                                   |    createdAt                     |
                                   +----------------------------------+