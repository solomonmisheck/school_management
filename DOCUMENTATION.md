# Scholar LMS — Modules, Fields & API Reference

This document details every module, the database fields it uses, the access
rules, and the REST endpoints. The module list and fields were chosen from
standard high-school / K-12 LMS feature sets and LMS data models (see README §6).

---

## Data model overview

```
users ──< courses (teacher_id)
users ──< enrollments >── courses
courses ──< assignments ──< submissions >── users (student)
courses ──< attendance >── users (student)
courses ──< announcements (optional; null = school-wide)
```

- `──<` = one-to-many, `>──` = many-to-one. Foreign keys enforced via
  `PRAGMA foreign_keys = ON`. Deleting a course cascades to its enrollments,
  assignments, attendance and announcements.

---

## Module 1 — Users & Authentication

Manages the three roles and login. Passwords are bcrypt-hashed; sessions are
stateless JWTs (7-day expiry) carrying `{ id, role, name }`.

**Table `users`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | auto-increment |
| `full_name` | TEXT | required |
| `email` | TEXT | required, unique (login id) |
| `password_hash` | TEXT | bcrypt hash, never returned to client |
| `role` | TEXT | `admin` \| `teacher` \| `student` |
| `grade_level` | INTEGER | 9–12, for students only |
| `created_at` | TEXT | ISO timestamp |

**Endpoints**

| Method | Path | Access | Purpose |
|--------|------|--------|---------|
| POST | `/api/auth/register` | public | Create account, returns token |
| POST | `/api/auth/login` | public | Authenticate, returns token + user |
| GET | `/api/auth/me` | auth | Current user from token |
| GET | `/api/users?role=` | auth | List users (optionally by role) |
| POST | `/api/users` | admin | Create a user |
| DELETE | `/api/users/:id` | admin | Delete a user |

---

## Module 2 — Courses

A course is a class section taught by one teacher for one grade level.

**Table `courses`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | |
| `title` | TEXT | e.g. "Algebra II" |
| `subject` | TEXT | Mathematics, English, Science… |
| `description` | TEXT | optional |
| `grade_level` | INTEGER | 9–12 |
| `teacher_id` | INTEGER FK → users | the instructor |
| `room` | TEXT | optional |
| `term` | TEXT | e.g. "Fall 2026" |
| `status` | TEXT | `draft` \| `published` \| `archived` |
| `created_at` | TEXT | |

**Access:** admins see all courses; teachers see (and can edit) their own;
students see only courses they are actively enrolled in.

**Endpoints**

| Method | Path | Access |
|--------|------|--------|
| GET | `/api/courses` | auth (scoped by role) |
| GET | `/api/courses/:id` | auth |
| POST | `/api/courses` | teacher/admin |
| PUT | `/api/courses/:id` | teacher (own) / admin |
| DELETE | `/api/courses/:id` | teacher/admin |

---

## Module 3 — Enrollment

Many-to-many link between students and courses (the class roster).

**Table `enrollments`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | |
| `course_id` | INTEGER FK → courses | |
| `student_id` | INTEGER FK → users | |
| `enrolled_at` | TEXT | timestamp |
| `status` | TEXT | `active` \| `dropped` \| `completed` |
| | UNIQUE | (`course_id`, `student_id`) prevents double-enrollment |

**Endpoints**

| Method | Path | Access |
|--------|------|--------|
| GET | `/api/courses/:id/students` | auth |
| POST | `/api/courses/:id/enroll` | teacher/admin |
| DELETE | `/api/courses/:id/enroll/:studentId` | teacher/admin |

---

## Module 4 — Assignments

Work items belonging to a course.

**Table `assignments`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | |
| `course_id` | INTEGER FK → courses | |
| `title` | TEXT | required |
| `description` | TEXT | instructions |
| `type` | TEXT | `homework` \| `quiz` \| `exam` \| `project` |
| `max_points` | INTEGER | default 100 |
| `due_date` | TEXT | YYYY-MM-DD |
| `created_at` | TEXT | |

