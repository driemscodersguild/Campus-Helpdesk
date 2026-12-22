# Campus Helpdesk — Strict Engineering Rules & Git Protocol

> **PURPOSE OF THIS DOCUMENT:**  
> This document defines the **non-negotiable, strict rules** governing all code, commits, and pull requests in the Campus Helpdesk repository.  
> **Target Audience:** All human developers (**Ankit, Pragyan, SK, Gourav**) and **ANY AI Coding Agent** (Antigravity, Cursor, Copilot, Claude, etc.) operating in this workspace.  
> **Rule Enforcement:** Zero ambiguity. If a rule is violated, the pull request will be rejected.

---

## 1. Summary of Non-Negotiable Directives

```
+-----------------------------------------------------------------------------------------+
|                               STRICT GOVERNANCE MATRIX                                  |
+--------------------+-------------------------------------------+------------------------+
| Rule               | Exact Requirement                         | Permitted Tolerance    |
+--------------------+-------------------------------------------+------------------------+
| 1. Main Branch     | NEVER push directly to `main`.            | ZERO. Direct push = ❌ |
| 2. PR Line Limit   | Strictly UNDER 300 changed lines per PR.  | Total diff < 300 lines |
| 3. Unit of Work    | 1 Task = 1 Branch = 1 Pull Request.       | No mixed tasks.        |
| 4. Merge Method    | "Squash and Merge" ONLY.                  | No merge commits.      |
| 5. Branch Cleanup  | Delete feature branch immediately after.  | Mandatory cleanup.     |
| 6. Credentials     | NEVER commit `.env`, passwords, or keys.  | Zero credentials in git|
| 7. Rate Limiting   | Enforce 5 tickets per student per day.    | Hard limit in backend. |
| 8. Peer Approval   | Minimum 1 teammate review before merge.   | Cannot self-merge.     |
| 9. Blocker Policy  | Stuck for > 4 hours? Escalate to senior.  | Max 4h solitary debug. |
| 10. CI Code Gates  | PR must pass lint + app-load smoke CI.     | Zero ESLint errors.   |
+--------------------+-------------------------------------------+------------------------+
```

---

## 2. The Strict "< 300 Lines" Rule (Exact Definition)

### 2.1. Mathematical Formula
Every Pull Request must satisfy:
$$\Delta = \text{Insertions} + \text{Deletions} < 300 \text{ lines}$$

Measured by running:
```bash
git diff --stat origin/main
```

### 2.2. What Counts Towards the 300-Line Limit
- **ALL handwritten source code:** `.js`, `.jsx`, `.ts`, `.tsx`, `.css`, `.sql`, `.html`, `.json` (config files).
- If your PR shows `250 insertions(+), 60 deletions(-)`, that equals **310 lines** $\rightarrow$ **REJECTED. MUST BE SPLIT.**

### 2.3. Legitimate Exceptions (What Is Excluded)
1. **Auto-generated lockfiles:** `package-lock.json`, `pnpm-lock.yaml`, or `yarn.lock`.
2. **Third-party library bundles / assets:** SVG icons, fonts.
3. **Initial project documentation setup:** Bootstrap documentation suites created in milestone setup.
4. *Everything else must stay under 300 lines without exception.*

