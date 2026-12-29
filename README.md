# HelpDesk Lite – IT Support Ticket Tracker

HelpDesk Lite is a responsive IT support ticket management application built with **React**, **Vite**, **Tailwind CSS**, **Lucide Icons**, **Firebase Authentication**, and **Cloud Firestore**.

## Features

- **Separate Employee Portal (`/`) & IT Support Console (`/it`)** — Employees use a standalone, light ticket-submission portal (`/`) with zero admin sidebar or backend navigation. Authorized IT staff sign in separately at `/it` for the full IT Support Console. Verified employees who visit `/it` are blocked both in the UI and by Firestore Security Rules.
- **Direct Email Verification (No On-Screen Codes)** — Users sign in with **Email/Password** (receiving a real Firebase verification link directly in their inbox) or **Google Sign-In**. No employee IDs, IT IDs, or access codes are displayed on the login surface.
- **Role-Based Access Backed by Firestore** — After verifying their email, users are matched against `/itAgents` and `/employeeDirectory`:
  - **IT Agents / Admins** (`/it`) access the full IT Support Dashboard, ticket queue, Employee Directory, and Authorized Emails management. Disabling an IT agent immediately revokes access in Firestore Security Rules.
  - **Employees** (`/`) only see the standalone ticket creation form and their own private tickets.
  - Unregistered or disabled emails are blocked at the gate.
- **Employee Directory & Bulk Import** — IT admins add employees individually or bulk import via pasted text / `.csv` (`Full Name, Department, Work Email` or `Full Name, Work Email`). Work emails are required for inbox verification and deduplicated automatically.
- **Authorized IT Emails** — IT admins authorize colleague IT agent emails and auto-generate `IT-XXX` IDs, toggle active/disabled status, or remove access.
- **IT Support Dashboard** — Live KPI cards, category and priority breakdowns, Recent Tickets table, full ticket queue with search/filter/sort, inline Priority and Status dropdowns, full edit modal, delete confirmation dialog, CSV export, and explicit **Load Sample Data** seeding (IT admins only).
- **Responsive Layout** — Standalone top-bar portal for employees; dark navy sidebar with mobile drawer navigation for IT staff.

## Firebase Setup

- **Firebase Project ID**: `tidal-canto-nn72p`
- **Firestore Database ID**: `ai-studio-helpdeskliteitsu-300b2c56-7893-4a49-955a-b6b682a4a48f`
- **Bootstrapped IT Admin Email**: `israeloladapo3@gmail.com`

### Enable Email/Password Sign-In
Google Sign-In is pre-enabled. To allow Email/Password sign-up and inbox verification links:

1. Open the [Firebase Console](https://console.firebase.google.com/) and select project **`tidal-canto-nn72p`**.
2. Go to **Authentication** → **Sign-in method**.
3. Click **Email/Password**, toggle **Enable**, and click **Save**.

### Firestore Collections

| Collection | Purpose |
| --- | --- |
| `/employeeDirectory/{employeeId}` | Authorized employee records (matched by lowercase `email`) |
| `/itAgents/{agentId}` | Authorized IT support agent records (matched by lowercase `email`) |
| `/admins/{uid}` | Active IT admin membership claims linked to verified Auth UIDs |
| `/tickets/{ticketId}` | Support tickets isolated per `requesterEmail` for employees |

## Project Folder Structure

```text
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── eslint.config.mjs
├── security_spec.md
├── Dockerfile
├── nginx.conf
├── README.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── index.css
    ├── firebase.ts
    ├── App.tsx
    ├── services/
    │   └── firestoreService.ts
    ├── types/
    │   └── ticket.ts
    ├── data/
    │   ├── sampleEmployees.ts
    │   ├── sampleITAgents.ts
    │   └── sampleTickets.ts
    ├── utils/
    │   └── storage.ts
    └── components/
        ├── EmailAuthScreen.tsx
        ├── ErrorBoundary.tsx
        ├── EmployeePortal.tsx
        ├── EmployeesView.tsx
        ├── ITAgentsView.tsx
        ├── Sidebar.tsx
        ├── TopBar.tsx
        ├── StatCards.tsx
        ├── CategoryBreakdown.tsx
        ├── TicketTable.tsx
        ├── TicketBadges.tsx
        ├── TicketModal.tsx
        ├── DeleteConfirmModal.tsx
        ├── CategoriesView.tsx
        ├── EmptyState.tsx
        └── Toast.tsx
```

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build for Production

```bash
npm run build
npm run preview
```

## Security Note

Security rules are defined in `firestore.rules` and linted with `@firebase/eslint-plugin-security-rules`. Review and tighten them to match your organization's policies before sharing the application broadly.
