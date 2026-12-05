# Team 39 Final Project

Megan A Cowan (Darkgirl2442), Charles Mccallum (Muuurbles), Pete Sankar (mcisaura), Tommy Truong (tommy-truo)

## 1. GitHub Repository Link
https://github.com/tommy-truo/queue-smart

- The frontend is in `frontend/` (React and TypeScript).
- The backend API is in `backend/` (Node, Express and TypeScript).
- The SQLite database code is in `backend/src/db.ts` and `backend/src/migrations.ts`. The modules in `backend/src/modules/` read and write it.
- Backend tests are in `backend/tests/` and frontend tests are in `frontend/tests/`.
- The README explains how to run the app and lists the demo logins.

## 2. Code Coverage Report

All 249 backend tests in 15 files pass. Output of `npm run coverage` from `backend/` (Vitest with v8):

| Metric     | Covered   | Percent |
| ---------- | --------- | ------- |
| Statements | 824 / 828 | 99.51%  |
| Branches   | 442 / 448 | 98.66%  |
| Functions  | 191 / 191 | 100%    |
| Lines      | 719 / 723 | 99.44%  |

![Coverage report](coverage_report.png)

## 3. Smart Features

QueueSmart has four rules-based smart features. None of them needs machine learning; each one uses data the system already stores.

### Suggested best time to join (Tommy Truong)

- **What makes it smart:** After a customer picks a service on Join Queue, **Find best time to join** looks at past visits for that service and shows the three hours of the day with the shortest average wait (from joining until being called). An optional **Called by** time hides hours that would usually be too late.
- **User experience:** Customers can come back at a quieter time instead of waiting in a long line.
- **Integration:** It reads served `QueueEntry` rows from the database through `GET /api/suggestions`. It is customer-only and does not change the live wait estimate.

### Alternative service recommendation (Megan A Cowan)

- **What makes it smart:** When the service a customer wants has a long wait, QueueSmart compares it with the other open services and recommends one with a shorter estimated wait.
- **User experience:** Customers who could be helped elsewhere see a quicker option before they commit to a long line, which also spreads people more evenly across services.
- **Integration:** It uses the wait estimates QueueSmart already calculates for each open service from the live queues and each service's expected duration, so the recommendation always matches the waits shown on the queue screens.

### Rules-based priority (Charles McCallum)

- **What makes it smart:** The server decides a customer's priority when they join. If staff removed them from the same service earlier that day (for example, they missed their call), they rejoin as **high** priority and go ahead of everyone except the person being served. Everyone else joins as **medium**.
- **User experience:** Someone who missed their turn does not have to start over at the back of the line. Customers cannot raise their own priority, because the server ignores any priority they send.
- **Integration:** The rule (`priorityFor` in `backend/src/modules/queue.ts`) reads the History table's `removed` outcomes and feeds the existing priority ordering. Staff can still change a priority by hand.

### Smart queue reminders (Pete Sankar)

- **What makes it smart:** Customers choose to be reminded 5, 10 or 15 minutes before their turn. The estimate is recalculated from the line ahead of them, the service's expected duration and how long the current person has been served, instead of a fixed timer.
- **User experience:** Customers can step away and get a banner and saved notification when it is time to come back, without checking their position.
- **Integration:** The preference and delivery state are saved on each queue entry in SQLite. A background check every 30 seconds and every queue change re-evaluate reminders, and they use the existing Notification table. More detail is in `Final Project/Smart_Reminders.md`.

## 4. Report Generation Example

Example file: `Final Project/service-activity.csv` (Service activity report, 2026-09-01 to 2026-11-30, all services, from the demo data).

```
Service,Expected duration (min),Priority,Queue status,Waiting now,Served,Left,Removed,Average wait (min)
Academic Advising,15,high,open,5,90,21,5,16
Financial Aid Help Desk,10,medium,open,5,126,11,10,11
IT Support,20,low,open,5,120,12,6,23
Student ID Office,5,low,closed,0,105,11,7,5
Registrar's Office,10,medium,open,4,125,9,8,12
Career Center,20,low,open,4,107,15,9,22

Average wait by time of day
Hour (0-23),Visits called,Average wait (min)
9,83,9
10,90,17
11,83,22
12,89,15
13,81,21
14,73,17
15,95,11
16,74,7
```

- **How it was generated:** An administrator opens **Reports**, chooses **Service activity**, sets the **From** and **To** dates (and optionally one service), and clicks **Download CSV**. The page calls `GET /api/reports/services?from=...&to=...&format=csv`, and the backend builds the file from the SQLite tables.
- **What data it includes:** Each service's details (expected duration, priority, open or closed), how many people are waiting now, how many were served, left or removed in the date range, and the average wait in minutes. A second section gives the number of visits called and the average wait for each hour of the day. The **User participation** report lists each customer, their email, the service, the date and the outcome.
- **Who can access it:** Only administrators. The report routes require the admin role, and customers and employees get a 403 error. The Reports page is only in the administrator menu.

## 5. Team Contributions

| Group Member Name | What is your contribution? | Discussion Notes |
| --- | --- | --- |
| Megan A Cowan | Added the alternative service recommendation, which suggests another open service with a shorter estimated wait. Added extra input validation for email, name, password and phone to registration and login, and added routes for the user and employee settings pages. | Reused the existing wait estimates and service list. |
| Charles McCallum | Added rules-based priority: the server assigns priority when a customer joins, and customers removed from the same service earlier that day rejoin as high priority. Showed the signed-in user's name in the header. Updated the final coverage report and submission document. | Reused the existing priority ordering and History table. Verified with backend tests. |
| Pete Sankar | Added smart queue reminders. Replaced user ID headers with server sessions, added database migrations and transactions with rollback, fixed report validation and CSV safety, added staff priority controls, queue refresh and stale-action protection, frontend tests, and an HTTP check script. | Verified with backend and frontend tests and a 200-check HTTP crawl, including persistence across an API restart. |
| Tommy Truong | Added the suggested best time to join on the Join Queue page, with the suggestion API and tests. | Reused the existing queue visit times and the same wait measurement as the admin wait-by-hour report. |

Each member's commit links are in `Final Project/Contribution_Record.md`.
