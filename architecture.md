# Red Drop Frontend — Architecture

This document explains how the Red Drop frontend (`red-drop-frontend`) is put
together, how it fits into the wider platform, and where new code should go.
For product requirements and the design system, see `PROJECT_BRIEF.md`. For
the visual source of truth, see `design-reference/`.

> **Status legend** — ✅ built · 🟡 placeholder / partial · ⏳ planned (not started)

---

## 1. The big picture

Red Drop replaces informal Facebook posts for finding urgent blood donors in
Cambodia. It is a **polyrepo** project under the `red-drop` GitHub org:

| Repo | Owner | Responsibility |
|---|---|---|
| `red-drop-frontend` (this repo) | Mary | Responsive web app (React) |
| `red-drop-backend` | Panha | REST API, auth, database, Socket.IO, Telegram bot |
| `red-drop-ml` | Naza | Dropped — the professor removed the ML scope |

### System diagram

```mermaid
flowchart LR
    subgraph Browser
        FE["React app<br/>(this repo)"]
    end

    subgraph Server["red-drop-backend (Node.js + Express)"]
        API["REST API"]
        WS["Socket.IO"]
        BOT["Telegram bot"]
    end

    DB[("PostgreSQL")]
    TG["Telegram<br/>(donors' phones)"]
    MAP["Map tiles<br/>(Leaflet, later)"]

    FE -- "HTTP / JSON" --> API
    FE <-- "live updates" --> WS
    API --> DB
    API --> BOT
    BOT -- "urgent request alerts" --> TG
    FE -. "tiles" .-> MAP
```

Only the **React app** exists today. It runs entirely on **mock data** held in
Zustand stores, so the UI can be built before the backend is ready. Everything
to the right of the browser is ⏳ planned.

### The core flow: an urgent blood request

This is the main job the whole system does. There is **no ML model**. Donor
matching is a plain filtered query.

```mermaid
sequenceDiagram
    participant R as Requester (web)
    participant API as Backend API
    participant A as Admin
    participant DB as PostgreSQL
    participant T as Telegram bot
    participant D as Matching donors

    R->>API: Create request (blood type, urgency, units, hospital, doc?)
    alt Requester is verified org staff
        API->>DB: save as "verified"
    else Anyone else
        API->>DB: save as "pending_review" (document required)
        A->>API: Approve request
        API->>DB: mark "verified"
    end
    API->>DB: find donors WHERE blood type matches<br/>AND nearby AND available_to_donate
    API->>T: send alert to each matched donor
    T->>D: Telegram message
    API-->>R: live status updates (Socket.IO)
```

A request moves through these statuses. They match the 5-dot timeline on the
Request details screen (`RequestStatus.html`):

```
pending_review ──► verified ──► responding ──► fulfilled
 (In review)       (Verified)   (Responding)   (Fulfilled)
```

Verified org staff skip `pending_review` and start at `verified`.

---

## 2. Frontend tech stack

| Concern | Choice | Why |
|---|---|---|
| Build tool | **Vite 8** | Fast dev server, simple config |
| UI | **React 19** + **TypeScript** | Types catch data-model mistakes early (roles, statuses, blood types) |
| Routing | **react-router-dom 7** | URL-based screens, nested layouts |
| State | **Zustand 5** | Small global stores with no boilerplate or providers |
| Styling | **Tailwind CSS 4** | Design tokens become utility classes, so screens match the reference markup closely |
| Fonts | Sora (headings/numbers), Manrope (body) | Google Fonts, loaded in `index.html` |
| Maps | Leaflet ⏳ | The current designs use a stylized placeholder map |
| Real-time | socket.io-client ⏳ | Not installed yet |

---

## 3. Folder structure

