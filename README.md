# 🎓 Scholar LMS — High School Learning Management System

A full-stack Learning Management System (LMS) for high-school (grades 9–12),
built with **React** (frontend) and **Node.js + Express + SQLite** (backend).
It supports three roles — **admin**, **teacher**, **student** — and covers the
core LMS modules: users, courses, enrollment, assignments, submissions &
grading, a gradebook, attendance, announcements, and a role-aware dashboard.

> The choice of modules and database fields is based on common K-12 / high-school
> LMS feature sets and standard LMS data models. See **Sources** at the bottom.

---

## 1. Tech stack & why

| Layer        | Choice                                   | Why |
|--------------|------------------------------------------|-----|
| Frontend     | React 18 + Vite + React Router           | Fast dev server, SPA routing, component model |
| Styling      | Plain CSS (no framework)                 | Zero extra dependencies, fully offline |
| Backend      | Node.js + Express                        | Minimal, well-known REST framework |
| Database     | SQLite via **`node:sqlite`** (built into Node ≥ 22) | No native compilation, no DB server to install |
| Auth         | JWT (`jsonwebtoken`) + `bcryptjs`        | Stateless tokens, hashed passwords, role-based access |

Everything runs locally with **no external services** — the database is a single
`server/lms.db` file created on first run.

---

## 2. Project structure

```
React/
├── README.md                ← this file (setup + build steps)
├── DOCUMENTATION.md          ← modules, fields, API reference, data model
├── server/                   ← Express REST API
│   ├── package.json
│   ├── lms.db                ← SQLite database (created on first run)
│   └── src/
│       ├── db.js             ← DB connection + schema (all tables/fields)
│       ├── auth.js           ← JWT signing + auth/role middleware
│       ├── seed.js           ← demo data (users, courses, grades…)
│       └── server.js         ← all REST routes
└── client/                   ← React single-page app
    ├── package.json
    ├── vite.config.js        ← dev server (calls API directly via CORS)
    ├── index.html
    └── src/
        ├── main.jsx          ← app entry
        ├── App.jsx           ← routes + role-protected gates
        ├── api.js            ← fetch wrapper (attaches JWT)
        ├── styles.css
        ├── context/AuthContext.jsx   ← login/logout/current-user state
        ├── components/Layout.jsx      ← sidebar + topbar shell
        └── pages/            ← Login, Dashboard, Courses, CourseDetail,
                                 Announcements, Grades, Users
```

---

## 3. Setup — run it in 4 steps

> Requires **Node.js ≥ 22** (for built-in `node:sqlite`). Check with `node --version`.

### Step 1 — Start the backend

```bash
cd server
npm install          # installs express, cors, bcryptjs, jsonwebtoken
npm run seed         # creates lms.db and loads demo data
npm start            # API on http://localhost:4000
```

### Step 2 — Start the frontend (in a second terminal)

```bash
cd client
npm install          # installs react, react-router, vite
npm run dev          # app on http://localhost:5173
```

The React app calls the API directly at `http://localhost:4000` (CORS is
enabled on the server). Open **http://localhost:5173** in your browser.
To point the client at a different backend, set `VITE_API_URL`, e.g.
`VITE_API_URL=http://localhost:4000/api npm run dev`.

### Step 3 — Log in with a demo account

| Role    | Email               | Password      |
|---------|---------------------|---------------|
| Admin   | `admin@school.edu`  | `password123` |
| Teacher | `newton@school.edu` | `password123` |
| Student | `sam@school.edu`    | `password123` |

### Step 4 — Build for production (optional)

```bash
cd client && npm run build      # outputs static files to client/dist/
```

Serve `client/dist` from any static host and point it at the running API.

---

## 4. How it was built (step-by-step log)

1. **Researched LMS requirements** — surveyed K-12 / high-school LMS feature
   lists and standard LMS database models to decide the modules and fields
   (see Sources).
2. **Chose the stack** — React + Vite frontend; Express + `node:sqlite`
   backend so there is nothing to compile or install beyond npm packages.
3. **Designed the data model** — 7 tables (`users`, `courses`, `enrollments`,
   `assignments`, `submissions`, `attendance`, `announcements`) with foreign
   keys and check constraints. Defined in [`server/src/db.js`](server/src/db.js).
4. **Built authentication** — register/login issue JWTs; passwords hashed with
   bcrypt; `requireAuth` / `requireRole` middleware guard every route
   ([`server/src/auth.js`](server/src/auth.js)).
5. **Implemented the REST API** — one route group per module, with role checks
   (e.g. only teachers/admins create courses & grade work)
   ([`server/src/server.js`](server/src/server.js)).
6. **Wrote a seed script** — demo users, two courses, enrollments, assignments,
   graded submissions, attendance and announcements
   ([`server/src/seed.js`](server/src/seed.js)).
7. **Built the React client** — auth context + token storage, role-filtered
   navigation, and a page per module. Course detail uses tabs
   (Assignments / Roster / Attendance / Gradebook).
8. **Verified end-to-end** — seeded the DB, exercised login, gradebook
   aggregation, submission + grading, and confirmed role guards return
   401/403 correctly; built the frontend with `vite build`.

---

## 5. Modules at a glance

| Module | Who can use it | What it does |
|--------|----------------|--------------|
| **Dashboard** | all | Role-specific summary counts |
| **Users** | admin | Create/list/delete admins, teachers, students |
| **Courses** | all (scoped) | Create courses; students see only their enrolled courses |
| **Enrollment** | teacher/admin | Add/remove students from a course roster |
| **Assignments** | teacher/admin create; students view | Homework, quiz, exam, project with due dates & points |
| **Submissions & Grading** | students submit; teachers grade | Submit work, receive score + feedback |
| **Gradebook** | teacher/admin | Per-course grade matrix with computed averages |
| **My Grades** | student | All grades across enrolled courses |
| **Attendance** | teacher/admin | Mark present/absent/late/excused per date |
| **Announcements** | teacher/admin post; all read | Course or school-wide notices |

Full field-by-field details and the complete API reference are in
**[DOCUMENTATION.md](DOCUMENTATION.md)**.

---

## 6. Sources used for module/field research

- [PowerSchool — K-12 LMS Guide](https://www.powerschool.com/blog/learning-management-system/)
- [Skolera — LMS for Schools](https://skolera.com/en/blog/learning-management-systems-for-schools/)
- [GeeksforGeeks — How to Design a Database for an LMS](https://www.geeksforgeeks.org/sql/how-to-design-a-database-for-learning-management-system-lms/)
- [Red Gate — Database Design for a Learning Management System](https://www.red-gate.com/blog/database-design-management-system/)
- [Moodle — LMS for K-12](https://moodle.com/solutions/k-12/)