### 2.4. How to Handle Large Tasks (The Splitting Protocol)
If a feature naturally requires 600 lines, **you must never create a 600-line PR**. Split it into sequential sub-PRs:
- **Part 1 (PR #1 < 300 lines):** Data model, schema, validation schemas, and database migrations.
- **Part 2 (PR #2 < 300 lines):** Express controller, service logic, and API routes.
- **Part 3 (PR #3 < 300 lines):** React UI components and form view.

---

## 3. Strict Branching & Commit Workflow

```mermaid
flowchart TD
    Main[main branch\nAlways stable & deployable] -->|1. git checkout -b feature/name| FeatureBranch[Isolated Feature Branch]
    FeatureBranch -->|2. Write Code| LocalDev[Local Development]
    LocalDev -->|3. git diff --stat origin/main| CheckSize{Changed lines < 300?}
    CheckSize -- "No (>= 300 lines)" --> SplitTask[Split task into smaller sub-PRs]
    SplitTask --> LocalDev
    CheckSize -- "Yes (< 300 lines)" --> PushBranch[git push -u origin feature/name]
    PushBranch --> OpenPR[Open Pull Request on GitHub]
    OpenPR --> PeerReview{Teammate Review}
    PeerReview -- "Changes Requested" --> LocalDev
    PeerReview -- "Approved" --> SquashMerge[Squash and Merge into main]
    SquashMerge --> DeleteBranch[Delete Feature Branch\nLocally & Remotely]
    DeleteBranch --> Main
```

### 3.1. Exact Terminal Commands (Follow In Order)
```bash
# Step 1: Always start from a clean, up-to-date main
git checkout main
git pull origin main

# Step 2: Create a feature branch with proper naming
git checkout -b feature/<task-name>
# Acceptable prefixes: feature/*, fix/*, test/*, docs/*

# Step 3: Write code and check diff line count
git diff --stat origin/main

# Step 4: Stage and commit with a clear, imperative message
git add .
git commit -m "Add category auto-routing logic and department mapping"

# Step 5: Push to GitHub
git push -u origin feature/<task-name>

# Step 6: Go to GitHub UI -> Open Pull Request -> Tag Reviewer
```

---

## 4. Automated CI Code Gates (GitHub Actions)

Every push to `main` and **every Pull Request** runs `.github/workflows/ci.yml`. A red CI run blocks the merge regardless of reviewer approval:

| Gate | Command | Requirement |
| :--- | :--- | :--- |
| **Install** | `npm ci` (in `server/`) | Lockfile must be in sync. |
| **Lint** | `npm run lint` | ESLint v9 flat config (`server/eslint.config.js`) — **zero errors**. |
| **App-load smoke** | `node -e "require('./src/app')"` (with dummy env) | The Express app must import without throwing (catches broken requires/syntax). |

Run the same gates locally before pushing:

```bash
cd server
npm ci
npm run lint      # must exit 0
node -e "require('./src/app')"   # app-load smoke (set dummy DATABASE_URL/JWT_SECRET first)
```

> Tests (jest/supertest) are **not yet** part of CI — see docs/11. Adding `npm test` to this workflow is a pending Step 5 item.

---

## 5. Strict Merge & Cleanup Protocol

1. **Squash and Merge Only:**
   - In the GitHub PR interface, **never** click standard "Create a merge commit".
   - Click the dropdown arrow $\blacktriangledown$ next to the merge button and select **"Squash and merge"**.
   - This condenses all minor commits on your feature branch into **one clean, single atomic commit on `main`**.
2. **Immediate Branch Deletion:**
   - As soon as the PR is merged, click the **"Delete branch"** button on GitHub.
   - Locally, clean up your machine immediately:
     ```bash
     git checkout main
     git pull origin main
     git branch -d feature/<task-name>
     ```

---

## 6. Security & Credentials Directives

1. **The `.env` Rule:**
   - The `.env` file containing database passwords, Cloudinary secrets, and JWT secrets **MUST NEVER BE COMMITTED**.
   - `.env` is listed in the root `.gitignore`.
   - Only `.env.example` with blank/placeholder values is committed to version control.
2. **Hardcoded Secrets:**
   - Writing API keys, JWT secrets, or DB passwords directly inside `.js` or `.jsx` files is strictly prohibited.
   - All credentials must be loaded via `process.env.<VAR_NAME>`.

---

## 7. AI Agent Operating Constraints (Mandatory for AI Assistants)

Any AI assistant or autonomous coding agent (Antigravity, Cursor, Copilot, Claude Code, etc.) operating on this repository **MUST** adhere to the following rules:

| AI Constraint | Rule Requirement |
| :--- | :--- |
| **No Direct Main Edits** | An AI agent must never commit or push directly to `main`. Changes must be branched. |
| **Enforce < 300 Lines** | When generating code, an AI agent must not create massive single-file dumps. It must keep modifications modular and verify `git diff --stat origin/main < 300`. |
| **Modular File Placement** | Never dump all code into one giant `index.js` or `App.jsx`. Backend code must strictly use `controllers/`, `services/`, `repositories/`, `middlewares/`. Frontend code must strictly use `components/`, `pages/`, `services/`. |
| **No Overwriting Configs** | Do not overwrite database credentials or delete existing documentation without explicit user confirmation. |
| **Role-Based Guards Required** | Every new protected backend endpoint generated by an AI agent must include `authMiddleware` and `roleMiddleware(['student'])` (or appropriate roles). |
| **Rate Limit Preservation** | Any modification to ticket creation endpoints must retain the **5 tickets/student/day** limit check. |

---

## 8. Escalation & Code Review Culture

- **The 4-Hour Rule:** If any developer (especially 1st-year students SK and Gourav) is stuck on a bug or blocker for more than **4 hours (half a day)**, they are required to stop solitary debugging and ping their senior mentor (Ankit or Pragyan).
- **Constructive Reviews:** Reviewers must be kind, clear, and specific. Explain *why* a change is suggested and provide code examples where applicable.