```
bloodFrontend/
├── index.html               # HTML shell: fonts, favicon, <div id="root">
├── vite.config.ts           # React + Tailwind Vite plugins
├── public/
│   └── logo.svg             # Placeholder logo (swap for the real asset)
├── design-reference/        # Static HTML screens from the prototype (read-only reference)
├── PROJECT_BRIEF.md         # Product brief & design system
└── src/
    ├── main.tsx             # Entry: mounts <App/> inside <BrowserRouter>
    ├── App.tsx              # Route table
    ├── index.css            # Tailwind import + design tokens (@theme) + base styles
    ├── types.ts             # Domain model (User, DonorProfile, BloodRequest, …)
    │
    ├── pages/               # One file per screen (route target)
    │   ├── Home.tsx             ✅
    │   └── PlaceholderPage.tsx  🟡 stand-in for screens not yet ported
    │
    ├── components/
    │   ├── layout/          # App chrome
    │   │   ├── AppLayout.tsx    # Header + <Outlet/> for primary screens
    │   │   └── AppHeader.tsx    # Logo, hamburger, right drawer, inline nav ≥860px
    │   ├── ui/              # Generic, reusable design-system pieces
    │   │   ├── Card.tsx
    │   │   ├── Toggle.tsx
    │   │   ├── UrgencyBadge.tsx
    │   │   └── BloodTypeAvatar.tsx
    │   ├── requests/        # Feature components for blood requests
    │   │   └── RequestListItem.tsx
    │   └── icons.tsx        # SVG stroke icons taken from the reference files
    │
    ├── stores/              # Zustand global state
    │   ├── authStore.ts     # Signed-in user + memberships
    │   ├── donorStore.ts    # Optional donor profile
    │   └── requestStore.ts  # Blood requests + creation rule
    │
    ├── mocks/
    │   └── data.ts          # Mock user, donor profile, requests (from the designs)
    │
    └── lib/
        └── format.ts        # cn(), timeAgo(), formatDistance()
```

### Layer rules

The code is layered so each folder only depends on the ones below it:

```
pages  ──►  components  ──►  lib / types
  │              │
  └──►  stores  ─┴──►  mocks (today) / api (later)
```

- **`pages/`** put a screen together. They read from stores and pass plain
  data down to components.
- **`components/ui/`** know nothing about the domain beyond simple props.
  They never read stores. This keeps them reusable on any screen.
- **`components/requests/`** (and future feature folders such as `donors/` and
  `organizations/`) are domain-aware and receive domain objects like
  `BloodRequest` as props. They still don't read stores directly.
- **`stores/`** are the only place that holds shared state and enforces
  business rules.
- **`types.ts`** is the shared vocabulary that every layer imports.

---

## 4. Application boot & routing

### Boot sequence

```
index.html
  └─ src/main.tsx
       ├─ imports index.css        (Tailwind + tokens)
       └─ <StrictMode>
            └─ <BrowserRouter>
                 └─ <App/>         (route table)
```

### Route table (`src/App.tsx`)

Routes fall into two groups based on the design pattern each screen uses:

**A. Primary screens:** wrapped in `<AppLayout/>`, so they get the shared
header and drawer nav.

| Route | Screen | Reference | Status |
|---|---|---|---|
| `/` | Home | `Main.html`, `Main-Desktop.html` | ✅ |
| `/requests` | Requests feed (list + map) | `Requests.html`, `Requests-Desktop.html` | 🟡 |
| `/profile` | Profile | `Profile.html` | 🟡 |

**B. Sub-screens:** no header. They get a round back button, as in the
reference files.

| Route | Screen | Reference | Status |
|---|---|---|---|
| `/requests/new` | Request blood | `Request.html` | 🟡 |
| `/requests/:id` | Request details + timeline | `RequestStatus.html` | 🟡 |
| `/profile/organization` | Organization membership | `Organization.html` | 🟡 |
| `/blood-banks` | Blood bank locator | `BloodBanks.html` | 🟡 |
| `/signup` | Sign up (step 1/3) | `Signup.html` | 🟡 |
| `/onboarding/role` | Choose role (step 2/3) | `ChooseRole.html` | 🟡 |
| `/onboarding/donor` | Donor setup (step 3/3) | `DonorSetup.html` | 🟡 |
| `/onboarding/organization` | Org setup (step 3/3) | `OrgSetup.html` | 🟡 |
| `/onboarding/organization/join` | Join-org request form | `JoinOrgRequest.html` | 🟡 |
| `*` | Not found | — | 🟡 |

