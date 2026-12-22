# Campus Helpdesk — Wireframes & UI Flow

## 1. User Journey & Navigation Flow

The platform provides a modern public landing page (`/`) with smooth animations for general campus visitors and students, alongside dedicated authenticated portals for Students, Staff, and HODs.

> **Status:** these wireframes are the **target design** — no pages/components exist in `client/` yet (Step 1 scaffold only, docs/10 §5.2). Route names below follow the canonical map in docs/12 §3.

```mermaid
flowchart TD
    Start([User visits Campus Helpdesk]) --> LandingPage["Animated Landing Page (/)\n- Hero & Live Campus Stats\n- About DRIEMS Helpdesk & 3-Step Lifecycle\n- Interactive Category Showcase\n- Contact & Emergency Hotline"]
    
    LandingPage -->|Click 'Report Problem' or 'Sign In'| AuthCheck{Logged In?}
    AuthCheck -- No --> LoginScreen[Login Screen\n- Email & Password\n- Role detection]
    LoginScreen --> Authenticated[JWT Stored in LocalStorage]
    
    AuthCheck -- Yes --> RoleRouter{User Role?}
    Authenticated --> RoleRouter
    
    RoleRouter -- student --> StudentDashboard[Student Portal\n- My Active Tickets\n- Report Problem FAB]
    RoleRouter -- staff --> StaffQueue[Staff Department Queue\n- Unassigned Tickets\n- My Active Worklist]
    RoleRouter -- hod --> HODDashboard[HOD Overview Dashboard\n- Overdue Tickets (Red)\n- Department Stats\n- Monthly CSV Export]

    StudentDashboard --> ReportForm[Report a Problem Form\n- Category\n- Title & Room\n- Photo Upload]
    ReportForm --> TicketDetail[Ticket Detail Screen\n- Live Status Stepper\n- Comments\n- Reopen Option]
    StudentDashboard --> TicketDetail

    StaffQueue --> TicketClaim[Ticket Action Modal\n- Claim Ticket\n- Update Status\n- Add Technician Note]
```

---

## 2. Animated Landing Page Wireframe (`/`)

The public-facing landing page uses **Framer Motion** and **Tailwind CSS** to deliver smooth scroll-triggered transitions, floating micro-interactions, responsive typography, and dark/light campus theme accents.

### 2.1. Sticky Navigation Bar & Header
```
+--------------------------------------------------------------------------------+
| [Logo: DRIEMS] Campus Helpdesk     [Home]  [About]  [Categories]  [Contact]    |
|                                         [Track Ticket]  [ Launch App / Login ] |
+--------------------------------------------------------------------------------+
```

### 2.2. Hero Section (`#home`)
- **Animation Behavior:** 
  - Staggered fade-up text entry.
  - Floating pill animations drifting gently in the background representing live campus issue resolutions.
  - Interactive ripple effect on CTA buttons.

```
+--------------------------------------------------------------------------------+
|                           [ Animated Badge: DRIEMS CAMPUS HELPDESK 2026 ]      |
|                                                                                |
|          Report Campus Issues. Watch Them Get Fixed in Real Time.              |
|                                                                                |
|   No more verbal complaints forgotten in hallways. Broken projectors, dead     |
|   Wi-Fi, leaking taps, and electrical faults now get an immutable ticket,      |
|   an assigned department technician, and guaranteed 48-hour SLA escalation.    |
|                                                                                |
|          [ 🚀 Report a Problem Now ]       [ 🔍 Track Your Ticket ]            |
|                                                                                |
|   +--------------------------------------------------------------------------+ |
|   | Floating Live Ticker (Looping CSS marquee / slide-in cards):              | |
|   |  * [⚡ RESOLVED] CS Block Projector fixed in 2.5 hrs                      | |
|   |  * [📶 RESOLVED] Central Library Wi-Fi AP-04 rebooted                     | |
|   |  * [💧 ASSIGNED] 2nd Floor Mechanical Restroom tap leak claimed by Bikash| |
|   +--------------------------------------------------------------------------+ |
|                                                                                |
|   REAL-TIME CAMPUS METRICS (Animated Count-Up Numbers):                        |
|   +------------------+  +-------------------+  +-----------------------------+ |
|   |      540+        |  |     < 18 Hours    |  |            98.4%            | |
|   | Issues Resolved  |  | Avg Resolution    |  | Student Satisfaction Rate   | |
|   +------------------+  +-------------------+  +-----------------------------+ |
+--------------------------------------------------------------------------------+
```

---

### 2.3. About Section (`#about`)
- **Animation Behavior:**
  - Cards tilt on hover (3D card perspective).
  - Scroll-triggered SVG path drawing connecting Step 1 -> Step 2 -> Step 3.

