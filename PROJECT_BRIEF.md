# Red Drop — Blood Donation & Emergency Response Platform

Final-year project (FYP 401), Cambodia. Replaces the informal Facebook-post
system currently used to coordinate urgent blood donors with a proper
platform. Team of three: Panha (backend/DB), Mary (frontend/UI-UX), Naza
(was ML, now off the ML track — see below).

## What changed from the original plan

The proposal originally included two ML components (a donor
response-prediction classifier and rule-based shortage forecasting). The
supervising professor told the team to drop ML entirely. It's been replaced
with a much simpler mechanism: **when an urgent blood request is created,
directly notify every user with donor capability via a Telegram bot.** No
prediction, just a filtered broadcast. Keep this in mind — nothing in this
brief or the reference screens involves a trained model.

## Tech stack (locked in)

- **Frontend:** React + Vite + Zustand + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Real-time:** Socket.IO
- **Notifications:** Telegram Bot API
- **Mapping:** Leaflet.js (for the real map integration later — the design
  reference screens use a stylized placeholder map since no tile provider
  is wired up yet)
- **Repos:** polyrepo under a `red-drop` GitHub org — `red-drop-backend`,
  `red-drop-frontend`, `red-drop-ml` (this repo, `red-drop-frontend`, is
  what this brief is for)

## Core data model decisions

- Roles are simplified to **Admin** and **User** — not three separate
  Donor/Requester/Admin roles. A User can *optionally* hold a donor profile
  (blood type, availability, Telegram link) and can *optionally* hold
  organization membership.
- **Organizations** (hospitals/blood banks) are a separate entity users
  join via membership, with two membership levels: `org_admin` (can
  approve join requests and verify blood requests) and `staff`.
- A single account can be a donor, org staff, both, or neither — the UI
  should never assume these are mutually exclusive account "types."

## Key feature logic (not just UI — build these rules in)

1. **Request verification:** a request submitted by someone *without*
   verified organization staff status requires uploading hospital
   documentation (photo/PDF of a request slip or doctor's note) and sits
   in a pending state until an admin approves it. A request submitted by
   verified org staff can auto-broadcast without this step.
2. **Join-organization requests** ask for name, phone, an optional
   staff/employee ID, and role/position — this is reviewed by that org's
   admin, not auto-approved. Some smaller orgs may prefer an admin-issued
   invite code instead of open requests; both paths are worth supporting
   long-term, but the open-request flow is what's designed so far.
3. **Donor matching** on a new request is a filtered query (blood type +
   proximity + `available_to_donate` flag), not a ranked/predicted list.
4. Appointment/scheduling for donation is explicitly **deferred** — the
   current design gives donors a blood-bank locator (address, hours,
   distance) instead, so someone can donate without an active request or
   a booking.

## Design system (already finalized — match exactly, don't restyle)

**Colors**
| Token | Hex | Use |
|---|---|---|
| Background | `#FBF5F3` | page background |
| Surface | `#FFFFFF` | cards |
| Ink | `#241C1A` | primary text |
| Soft | `#7A6F6A` | secondary text |
| Line | `#ECE1DD` | borders/dividers |
| Brand | `#C81E3A` | primary actions, urgent tags |
| Brand tint | `#FBE2E6` | badges, icon backgrounds |
| Brand dark | `#7A0F22` | "Critical" urgency tag |
| Neutral tint | `#F1EDEA` | secondary badges, segmented controls |
| Green | `#2F7D4F` | success/connected/active states |
| Green tint | `#E3F3E9` | success backgrounds |
| Muted | `#A79C96` | placeholder text, low-emphasis fills |

**Typography:** Sora (500/600/700) for headings and numbers, Manrope
(400/500/600/700) for body text — both via Google Fonts.

**Recurring components** (see reference screens for exact markup):
card (white, 1px `#ECE1DD` border, 14–16px radius), pill badge, segmented
control, chip selector (blood type), toggle switch, horizontal dot-stepper
timeline, side-drawer navigation (see below).

## Navigation pattern

Not a bottom tab bar — the team decided against it since this is a
responsive web app, not a native mobile app. Instead:

- A top header (logo + wordmark, left; hamburger button, right) on every
  primary screen (Home, Requests, Profile).
- Tapping the hamburger slides a **drawer in from the right edge** (not
  a dropdown), with a dimmed backdrop; tapping the backdrop or an X closes
  it. Implemented with a checkbox + CSS transform in the reference files —
  in React this becomes real component state.
- **At ≥860px viewport width, the drawer mechanism disables itself** and
  the nav links show inline in the header instead. Two of the reference
  screens (`Main-Desktop.html`, `Requests-Desktop.html`) also show genuine
  desktop reflows (2-column layouts), not just the mobile layout stretched
  wide.

## Screen inventory → suggested routes

| Screen | Reference file | Suggested route |
|---|---|---|
| Home | `Main.html` | `/` |
| Request blood (create) | `Request.html` | `/requests/new` |
| Requests feed (list + map) | `Requests.html` | `/requests` |
| Request details (info + horizontal timeline) | `RequestStatus.html` | `/requests/:id` |
| Profile | `Profile.html` | `/profile` |
| Organization (view membership) | `Organization.html` | `/profile/organization` |
| Blood bank locator | `BloodBanks.html` | `/blood-banks` |
| Sign up | `Signup.html` | `/signup` |
| Choose role (donor vs org, post-signup) | `ChooseRole.html` | `/onboarding/role` |
| Donor profile setup | `DonorSetup.html` | `/onboarding/donor` |
| Organization setup (join/register) | `OrgSetup.html` | `/onboarding/organization` |
| Join-organization request form | `JoinOrgRequest.html` | `/onboarding/organization/join` |
| Home, desktop reflow | `Main-Desktop.html` | (same route, wide viewport) |
| Requests, desktop reflow | `Requests-Desktop.html` | (same route, wide viewport) |

All files are in `design-reference/` next to this brief. They're extracted
from a working prototype (Claude's Design canvas), so the HTML/CSS is
real, copy-able markup — not a mockup image. Two caveats: the logo `<img>`
tags point at a blob URL that only resolves inside that prototype tool (so
they'll show broken if you open these files directly — swap in your own
logo asset), and internal links still point at the old `.dc.html` names
rather than these `.html` names, so clicking through between the raw files
won't work — that's fine, you're translating this into React routes
anyway, not browsing it as-is.

## Suggested build order

1. Scaffold: `npm create vite@latest red-drop-frontend -- --template react`,
   then add Tailwind, Zustand, and `react-router-dom`.
2. Port the color/font tokens above into `tailwind.config.js` before
   building anything else.
3. Build a shared `<AppHeader />` (logo, hamburger, right-side drawer,
   the ≥860px inline-nav breakpoint) — every primary screen wraps it.
4. Set up routes per the table above.
5. Build Home first with mock data — it exercises the widest range of
   shared components (cards, chips, toggle, badges, hero banner).
6. Set up Zustand stores (`authStore`, `donorStore`, `requestStore`) against
   the same mock data.
7. Agree the real API contract with the backend dev before wiring real
   fetches in place of the mocks.

## Open items not yet designed

- Admin-facing screens: request-verification review queue, join-request
  approval queue, analytics dashboard.
- The "Register a new organization" form (Organization setup currently
  only has the "Join existing" tab fully built).
- Real map integration (Leaflet, actual tiles, geolocation) — current
  screens use a stylized placeholder.