Onboarding flow:

```
/signup ──► /onboarding/role ─┬─► /onboarding/donor ──────────────────────────────► /
                              └─► /onboarding/organization
                                        └─► /onboarding/organization/join ────────► /
```

Route protection (redirecting signed-out users to `/signup`, or blocking
non-admins from future admin screens) is ⏳ not built yet. It will be a small
wrapper route that reads `useAuthStore`.

---

## 5. Navigation: `AppHeader`

`src/components/layout/AppHeader.tsx` implements the brief's navigation
pattern. It deliberately avoids a bottom tab bar because this is a responsive
web app, not a native app.

| Viewport | Behaviour |
|---|---|
| **< 860px** | Header shows logo + hamburger. Tapping the hamburger slides a drawer in from the **right** over a dimmed backdrop. It closes on backdrop tap, the X button, a nav-link tap, or the Esc key. |
| **≥ 860px** | The hamburger and drawer are hidden (`nav:hidden`). Links show inline in the header (`hidden nav:flex`). The header container widens from 480px to 1100px. |

Implementation notes:

- The prototype used a hidden checkbox + CSS. Here it is **React state**
  (`const [open, setOpen] = useState(false)`).
- The inline nav and the drawer are **two separate elements**, not one element
  restyled by media query. This lets the closed drawer be marked `inert`, so
  keyboard users can't tab into off-screen links, and it keeps each version's
  markup simple.
- Active links use `NavLink`, styled brand red + semibold, matching the
  reference.

---

## 6. State management (Zustand)

There are three stores, one per domain area. Each is a React hook created with
`create()`.

```
┌──────────────┐   ┌───────────────┐   ┌────────────────┐
│  authStore   │   │  donorStore   │   │  requestStore  │
│──────────────│   │───────────────│   │────────────────│
│ user         │   │ profile|null  │   │ requests[]     │
│ setUser()    │   │ setProfile()  │   │ createRequest()│
│ logout()     │   │ setAvailable()│   │                │
└──────┬───────┘   └───────┬───────┘   └───────┬────────┘
       │ helper:           │                   │
       │ isVerifiedOrgStaff(user)              │
       ▼                   ▼                   ▼
                  pages (e.g. Home.tsx)
```

### Why three stores and not one?

The brief says one account can be a **donor, org staff, both, or neither**.
Keeping the donor profile in its own store, where `null` means "not a donor",
makes that explicit. A screen never has to guess an account "type"; it only
checks whether the data it needs exists.

### Reading from stores

Components subscribe with **selectors**, so they only re-render when that
slice changes:

```ts
const donor = useDonorStore((s) => s.profile)
const setAvailable = useDonorStore((s) => s.setAvailable)
```

Avoid `useDonorStore()` with no selector, because it re-renders on every change.

### Data flow (one direction)

```
mocks/data.ts ──► store initial state ──► selector in page ──► props ──► ui components
                        ▲                                               │
                        └──────────── store action (e.g. setAvailable) ◄┘ (user event)
```

Example: the "Available to donate" toggle on Home calls
`donorStore.setAvailable(false)`. The store updates `profile.availableToDonate`,
and every subscribed component (Home now, Profile later) re-renders.

---

## 7. Domain model (`src/types.ts`)

