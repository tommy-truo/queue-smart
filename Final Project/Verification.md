# Team 39 — Final Project Verification

Repository: https://github.com/tommy-truo/queue-smart

Automated checks ran November 30, 2026, on `pete-main` with the QA improvements applied to `dd805b8`, using Node.js 24.20.0. The Chrome and Playwright WebKit walkthroughs used a disposable SQLite database. The dependency audits, proxy checks, and development database migration below are from the November 20 verification on `pete-branch`.

## 1. Code Coverage Report

All 245 backend tests in 15 files pass. Output of `npm run coverage` (Vitest with v8):

| Metric | Covered | Percent |
| --- | --- | --- |
| Statements | 822 / 826 | 99.51% |
| Branches | 439 / 445 | 98.65% |
| Functions | 190 / 190 | 100% |
| Lines | 717 / 721 | 99.44% |

The backend enforces an 80% minimum for all four metrics. The HTML coverage report is generated at `backend/coverage/index.html`.

## 2. Integration and Build Checks

| Check | Result |
| --- | --- |
| Backend tests and coverage | 245 tests pass, including stale leave confirmation, suggestion ranking, deadline filtering, and customer-only access |
| Frontend regression tests | 30 tests in 4 files pass, including slow queue refresh and joining with a selected reminder after viewing suggestions |
| API smoke crawl | 224 HTTP checks pass |
| Chrome and WebKit walkthrough | Verified customer join, live countdown, preference editing, dismissal persistence, requeue, priority editing, keyboard confirmation and history sorting, stale leave protection, filtered admin CSV, and cross-tab logout at desktop and phone widths |
| Accessibility audit | axe reported no violations from the selected WCAG A and AA rules across 11 routes in Chrome and WebKit, including a separate customer state with two active reminders. Browser keyboard tests checked the skip link, field error associations, and focus after dismissing each reminder. The live region changed once per new reminder during polling. |
| Backend TypeScript check | Pass, including the smoke script |
| Frontend production build | Pass |
| Frontend lint | Pass |
| Backend dependency audit | Zero vulnerabilities reported |
| Frontend dependency audit | Zero vulnerabilities reported |
| Development frontend proxy | Login, session lookup, CSV export, logout, and revoked-session rejection passed after the fixes |
| Development database migration | Original column values and rows preserved across all seven existing tables |

The API crawl starts its own server on an available port and uses a temporary SQLite database. It signs in with real session cookies and checks role permissions, queue operations, staff priority, history, notifications, report exports, invalid requests, service renaming, cross-site rejection, session expiry, and logout. It waits for a real background reminder check without customer requests, then restarts the API and checks persisted reminder preferences, dismissal, account, services, history, and session. It removes its temporary database and processes afterward.

The database backup is stored locally at `backend/backups/pre-qa-fixes-2026-11-19.db` and is excluded from Git. The original assignment records and their historical coverage results have not been overwritten.

## 3. QA Fixes

| Area | Changes verified |
| --- | --- |
| Authentication | User ID headers cannot impersonate accounts. Login creates a hashed server session with an HttpOnly cookie. Expiry, rotation, logout, role checks, and cross-site protection are tested. |
| Account isolation | Cross-tab account changes reset account-scoped content. Responses from an earlier session are discarded, including changes during response decoding. |
| Persistence | Migrations upgrade historical schemas. Related writes roll back on failure. History uses immutable service IDs so future service renames or reused names do not transfer its records. |
| Validation | Nulls and invalid body shapes are rejected. Reordering requires a direction. Report dates must be real, ordered calendar dates, with a single service filter. |
| Priority and queue actions | Customers cannot give themselves higher priority. Staff can assign priority. Stale serve/requeue requests return 409 without changing the wrong customer's state. |
| Reporting | Formula-leading CSV text is neutralized and carriage returns are quoted. The hourly metric says “Visits called.” All-zero chart data renders without a crash. |
| Queue updates | Polling lets an in-flight request finish. Manual refresh can replace it. Stale leave confirmations preserve the replacement visit. Staff screens work without a hardcoded seed service ID. |
| UI and accessibility | Customer and administrator queue rows stack on phones. Reminder, leave, and staff priority controls remain in view. The persistent reminder announcement excludes countdown updates. Keyboard dismissal moves focus to the next reminder or main content. History sorting, confirmation dialogs, the live board, and wide report tables support keyboard interaction. |

## 4. Smart Features for the Demo

Smart Queue Reminders use each customer's selected lead time and the current service's elapsed time to send an advance notice when the estimated wait reaches their threshold. The demo uses a six-minute service and a five-minute reminder to show an alert triggering with no staff action after the customer joins. The walkthrough also covers changing the preference, dismissing the banner, and requeueing. See [Smart Queue Reminders](Smart_Reminders.md).

Staff-controlled priority remains available and feeds the live order used by the estimate.

On Join Queue, select a service with past visits and open **Find best time to join**. Show the suggested hours and their typical waits, then enter a **Called by** time to narrow the results. Show that the customer can still choose a reminder and join from the same page.

## 5. Reproduce the Checks

Run from the repository root:

```sh
nvm use
npm run install:all
npm --prefix backend run typecheck
npm --prefix backend run coverage
npm --prefix backend run smoke
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend audit
npm --prefix frontend audit
```

Start the application with `npm run dev`; the frontend runs at http://localhost:3939 and the API at http://localhost:3940.

## 6. Remaining Demo and Submission Checks

- Rehearse the complete team demo on `pete-main`, including the suggested join times and reminder flow. The browser walkthrough covered reminders and the smoke test covered background delivery and restart persistence.
- Confirm spoken announcements with VoiceOver in Safari on the target device. The native session was unavailable during this audit. The Chrome and WebKit checks observed the live region and keyboard focus.
- Download an example CSV from administrator Reports and include it with an explanation of its contents, filters, and administrator-only access in the final submission.
- Include the coverage summary above in the submission.
- Rehearse login, queue interaction, administrator service/queue management, persistence, reporting, and smart reminders with every group member participating.
- Coordinate the final merge into `main`. PRs #20 and #21 track the QA and reminder work that is already included in `pete-main`. The [contribution record](Contribution_Record.md) links the implementation commits.
