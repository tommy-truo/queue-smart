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
