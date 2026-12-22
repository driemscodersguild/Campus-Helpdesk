# Campus Helpdesk — Testing & Learning Resources Guide

This guide is curated for **SK (Backend Testing)** and **Gourav (Frontend Testing)** to master testing tools, write test scripts, inspect edge cases, and ensure the Campus Helpdesk platform achieves enterprise-grade quality.

---

## Part 1: Backend Testing Master Guide (For SK)

### 1.1. Core Responsibilities

- Verifying all Express REST API endpoints (`/auth`, `/tickets`, `/staff`, `/admin`, `/notifications`).
- Creating and maintaining the official **Postman Test Collection**.
  - **Start here:** the scenario handoff from Ankit already exists at **`tests/postman/SCENARIOS.md`** — it defines requests A1–H3 (auth smoke, routing, ownership, state machine, uploads, SLA/email) with expected status codes. Encode it into the collection rather than starting from scratch (docs/10 §5.3).
- Validating PostgreSQL database constraints, seed data, and daily rate limits (5 tickets/student/day).
- Testing email alerts (Nodemailer) and 48-hour SLA cron escalation triggers.

---

### 1.2. Tool 1: Postman API Testing (Beginner to Pro)

#### Step 1: Environment Variables Setup

Create an environment named `Campus-Helpdesk-Local` with:
- `baseUrl`: `http://localhost:5000/api/v1`
- `token`: `(leave empty, dynamically populated)`
- `studentEmail`: `aman.student@driems.edu.in`
- `studentPassword`: `Driems@2026`

#### Step 2: Automated Token Extraction Script

In Postman, under the **Tests** tab of `POST /auth/login`, paste this JavaScript snippet:

```javascript
// Automatically test status code and save JWT token
pm.test("Status code is 200 OK", function () {
    pm.response.to.have.status(200);
});

pm.test("Token returned and saved to environment", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.success).to.be.true;
    pm.expect(jsonData.data.token).to.be.a('string');
    pm.environment.set("token", jsonData.data.token);
});
```

#### Step 3: Automated Test Assertions for Ticket Creation

In the **Tests** tab of `POST /tickets`:

```javascript
pm.test("Ticket created successfully with 201 Created", function () {
    pm.response.to.have.status(201);
});

pm.test("Response contains valid ticketId and status OPEN", function () {
    var res = pm.response.json();
    pm.expect(res.data).to.have.property('ticketId');
    pm.expect(res.data.status).to.eql('OPEN');
    pm.expect(res.data.priority).to.be.oneOf(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
});
```

#### Curated Learning Links for Postman