**Endpoints**

| Method | Path | Access |
|--------|------|--------|
| GET | `/api/courses/:id/assignments` | auth |
| POST | `/api/courses/:id/assignments` | teacher/admin |
| DELETE | `/api/assignments/:id` | teacher/admin |

---

## Module 5 — Submissions & Grading

A student's response to an assignment, plus the teacher's score and feedback.

**Table `submissions`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | |
| `assignment_id` | INTEGER FK → assignments | |
| `student_id` | INTEGER FK → users | |
| `content` | TEXT | text answer or link to work |
| `submitted_at` | TEXT | timestamp |
| `score` | REAL | null = not yet graded |
| `feedback` | TEXT | teacher comment |
| `graded_at` | TEXT | timestamp when graded |
| | UNIQUE | (`assignment_id`, `student_id`) — one submission per student; re-submitting upserts |

**Endpoints**

| Method | Path | Access |
|--------|------|--------|
| POST | `/api/assignments/:id/submit` | student |
| GET | `/api/assignments/:id/submissions` | teacher/admin |
| PUT | `/api/submissions/:id/grade` | teacher/admin |

---

## Module 6 — Gradebook & My Grades

Aggregates submission scores into per-course and per-student views. Averages are
computed as `sum(earned) / sum(possible) × 100`, counting only graded items.

**Endpoints**

| Method | Path | Access | Returns |
|--------|------|--------|---------|
| GET | `/api/courses/:id/gradebook` | teacher/admin | `{ assignments[], rows[] }` — a grade matrix with each student's per-assignment scores and average |
| GET | `/api/my/grades` | student | every assignment in the student's courses with their score & feedback |

---

## Module 7 — Attendance

Daily presence record per student per course.

**Table `attendance`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | |
| `course_id` | INTEGER FK → courses | |
| `student_id` | INTEGER FK → users | |
| `date` | TEXT | YYYY-MM-DD |
| `status` | TEXT | `present` \| `absent` \| `late` \| `excused` |
| `note` | TEXT | optional |
| | UNIQUE | (`course_id`, `student_id`, `date`) — re-marking upserts |

**Endpoints**

| Method | Path | Access |
|--------|------|--------|
| GET | `/api/courses/:id/attendance?date=` | auth |
| POST | `/api/courses/:id/attendance` | teacher/admin (bulk: `{ date, records[] }`) |

---

## Module 8 — Announcements

Course-scoped or school-wide notices.

**Table `announcements`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | INTEGER PK | |
| `course_id` | INTEGER FK → courses | null = school-wide |
| `author_id` | INTEGER FK → users | |
| `title` | TEXT | |
| `body` | TEXT | |
| `created_at` | TEXT | |

**Endpoints**

| Method | Path | Access |
|--------|------|--------|
| GET | `/api/announcements` | auth |
| POST | `/api/announcements` | teacher/admin |

---

## Module 9 — Dashboard

`GET /api/dashboard` (auth) returns role-specific counts:

- **admin:** students, teachers, courses, announcements
- **teacher:** courses, students, assignments, ungraded submissions
- **student:** courses, assignments, submitted, graded

---

## Authentication & authorization summary

- Every `/api` route except `register`, `login` and `health` requires a
  `Authorization: Bearer <token>` header (`requireAuth`).
- Write operations are gated by `requireRole(...)`. Examples:
  - Only **students** can submit work.
  - Only **teachers/admins** can create courses/assignments, grade, mark
    attendance, and post announcements.
  - Only **admins** can manage users.
- Teachers are additionally restricted to **their own** courses on update.

## Error format

All errors return JSON `{ "error": "message" }` with an appropriate status:
`400` (validation), `401` (no/invalid token), `403` (wrong role), `404`
(not found), `409` (conflict, e.g. duplicate email/enrollment).