```mermaid
classDiagram
    class User {
      id
      name
      contact
      role: admin | user
      memberships: OrgMembership[]
    }
    class OrgMembership {
      orgId
      orgName
      level: org_admin | staff
      status: pending | active
      position
      staffId?
      memberSince?
    }
    class DonorProfile {
      bloodType
      location
      availableToDonate
      telegramHandle?
      donations
      livesImpacted
      lastDonation?
    }
    class BloodRequest {
      id
      requesterId
      bloodType
      urgency: normal | urgent | critical
      units
      hospital
      notes?
      documentName?
      status
      createdAt
      distanceKm?
    }
    User "1" --> "0..*" OrgMembership
    User "1" --> "0..1" DonorProfile
    User "1" --> "0..*" BloodRequest : creates
```

Key decisions carried over from the brief:

- **Roles are only `admin` and `user`.** "Donor" and "org staff" are not roles.
  They are optional data attached to a user.
- **Organization membership has two levels.** `org_admin` can approve join
  requests and verify blood requests; `staff` can't. Only an `active`
  membership counts. A `pending` one is a join request still awaiting review.
- **`distanceKm` is optional** because distance depends on who is viewing. The
  backend should compute it per user; the UI hides it when missing.
- **`BLOOD_TYPES`** is a `const` array, so the `BloodType` type and the chip
  selector list come from one source.

---

## 8. Business rules and where they live

| Rule (from brief) | Where it's enforced | Status |
|---|---|---|
| Non-staff requests need a hospital document and start as `pending_review`. Verified staff requests start as `verified`. | `requestStore.createRequest()` + `isVerifiedOrgStaff()` in `authStore.ts` | ✅ (frontend mirror) |
| Join-org requests need name, phone, optional staff ID, and role, and are reviewed by that org's admin | Future `organizationStore` / API | ⏳ |
| Donor matching = blood type + proximity + `available_to_donate` | **Backend** query | ⏳ |
| Telegram broadcast on new urgent request | **Backend** bot | ⏳ |
| No appointment booking; donors use the blood-bank locator instead | Design scope | — |

> **Important:** frontend checks are for **user experience only**, such as
> showing the upload box and blocking an obviously invalid submit. The backend
> **must** enforce the same rules, because anyone can bypass browser code.

---

## 9. Styling system

### Design tokens (`src/index.css`)

Tailwind v4 is configured **in CSS** with an `@theme` block instead of a
`tailwind.config.js` file. Each token becomes a set of utility classes:

| Token | Hex | Example classes |
|---|---|---|
| `background` | `#FBF5F3` | `bg-background` |
| `surface` | `#FFFFFF` | `bg-surface` |
| `ink` | `#241C1A` | `text-ink` |
| `soft` | `#7A6F6A` | `text-soft` |
| `line` | `#ECE1DD` | `border-line` |
| `brand` | `#C81E3A` | `bg-brand`, `text-brand` |
| `brand-tint` | `#FBE2E6` | `bg-brand-tint` |
| `brand-dark` | `#7A0F22` | `bg-brand-dark` (Critical) |
| `neutral-tint` | `#F1EDEA` | `bg-neutral-tint` |
| `green` / `green-tint` | `#2F7D4F` / `#E3F3E9` | success / connected states |
| `muted` | `#A79C96` | placeholders, toggle-off |
| `warning` / `warning-tint` | `#854F0B` / `#FAEEDA` | "Pending review" badge |

Fonts: `font-sans` = Manrope (the default for everything) and `font-display` =
Sora (headings and numbers).

Breakpoint: `nav:` = `min-width: 860px`. It is the **only** layout breakpoint
the designs use, and it controls both the header nav switch and the desktop
two-column reflows.

### Conventions

- **Use tokens, never raw hex.** Write `text-brand`, not `text-[#C81E3A]`. If a
  color truly isn't in the palette, add a token to `@theme` first.
- **Arbitrary sizes are fine** where the design is precise, e.g.
  `rounded-[14px]`, `text-[13px]`, `gap-[26px]`. The designs are pixel-exact, so
  matching them beats rounding to Tailwind's default scale.