```
+--------------------------------------------------------------------------------+
|  ABOUT DRIEMS CAMPUS HELPDESK                                                  |
|  "From student whisper to verified solution in three transparent steps"        |
+--------------------------------------------------------------------------------+
|                                                                                |
|  [ Step 1: Snap & Submit ]   --->   [ Step 2: Auto-Routed ]  --->  [ Step 3: Fixed ]
|  Student logs in from mobile.      Backend instantly maps        Technician claims,
|  Takes photo, picks room &         category to Maintenance,      updates status, student
|  category. Gets instant Ticket ID. IT, or Admin queue.           gets email at every step.
|                                                                                |
|  +---------------------------------------------------------------------------+ |
|  | THE 48-HOUR SLA PROMISE                                                   | |
|  | If any ticket lingers in OPEN or ASSIGNED status for 48 hours without      | |
|  | action, the system automatically escalates it to the Head of Department  | |
|  | (HOD) and highlights it in red on the executive dashboard.                | |
|  +---------------------------------------------------------------------------+ |
+--------------------------------------------------------------------------------+
```

---

### 2.4. Interactive Category Showcase (`#categories`)
- **Animation Behavior:**
  - Hover zoom with subtle glowing border.
  - Displays instant routing destination badge.

```
+--------------------------------------------------------------------------------+
|  WHAT CAN YOU REPORT?                                                          |
|  Select a category to see which department handles it:                         |
+--------------------------------------------------------------------------------+
|  [ 🖥️ Classroom AV ]     [ 📶 IT & Wi-Fi ]        [ 🔧 Campus Maintenance ]     |
|  Projectors, audio mics,  Hostel Wi-Fi, lab PCs,  Water coolers, washrooms,    |
|  ACs, ceiling fans, lights network switches        doors, desks & benches      |
|  --> Routes to: Maint/IT  --> Routes to: IT Dept   --> Routes to: Maintenance  |
+--------------------------------------------------------------------------------+
|  [ 📑 Administration ]   [ 🚨 Safety & Urgent ]                                |
|  Fee payment receipts,    Exposed live wires, gas leaks, structural hazards    |
|  bonafide endorsements    --> IMMEDIATE ESCALATION: HOD + Maintenance Lead     |
|  --> Routes to: Admin     (Dispatched in < 60 seconds)                         |
+--------------------------------------------------------------------------------+
```

---

### 2.5. Contact & Support Section (`#contact`)
- **Animation Behavior:**
  - Interactive submission state with micro-spinner and success checkmark.
  - Expandable FAQ accordion with smooth spring animations.

```
+--------------------------------------------------------------------------------+
|  GET IN TOUCH & CAMPUS SUPPORT                                                 |
+--------------------------------------------------------------------------------+
|  SEND US A MESSAGE / INQUIRY          |  CAMPUS HELPDESK HEADQUARTERS          |
|                                       |                                        |
|  Your Full Name *                     |  📍 Physical Office:                   |
|  [ Gourav Mohapatra                 ] |     Admin Block, Room 104, Ground Flr  |
|                                       |     DRIEMS University Campus, Cuttack  |
|  Student Email / Phone *              |                                        |
|  [ gourav.student@driems.edu.in     ] |  📧 Support Email:                     |
|                                       |     helpdesk@driems.edu.in             |
|  Message Subject                      |                                        |
|  [ Question regarding hostel Wi-Fi  ] |  📞 Emergency Safety Hotline:          |
|                                       |     +91 98765-43210 (24x7 Campus Sec)  |
|  Message Description                  |                                        |
|  [ Need clarification on coverage...]|  🕒 Office Working Hours:               |
|                                       |     Mon - Sat: 8:30 AM - 5:30 PM       |
|  [ ✉️ SEND MESSAGE ]                  |                                        |
+--------------------------------------------------------------------------------+
|  FREQUENTLY ASKED QUESTIONS (Animated Accordion)                               |
|  [+] How many tickets can I submit per day? (Max 5 tickets per day)            |
|  [+] How do I know when my issue is fixed? (Real-time email alerts & timeline) |
|  [+] What if the technician marks it fixed, but it's not? (Use 'Reopen' button)|
+--------------------------------------------------------------------------------+
```

### 2.6. Footer
```
+--------------------------------------------------------------------------------+
| © 2026 DRIEMS Campus Helpdesk. Built by Students, for Students.               |
| [Home]  [About]  [Report Issue]  [Privacy Policy]  [DRIEMS Official Portal]    |
+--------------------------------------------------------------------------------+
```

---

## 3. Student Interface Wireframes (Mobile PWA)

