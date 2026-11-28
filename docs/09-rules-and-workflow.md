# Campus Helpdesk — Team Rules & Git Workflow

## 1. Core Engineering & Security Rules

All members of the Campus Helpdesk development team (Ankit, Pragyan, SK, and Gourav) must adhere to these foundational rules without exception:

| Rule Category | Mandatory Directive | Enforcement Mechanism |
| :--- | :--- | :--- |
| **Role Authorization** | Every protected endpoint must check and enforce the user's role (`student`, `staff`, `hod`). | Automated RBAC middleware (`role.middleware.js`). Unprotected routes fail CI tests. |
| **Abuse Prevention** | Rate limit ticket creation to **maximum 5 tickets per student per day**. | Pre-creation database check & 429 response interceptor. |
| **Input Validation** | Validate and sanitize all user input before processing. | Strict Zod schemas on every request payload. |
| **Secrets & Credentials** | **Never commit passwords, JWT secrets, or API keys** to GitHub. | `.env` listed in `.gitignore`. Commit only `.env.example`. Pre-commit hooks block secret patterns. |
| **Main Branch Integrity** | **Nobody pushes directly to `main`**. All changes go through branches and PRs. | GitHub branch protection rules enabled on `main`. Direct pushes disabled. |
| **PR Size Limits** | One task = One branch = One Pull Request, strictly **under 300 changed lines**. | PRs larger than 300 lines will be requested to be split into smaller units. |
| **Peer Reviews** | Every PR requires **at least one teammate approval** before Squash and Merge. | Enforced by GitHub PR branch protection settings. |
| **Escalation & Help** | **Stuck for more than half a day (4 hours)? Ask immediately.** | Slack/WhatsApp team ping; Ankit or Pragyan will schedule a 15-min pairing session. |
| **Code Review Culture** | **Be kind, constructive, and specific** in pull request reviews. | Review comments must highlight the "why" and offer clear improvement suggestions. |

---

## 2. Standard Git Workflow & Branching Strategy

```mermaid
gitGraph
    commit id: "Initial setup"
    branch feature/student-form
    checkout feature/student-form
    commit id: "Add category dropdown"
    commit id: "Add photo upload input"
    checkout main
    merge feature/student-form id: "Squash & Merge PR #1"
    branch feature/auth-middleware
    checkout feature/auth-middleware
    commit id: "Add JWT verify middleware"
    commit id: "Add role guard check"
    checkout main
    merge feature/auth-middleware id: "Squash & Merge PR #2"
```

### 2.1. Step-by-Step Command Cheatsheet

Whenever beginning work on a new feature or bugfix:

```bash
# 1. Ensure your local main branch is completely up to date
git checkout main
git pull origin main

# 2. Create and switch to your feature branch
git checkout -b feature/<task-name>
# Examples:
#   git checkout -b feature/ticket-form
#   git checkout -b feature/48h-sla-cron
#   git checkout -b feature/seed-departments

# 3. Stage changes and write a clear, imperative commit message
git add .
git commit -m "Add ticket form with photo upload and category picker"

# 4. Push the branch to GitHub
git push -u origin feature/<task-name>

# 5. Open a Pull Request on GitHub and assign a peer reviewer
```

---

## 3. Branch Naming Conventions

- **New Features:** `feature/<short-description>` (e.g., `feature/ticket-form`, `feature/staff-queue`)
- **Bug Fixes:** `fix/<short-description>` (e.g., `fix/sla-cron-timezone`, `fix/rate-limit-check`)
- **Testing & QA:** `test/<short-description>` (e.g., `test/ticket-api-integration`)
- **Documentation:** `docs/<short-description>` (e.g., `docs/api-specs`)

---

## 4. Pull Request (PR) Quality Checklist

Before submitting a Pull Request for review, verify:
- [ ] PR changes are under 300 lines of code.
- [ ] No `.env`, secret keys, or local database credentials are included.
- [ ] Code follows standard formatting and includes no unused imports or commented-out code.
- [ ] Added or updated endpoints have been verified using Postman or unit tests.
- [ ] PR description clearly explains:
  - What was changed
  - How to test it locally
  - Screenshot of UI or terminal output (if applicable)

---

## 5. Peer Review Guidelines

- **For Senior Developers (Ankit & Pragyan):** Review PRs from SK and Gourav with educational guidance. Explain architectural principles, point out edge cases (e.g., null pointers, unhandled async rejections), and validate adherence to the 300-line rule.
- **For 1st-Year Students (SK & Gourav):** Review PRs from Ankit and Pragyan to understand how senior code is written, ask questions in comments whenever something is unfamiliar, and test the branch locally before approving.
- **Merge Strategy:** Always select **Squash and Merge** on GitHub to maintain a clean, linear git history on the `main` branch.
