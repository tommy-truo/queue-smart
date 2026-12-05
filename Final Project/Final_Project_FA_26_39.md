# Team 39 Final Project

Megan A Cowan (Darkgirl2442), Charles Mccallum (Muuurbles), Pete Sankar (mcisaura), Tommy Truong (tommy-truo)

## 1. GitHub Repository Link
https://github.com/tommy-truo/queue-smart

- The frontend is in `frontend/` (React and TypeScript).
- The backend API is in `backend/` (Node, Express and TypeScript).
- The SQLite database code is in `backend/src/db.ts`. The modules in `backend/src/modules/` read and write it.
- Unit tests are in `backend/tests/`.
- The README explains how to run the app and lists the demo logins.

## 2. Code Coverage Report

All 146 tests in 11 files pass. Output of `npm run coverage` from `backend/` (Vitest with v8):

| Metric     | Covered   | Percent |
| ---------- | --------- | ------- |
| Statements | 586 / 590 | 99.32%  |
| Branches   | 288 / 294 | 97.95%  |
| Functions  | 131 / 131 | 100%    |
| Lines      | 515 / 519 | 99.22%  |

![Coverage report](coverage_report.png)