### 3.1. Mobile Login Screen (`/login`)
```
+------------------------------------------+
|  DRIEMS CAMPUS HELPDESK                  |
|  [Logo: DRIEMS University]               |
+------------------------------------------+
|                                          |
|  Sign In to Your Account                 |
|  Report problems and watch them get fixed|
|                                          |
|  Email Address                           |
|  [ aman.student@driems.edu.in          ] |
|                                          |
|  Password                                |
|  [ *******************               [o] ]|
|                                          |
|  [       SIGN IN TO HELPDESK           ] |
|                                          |
|  Forgot your password? Contact Admin     |
|                                          |
+------------------------------------------+
```

---

### 3.2. Student Dashboard Screen (`/my-tickets`)
```
+------------------------------------------+
| = DRIEMS Helpdesk              (2) [Bell]|
+------------------------------------------+
| Hello, Aman Verma (CS 3rd Sem)          |
| Today's Ticket Quota: [ 1 / 5 Used ]     |
+------------------------------------------+
| [ All (3) ]  [ In Progress (1) ]  [ Closed ]
+------------------------------------------+
| #TKT-1042                     [ IN PROGRESS ]
| Projector lamp blown                     |
| Loc: Lab 302, CS Block                   |
| Dept: IT Department                      |
| Tech: Ramesh Kumar                       |
| Updated: 25 mins ago                     |
+------------------------------------------+
| #TKT-0955                     [ RESOLVED ]
| Leaking flush in 2nd Flr Washroom        |
| Loc: Mechanical Block Washroom           |
| Dept: Maintenance                        |
| [ Confirmed Fixed ]   [ Reopen Ticket ]  |
+------------------------------------------+
|                                          |
|               [ + REPORT A PROBLEM ]     |
|               (Floating Action Button)   |
+------------------------------------------+
```

---

### 3.3. "Report a Problem" Screen (`/report`)
```
+------------------------------------------+
| <- Back to Tickets                       |
| REPORT A CAMPUS PROBLEM                  |
+------------------------------------------+
| Category *                               |
| [ Classroom Equipment (Projector, AC) v] |
|                                          |
| Problem Title *                          |
| [ Projector lamp flashing orange       ] |
|                                          |
| Exact Room / Location *                  |
| [ CS Block, Room 302                   ] |
|                                          |
| Detailed Description *                   |
| [ Turned on power switch but lamp does  ]|
| [ not emit light. Status LED flashes... ]|
|                                          |
| Attach Photo (Optional)                  |
| +--------------------------------------+ |
| |   [Camera Icon]                       | |
| |   Tap to capture or upload photo     | |
| |   [ Preview: projector_fault.jpg (x)]| |
| +--------------------------------------+ |
|                                          |
| [ x ] This is an urgent safety hazard    |
|                                          |
| [         SUBMIT TICKET (1/5)          ] |
+------------------------------------------+
```

---

### 3.4. Ticket Detail & Status Stepper Screen (`/tickets/:id`)
```
+------------------------------------------+
| <- Tickets          Ticket #TKT-1042     |
+------------------------------------------+
| Projector lamp flashing orange           |
| Room: CS Block, Room 302                 |
| Category: Classroom Equipment            |
| Dept: IT Department                      |
+------------------------------------------+
| LIFECYCLE PROGRESS                       |
| (x) OPEN  -----> (x) ASSIGNED            |
|                     |                    |
|                     v                    |
|                 (x) IN_PROGRESS (Active) |
|                     |                    |
|                     v                    |
|                 ( ) RESOLVED             |
|                     |                    |
|                     v                    |
|                 ( ) CLOSED               |
+------------------------------------------+
| ATTACHED PHOTO                           |
| [ [Image: Projector showing error LED] ] |
+------------------------------------------+
| ACTIVITY & COMMENTS                      |
| * Ramesh Kumar (Tech) - 11:15 AM         |
|   "Spare lamp collected from store.      |
|    Arriving at Lab 302 shortly."         |
|                                          |
| [ Add a note/message...                ] |
| [ SEND COMMENT ]                         |
|                                          |
| (If Resolved)                            |
| [ REOPEN TICKET ]  [ CONFIRM RESOLUTION ]|
+------------------------------------------+
```

---

## 4. Staff Department Queue Screen (`/staff/queue`)