- 📖 [Postman Beginner Guide (Official Docs)](https://learning.postman.com/docs/getting-started/first-steps/overview/)
- 📖 [Writing Automated API Tests in Postman](https://learning.postman.com/docs/writing-scripts/test-scripts/)
- 🎥 [Postman Beginner Tutorial (freeCodeCamp - 1 Hour)](https://www.youtube.com/watch?v=VywxIQ2ZXw4)

---

### 1.3. Tool 2: Supertest & Jest (Automated API Integration Tests)

Supertest allows you to test Express endpoints programmatically without opening Postman.

> **Infra status:** `server/tests/`, jest, supertest, and an `npm test` script **do not exist yet** — installing them (and adding `npm test` to `.github/workflows/ci.yml`, docs/09 §4) is a pending Step 5 task. Until then, use the Postman collection (`tests/postman/SCENARIOS.md`) as the executable spec.

#### Installation

```bash
cd server
npm install --save-dev jest supertest
```

#### Example Test File: `server/tests/auth.test.js`

```javascript
const request = require('supertest');
const app = require('../src/app');

describe('Auth Endpoints Testing', () => {
  it('should reject login with missing password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aman.student@driems.edu.in' });

    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
  });

  it('should successfully log in a valid student', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'aman.student@driems.edu.in',
        password: 'Driems@2026'
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user.role).toEqual('student');
  });
});
```

#### Curated Learning Links for Supertest

- 📖 [Supertest GitHub & Quickstart Guide](https://github.com/ladjs/supertest)
- 📖 [Testing Express Apps with Jest & Supertest (DigitalOcean)](https://www.digitalocean.com/community/tutorials/test-a-node-restful-api-with-jest-and-supertest)

---

### 1.4. Tool 3: Testing Nodemailer with Ethereal Email

Instead of sending emails to real Gmail inboxes and risking Gmail account blocks, use **Ethereal Email** (a fake SMTP testing service created by Nodemailer):

1. Generate test credentials in Node:

   ```javascript
   const nodemailer = require('nodemailer');
   nodemailer.createTestAccount((err, account) => {
     console.log('Ethereal User:', account.user);
     console.log('Ethereal Pass:', account.pass);
   });
   ```

2. When an email is dispatched in testing, Nodemailer outputs a preview URL:

   ```javascript
   console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
   ```

3. Click the link to view the exact HTML email as rendered in the student's inbox!

- 📖 [Ethereal Email Official Portal](https://ethereal.email/)
- 📖 [Nodemailer Testing Guide](https://nodemailer.com/about/#testing)

---

### 1.5. Backend Edge-Case Checklist for SK

- [ ] Test what happens when a student submits a 6th ticket on the same day (`429 Rate Limit Exceeded`).
- [ ] Test submitting a ticket with an empty title or invalid category ID (`400 Bad Request`).
- [ ] Test accessing `GET /admin/tickets` with a student JWT (`403 Forbidden`).
- [ ] Test modifying a ticket status from a staff member belonging to a different department (`403 Forbidden`).
- [ ] Test reopening a ticket that is still in `OPEN` status (should reject with **409 `ILLEGAL_TRANSITION`**; only `RESOLVED` **or `CLOSED`** tickets can be reopened, docs/06 §4.5).

---

## Part 2: Frontend Testing & Usability Master Guide (For Gourav)

### 2.1. Core Responsibilities

- Profiling animation performance (ensuring 60fps on mobile).
- Testing PWA installability ("Add to Home Screen") and offline caching.
- Validating client-side forms, photo capture previews, and responsive layouts.
- Conducting usability test sessions with 5 real DRIEMS students.

---

### 2.2. Tool 1: Chrome DevTools Device Mode & Responsive Testing

Do not only test on desktop! Test on simulated mobile viewports.

#### How to Use

1. Open Chrome → Press `F12` (or `Ctrl + Shift + I`).
2. Click the **Device Toggle Icon** (`Ctrl + Shift + M`).
3. Test against these standard screen sizes:
   - **Samsung Galaxy S20 / Pixel 7:** `412 x 915px`
   - **iPhone 14 / 15:** `393 x 852px`
   - **Low-End Android Device:** Set network throttling to **"Fast 3G"** or **"Slow 3G"** to verify that the app shell loads in under 2 seconds.

#### Curated Learning Links

- 📖 [Chrome DevTools Device Mode Guide (Google Developers)](https://developer.chrome.com/docs/devtools/device-mode/)
- 🎥 [Mastering Chrome DevTools for Responsive Design (freeCodeCamp)](https://www.youtube.com/watch?v=x4q86IjJFag)

---

### 2.3. Tool 2: 60 FPS Animation Profiling (Framer Motion & Transitions)

To ensure the landing page and tickets list feel buttery-smooth:

#### How to Check Frame Rates

1. In Chrome DevTools, press `Ctrl + Shift + P`.
2. Type `Show Frames per second (FPS) meter` and press `Enter`.
3. Scroll through the Landing Page (`#home`, `#about`, `#categories`, `#contact`):
   - The FPS counter should remain at a solid **60 FPS** (green).
   - If it drops below 40 FPS (red), note the issue for optimization.

#### Curated Learning Links

- 📖 [Inspect Animations in Chrome DevTools](https://developer.chrome.com/docs/devtools/animations/)
- 📖 [Framer Motion Performance & Best Practices](https://www.framer.com/motion/guide-accessibility-performance/)

---

### 2.4. Tool 3: Lighthouse PWA & Performance Audit

Lighthouse evaluates whether the PWA meets Google's progressive web app standards.

#### How to Run a Lighthouse Audit

1. In Chrome DevTools, click on the **Lighthouse** tab.
2. Select **Mobile** mode.
3. Check categories: **Performance**, **Accessibility**, **Best Practices**, **PWA**.
4. Click **Analyze page load**.
5. Target Scores:
   - **PWA Badge:** Installable ✅
   - **Accessibility:** ≥ 90
   - **Performance:** ≥ 85

#### Curated Learning Links

- 📖 [Google Lighthouse Overview & Metrics](https://developer.chrome.com/docs/lighthouse/overview/)
- 📖 [What Makes a Good PWA? (web.dev)](https://web.dev/explore/progressive-web-apps)

---

### 2.5. Tool 4: Usability Testing & Bug Report Template (Peer Testing)

Gourav is responsible for handing the app to **5 real DRIEMS students** and observing them without guiding them.

#### Usability Test Script

1. Give the student the phone with the PWA.
2. Ask: *"Imagine the projector in your classroom broke. Report it using this app."*
3. Observe:
   - Do they easily find the "Report a Problem" button?
   - Is the category dropdown clear?
   - Does taking a photo work smoothly?
   - Is the status stepper (`OPEN` → `ASSIGNED` → `IN_PROGRESS`) easy to understand?

#### Standard Bug Report Template (To log issues)

```markdown
### Bug Title: [Brief 1-line description]
- **Device & Browser:** e.g., Redmi Note 11, Chrome v120 (Android 13)
- **Screen / URL:** e.g., `/report`
- **Steps to Reproduce:**
  1. Click 'Report a Problem'
  2. Select 'Classroom Equipment'
  3. Upload an 8MB image
- **Expected Result:** Clear error toast: "Image size must be under 5MB".
- **Actual Result:** Form freezes with no error message.
- **Severity:** High / Medium / Low
- **Screenshot / Video:** [Attach photo or video]
```