- **Mobile-first.** Write the mobile layout plainly, then add `nav:` overrides
  for desktop. Example from Home:
  ```
  max-w-[480px] flex-col … nav:grid nav:max-w-[1100px] nav:grid-cols-[1.6fr_1fr]
  ```
- **`cn()`** (`lib/format.ts`) joins conditional class names:
  `cn('base', active && 'text-brand')`.

### Shared UI components

| Component | Purpose | Used by |
|---|---|---|
| `Card` | White surface, 1px `line` border, 16px radius | Home, soon everywhere |
| `Toggle` | Accessible switch (`role="switch"`) | Available-to-donate |
| `UrgencyBadge` | Normal / Urgent / Critical pill | Request rows, cards |
| `BloodTypeAvatar` | Round blood-type circle (brand or neutral tone) | Request rows |
| `RequestListItem` | Compact request row linking to `/requests/:id` | Home "Nearby requests" |
| `icons.tsx` | SVG icons copied from the reference markup | Everywhere |

Still to build as the remaining screens are ported: **SegmentedControl**
(List/Map, urgency, Join/Register), **BloodTypeChips** (8-type picker),
**DotStepper** (request timeline), **ProgressSteps** (signup bars),
**BackHeader** (back button + title), **TextField**, **FileUpload**.

---

## 10. From mocks to a real backend (plan)

Today, stores are seeded straight from `mocks/data.ts`. The plan below keeps
**pages and components unchanged** when the real API arrives. Only the stores
and a new `api/` layer change.

```
src/
└── api/                     ⏳ new
    ├── client.ts            # fetch wrapper: base URL, auth token, JSON, errors
    ├── requests.ts          # listRequests(), getRequest(id), createRequest(form)
    ├── donors.ts            # getMyDonorProfile(), setAvailability()
    ├── auth.ts              # signup(), login(), me()
    └── socket.ts            # socket.io-client connection
```

Suggested steps:

1. **Agree the API contract** with the backend developer (build-order step 7).
   `types.ts` is a good starting draft for the JSON shapes.
2. Add `api/client.ts`, reading the base URL from `import.meta.env.VITE_API_URL`.
3. Make store actions **async** and add loading/error state, for example:
   ```ts
   requests: BloodRequest[]
   status: 'idle' | 'loading' | 'error'
   fetchRequests: () => Promise<void>
   ```
4. Document upload for `createRequest` becomes a `multipart/form-data` POST.
   The store keeps the "document required" check for UX, and the server
   enforces it for real.
5. **Socket.IO**: on connect, subscribe to events like `request:created` and
   `request:status`. Handlers call store actions such as `upsertRequest(...)`,
   and the UI updates automatically through the existing selectors.
6. Delete `mocks/data.ts`, or keep it only for tests.

---

## 11. How to add a new screen (checklist)

1. Open its file in `design-reference/` and note the mobile markup (and the
   desktop markup, if there is a `-Desktop` version).
2. Create `src/pages/<Screen>.tsx`.
3. Reuse `components/ui/*`. If a pattern appears on two or more screens, turn
   it into a new `ui/` component instead of copy-pasting.
4. Read data through store selectors, and add a store action if the screen
   changes state.
5. Replace its `PlaceholderPage` entry in `src/App.tsx`.
6. Check the page at mobile width (~390px) and at ≥860px.
7. Run `npm run build` and `npm run lint`.

---

## 12. Open items

- ⏳ Admin screens: request-verification queue, join-request approval queue,
  analytics dashboard. These need an `admin`-only route guard.
- ⏳ "Register a new organization" form (only "Join existing" is designed).
- ⏳ Invite-code path for joining small organizations (the brief mentions it
  for later).
- ⏳ Real map (Leaflet tiles + geolocation) to replace the placeholder map.
- ⏳ History and Community quick actions (not designed; buttons do nothing).
- ⏳ Real logo asset to replace `public/logo.svg`.
- ⏳ Auth and route protection.