```
+--------------------------------------------------------------------------------+
| DRIEMS HELPDESK | STAFF PORTAL                    Dept: IT Department | Logout  |
+--------------------------------------------------------------------------------+
| QUEUE TABS: [ Unassigned Queue (4) ]  [ My Active Worklist (2) ]  [ Resolved (18) ]|
+--------------------------------------------------------------------------------+
| Search tickets by room, title, or code...                           [ Filter v]|
+--------------------------------------------------------------------------------+
| CODE      TITLE                    ROOM         PRIORITY  AGE      ACTION      |
+--------------------------------------------------------------------------------+
| #TKT-1042 Projector lamp blown     CS Lab 302   HIGH      4 hrs    [ CLAIM ]   |
| #TKT-1039 Wi-Fi dead in Library    Central Lib  CRITICAL  11 hrs   [ CLAIM ]   |
| #TKT-1025 Lab PC 14 Boot failure   EC Lab 101   MEDIUM    18 hrs   [ CLAIM ]   |
| #TKT-0988 Switch overheating       Admin Server CRITICAL  31 hrs   [ ASSIGNED ]|
+--------------------------------------------------------------------------------+
| TICKET DETAILS DRAWER (When #TKT-1042 clicked):                                |
| Student: Aman Verma | Phone: 9876543214                                        |
| Status: OPEN -> Change to: [ IN_PROGRESS v ]                                   |
| Technician Comment: [ Replaced lamp with OEM unit. Tested OK.               ]  |
| [ UPDATE TICKET STATUS ]                                                       |
+--------------------------------------------------------------------------------+
```

---

## 5. HOD & Admin Analytics Dashboard (`/admin/dashboard`)

```
+--------------------------------------------------------------------------------+
| DRIEMS CAMPUS HELPDESK | HOD OVERSIGHT DASHBOARD               Prof. S. K. Nayak|
+--------------------------------------------------------------------------------+
| [ Total Open: 42 ] [ In Progress: 18 ] [ Overdue (>48h): 3 ] [ Resolved Mo: 164]|
+--------------------------------------------------------------------------------+
| !!! OVERDUE SLA BREACHES (IMMEDIATE ACTION REQUIRED) !!!                      |
| +----------------------------------------------------------------------------+ |
| | [RED ALERT] #TKT-0912 | Leaking pipe in Mech Washroom | 56 Hours Pending   | |
| | Department: Maintenance | Assigned: Bikash Mohanty                         | |
| | Action: [ ESCALATE TO DIRECTOR ]   [ REASSIGN TECHNICIAN ]                 | |
| +----------------------------------------------------------------------------+ |
| | [RED ALERT] #TKT-0899 | Wi-Fi Access Point 4 Dead | 51 Hours Pending       | |
| | Department: IT Department | Assigned: Unassigned                           | |
| | Action: [ FORCE ASSIGN TO RAMESH ]                                         | |
| +----------------------------------------------------------------------------+ |
|                                                                                |
| DEPARTMENT PERFORMANCE                                                         |
| Department    Open   In Progress   Resolved   Overdue   Avg Resolution Time   |
| Maintenance     14        8           72         2            14.2 Hours       |
| IT Department   21        7           68         1             9.5 Hours       |
| Admin Office     7        3           24         0             6.1 Hours       |
|                                                                                |
| REPORTS: Select Month: [ November 2026 v ]  [ EXPORT MONTHLY REPORT (CSV) ]   |
+--------------------------------------------------------------------------------+
```

---

## 6. PWA Mobile Experience & Offline Behavior

1. **Standalone Display Mode:** When launched from the mobile home screen, browser address bars and navigation buttons are hidden, rendering native-like app chrome.
2. **Offline Detection:**
   - When offline, a persistent warning strip appears at the top: `⚠️ You are offline. Showing cached tickets.`
   - Form submission automatically pauses with a clear toast: `Network unavailable. Ticket will be submitted as soon as your device reconnects.`

---

## 7. Wireframe Elements Awaiting Backend Support (Known Gaps)

These UI elements are designed above but have **no backing API today** — implement the endpoint (or drop the element) before building them:

| Wireframe element | Gap | Notes |
| :--- | :--- | :--- |
| `Today's Ticket Quota: [ 1 / 5 Used ]` (§3.2) | No endpoint returns daily quota usage — `GET /tickets` returns only `{tickets, pagination}` | Needs a `quota` field or a `/tickets/quota` endpoint |
| `[ Confirmed Fixed ]` / `CONFIRM RESOLUTION` (§3.2, §3.4) | `PATCH /tickets/:id/status` is `staff`/`hod`-only and its enum excludes `CLOSED` — students cannot close tickets | Needs a student close endpoint (docs/02 §3 known gap); until then only `[ Reopen Ticket ]` works |
| `[ ESCALATE TO DIRECTOR ]`, `[ REASSIGN TECHNICIAN ]`, `[ FORCE ASSIGN ]` (§5) | No escalation or assignee-reassignment endpoints (first-touch auto-claim only) | Only status transitions exist via `PATCH /tickets/:id/status` |
| `Search tickets by room, title, or code...` (§4) | `GET /staff/tickets` accepts only `status`, `priority`, `assignedToMe`, `departmentId` | Needs a `q`/search query param |
| `Phone: 9876543214` in staff drawer (§4) | `GET /tickets/:id` detail response has no phone field (column exists in `users.phone_number`) | Add `student.phone` to the detail payload |
