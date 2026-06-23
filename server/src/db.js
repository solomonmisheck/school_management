// Database layer — uses Node's built-in SQLite (node:sqlite), so there is no
// native module to compile and nothing external to install or run.
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, '..', 'lms.db');

export const db = new DatabaseSync(DB_PATH);

// Enforce foreign keys (off by default in SQLite).
db.exec('PRAGMA foreign_keys = ON;');

// --- Schema -----------------------------------------------------------------
// Every table and its fields are documented in DOCUMENTATION.md.
export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name     TEXT    NOT NULL,
      email         TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL CHECK (role IN ('admin','teacher','student')),
      grade_level   INTEGER,                 -- 9..12, for students
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      title         TEXT    NOT NULL,
      subject       TEXT    NOT NULL,         -- Math, Science, English, ...
      description   TEXT,
      grade_level   INTEGER NOT NULL,         -- 9..12
      teacher_id    INTEGER NOT NULL REFERENCES users(id),
      room          TEXT,
      term          TEXT,                      -- e.g. "Fall 2026"
      status        TEXT    NOT NULL DEFAULT 'published'
                    CHECK (status IN ('draft','published','archived')),
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id     INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id    INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
      enrolled_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      status        TEXT    NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','dropped','completed')),
      UNIQUE (course_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id     INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      title         TEXT    NOT NULL,
      description   TEXT,
      type          TEXT    NOT NULL DEFAULT 'homework'
                    CHECK (type IN ('homework','quiz','exam','project')),
      max_points    INTEGER NOT NULL DEFAULT 100,
      due_date      TEXT,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id    INTEGER NOT NULL REFERENCES users(id)       ON DELETE CASCADE,
      content       TEXT,                       -- text answer or link to work
      submitted_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      score         REAL,                       -- graded score (null = ungraded)
      feedback      TEXT,
      graded_at     TEXT,
      UNIQUE (assignment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id     INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id    INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
      date          TEXT    NOT NULL,           -- YYYY-MM-DD
      status        TEXT    NOT NULL DEFAULT 'present'
                    CHECK (status IN ('present','absent','late','excused')),
      note          TEXT,
      UNIQUE (course_id, student_id, date)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id     INTEGER REFERENCES courses(id) ON DELETE CASCADE, -- null = school-wide
      author_id     INTEGER NOT NULL REFERENCES users(id),
      title         TEXT    NOT NULL,
      body          TEXT    NOT NULL,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- School-management domain tables. These start EMPTY so the dashboard
    -- counts read 0 on a new system and only change as records are added or
    -- deleted through the Students / Classes / Staff / Parents modules.
    CREATE TABLE IF NOT EXISTS school_classes (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS school_students (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      admission_no   TEXT,
      full_name      TEXT    NOT NULL,
      gender         TEXT    CHECK (gender IN ('male','female','other')),
      category       TEXT    CHECK (category IN ('boarding','day')),
      class_name     TEXT,
      guardian_name  TEXT,
      guardian_phone TEXT,
      status         TEXT    NOT NULL DEFAULT 'active'
                     CHECK (status IN ('active','transferred','alumni')),
      created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS school_staff (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name     TEXT    NOT NULL,
      role          TEXT,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS school_parents (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name     TEXT    NOT NULL,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Add columns that may be missing on databases created by an earlier schema.
  ensureColumns('school_students', [
    ['admission_no', 'admission_no TEXT'],
    ['gender', 'gender TEXT'],
    ['category', 'category TEXT'],
    ['class_name', 'class_name TEXT'],
    ['guardian_name', 'guardian_name TEXT'],
    ['guardian_phone', 'guardian_phone TEXT'],
    ['status', "status TEXT NOT NULL DEFAULT 'active'"],
    ['transfer_date', 'transfer_date TEXT'],
    ['transfer_reason', 'transfer_reason TEXT'],
    ['transfer_to_school', 'transfer_to_school TEXT'],
    ['alumni_year', 'alumni_year TEXT'],
  ]);
  ensureColumns('school_classes', [
    ['stream', 'stream TEXT'],
    ['level', 'level TEXT'],
    ['class_teacher', 'class_teacher TEXT'],
  ]);
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_students_adm
           ON school_students(admission_no) WHERE admission_no IS NOT NULL;`);
}

// Lightweight migration: add any of `columns` ([name, ddl]) not already present.
function ensureColumns(table, columns) {
  const existing = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  for (const [name, ddl] of columns) {
    if (!existing.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}
