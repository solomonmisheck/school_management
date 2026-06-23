import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { db, initSchema } from './db.js';
import { signToken, requireAuth, requireRole } from './auth.js';

initSchema();

const app = express();
app.use(cors());
app.use(express.json());

// Small helpers around the synchronous node:sqlite API.
const get = (sql, ...p) => db.prepare(sql).get(...p);
const all = (sql, ...p) => db.prepare(sql).all(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

const publicUser = (u) =>
  u && { id: u.id, full_name: u.full_name, email: u.email, role: u.role, grade_level: u.grade_level };

// ===========================================================================
// AUTH
// ===========================================================================
app.post('/api/auth/register', (req, res) => {
  const { full_name, email, password, role = 'student', grade_level } = req.body || {};
  if (!full_name || !email || !password)
    return res.status(400).json({ error: 'full_name, email and password are required' });
  if (!['admin', 'teacher', 'student'].includes(role))
    return res.status(400).json({ error: 'Invalid role' });
  if (get('SELECT id FROM users WHERE email = ?', email))
    return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 10);
  const info = run(
    'INSERT INTO users (full_name, email, password_hash, role, grade_level) VALUES (?,?,?,?,?)',
    full_name, email, hash, role, grade_level ?? null
  );
  const user = get('SELECT * FROM users WHERE id = ?', info.lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = get('SELECT * FROM users WHERE email = ?', email);
  if (!user || !bcrypt.compareSync(password || '', user.password_hash))
    return res.status(401).json({ error: 'Invalid email or password' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(get('SELECT * FROM users WHERE id = ?', req.user.id)) });
});

// ===========================================================================
// USERS (admin manages everyone; anyone authenticated can list teachers/students)
// ===========================================================================
app.get('/api/users', requireAuth, (req, res) => {
  const { role } = req.query;
  const rows = role
    ? all('SELECT * FROM users WHERE role = ? ORDER BY full_name', role)
    : all('SELECT * FROM users ORDER BY role, full_name');
  res.json(rows.map(publicUser));
});

app.post('/api/users', requireAuth, requireRole('admin'), (req, res) => {
  const { full_name, email, password, role, grade_level } = req.body || {};
  if (!full_name || !email || !password || !role)
    return res.status(400).json({ error: 'full_name, email, password and role are required' });
  if (get('SELECT id FROM users WHERE email = ?', email))
    return res.status(409).json({ error: 'Email already registered' });
  const info = run(
    'INSERT INTO users (full_name, email, password_hash, role, grade_level) VALUES (?,?,?,?,?)',
    full_name, email, bcrypt.hashSync(password, 10), role, grade_level ?? null
  );
  res.status(201).json(publicUser(get('SELECT * FROM users WHERE id = ?', info.lastInsertRowid)));
});

app.delete('/api/users/:id', requireAuth, requireRole('admin'), (req, res) => {
  run('DELETE FROM users WHERE id = ?', req.params.id);
  res.json({ ok: true });
});

// ===========================================================================
// COURSES
// ===========================================================================
app.get('/api/courses', requireAuth, (req, res) => {
  const base = `
    SELECT c.*, u.full_name AS teacher_name,
           (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status='active') AS student_count
    FROM courses c JOIN users u ON u.id = c.teacher_id`;
  let rows;
  if (req.user.role === 'student') {
    // Only courses the student is enrolled in.
    rows = all(
      `${base} JOIN enrollments en ON en.course_id = c.id
       WHERE en.student_id = ? AND en.status='active' ORDER BY c.title`,
      req.user.id
    );
  } else if (req.user.role === 'teacher') {
    rows = all(`${base} WHERE c.teacher_id = ? ORDER BY c.title`, req.user.id);
  } else {
    rows = all(`${base} ORDER BY c.title`);
  }
  res.json(rows);
});

app.get('/api/courses/:id', requireAuth, (req, res) => {
  const course = get(
    `SELECT c.*, u.full_name AS teacher_name
     FROM courses c JOIN users u ON u.id = c.teacher_id WHERE c.id = ?`,
    req.params.id
  );
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course);
});

app.post('/api/courses', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const { title, subject, description, grade_level, teacher_id, room, term, status } = req.body || {};
  if (!title || !subject || !grade_level)
    return res.status(400).json({ error: 'title, subject and grade_level are required' });
  // Teachers may only create courses for themselves.
  const owner = req.user.role === 'teacher' ? req.user.id : (teacher_id ?? req.user.id);
  const info = run(
    `INSERT INTO courses (title, subject, description, grade_level, teacher_id, room, term, status)
     VALUES (?,?,?,?,?,?,?,?)`,
    title, subject, description ?? null, grade_level, owner, room ?? null, term ?? null,
    status ?? 'published'
  );
  res.status(201).json(get('SELECT * FROM courses WHERE id = ?', info.lastInsertRowid));
});

app.put('/api/courses/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const course = get('SELECT * FROM courses WHERE id = ?', req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (req.user.role === 'teacher' && course.teacher_id !== req.user.id)
    return res.status(403).json({ error: 'Not your course' });
  const f = { ...course, ...req.body };
  run(
    `UPDATE courses SET title=?, subject=?, description=?, grade_level=?, room=?, term=?, status=? WHERE id=?`,
    f.title, f.subject, f.description, f.grade_level, f.room, f.term, f.status, req.params.id
  );
  res.json(get('SELECT * FROM courses WHERE id = ?', req.params.id));
});

app.delete('/api/courses/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  run('DELETE FROM courses WHERE id = ?', req.params.id);
  res.json({ ok: true });
});

// ===========================================================================
// ENROLLMENTS
// ===========================================================================
app.get('/api/courses/:id/students', requireAuth, (req, res) => {
  const rows = all(
    `SELECT u.id, u.full_name, u.email, u.grade_level, e.status, e.enrolled_at
     FROM enrollments e JOIN users u ON u.id = e.student_id
     WHERE e.course_id = ? ORDER BY u.full_name`,
    req.params.id
  );
  res.json(rows);
});

app.post('/api/courses/:id/enroll', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const { student_id } = req.body || {};
  if (!student_id) return res.status(400).json({ error: 'student_id is required' });
  try {
    run('INSERT INTO enrollments (course_id, student_id) VALUES (?,?)', req.params.id, student_id);
  } catch {
    return res.status(409).json({ error: 'Student already enrolled' });
  }
  res.status(201).json({ ok: true });
});

app.delete('/api/courses/:id/enroll/:studentId', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  run('DELETE FROM enrollments WHERE course_id = ? AND student_id = ?', req.params.id, req.params.studentId);
  res.json({ ok: true });
});

// ===========================================================================
// ASSIGNMENTS
// ===========================================================================
app.get('/api/courses/:id/assignments', requireAuth, (req, res) => {
  res.json(all('SELECT * FROM assignments WHERE course_id = ? ORDER BY due_date', req.params.id));
});

app.post('/api/courses/:id/assignments', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const { title, description, type, max_points, due_date } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title is required' });
  const info = run(
    `INSERT INTO assignments (course_id, title, description, type, max_points, due_date)
     VALUES (?,?,?,?,?,?)`,
    req.params.id, title, description ?? null, type ?? 'homework', max_points ?? 100, due_date ?? null
  );
  res.status(201).json(get('SELECT * FROM assignments WHERE id = ?', info.lastInsertRowid));
});

app.delete('/api/assignments/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  run('DELETE FROM assignments WHERE id = ?', req.params.id);
  res.json({ ok: true });
});

// ===========================================================================
// SUBMISSIONS & GRADING
// ===========================================================================
// Student submits work for an assignment (upsert).
app.post('/api/assignments/:id/submit', requireAuth, requireRole('student'), (req, res) => {
  const { content } = req.body || {};
  run(
    `INSERT INTO submissions (assignment_id, student_id, content)
     VALUES (?,?,?)
     ON CONFLICT(assignment_id, student_id)
     DO UPDATE SET content = excluded.content, submitted_at = datetime('now')`,
    req.params.id, req.user.id, content ?? ''
  );
  res.status(201).json({ ok: true });
});

// List submissions for an assignment (teacher/admin view).
app.get('/api/assignments/:id/submissions', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const rows = all(
    `SELECT s.*, u.full_name AS student_name
     FROM submissions s JOIN users u ON u.id = s.student_id
     WHERE s.assignment_id = ? ORDER BY u.full_name`,
    req.params.id
  );
  res.json(rows);
});

// Teacher grades a submission.
app.put('/api/submissions/:id/grade', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const { score, feedback } = req.body || {};
  run(
    `UPDATE submissions SET score = ?, feedback = ?, graded_at = datetime('now') WHERE id = ?`,
    score ?? null, feedback ?? null, req.params.id
  );
  res.json(get('SELECT * FROM submissions WHERE id = ?', req.params.id));
});

// ===========================================================================
// GRADEBOOK — per-course grade matrix and per-student summary.
// ===========================================================================
app.get('/api/courses/:id/gradebook', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const students = all(
    `SELECT u.id, u.full_name FROM enrollments e JOIN users u ON u.id = e.student_id
     WHERE e.course_id = ? AND e.status='active' ORDER BY u.full_name`,
    req.params.id
  );
  const assignments = all('SELECT * FROM assignments WHERE course_id = ? ORDER BY due_date', req.params.id);
  const subs = all(
    `SELECT s.* FROM submissions s JOIN assignments a ON a.id = s.assignment_id WHERE a.course_id = ?`,
    req.params.id
  );
  const rows = students.map((st) => {
    const grades = {};
    let earned = 0, possible = 0;
    for (const a of assignments) {
      const sub = subs.find((s) => s.student_id === st.id && s.assignment_id === a.id);
      grades[a.id] = sub ? sub.score : null;
      if (sub && sub.score != null) { earned += sub.score; possible += a.max_points; }
    }
    const pct = possible ? Math.round((earned / possible) * 1000) / 10 : null;
    return { student_id: st.id, student_name: st.full_name, grades, average: pct };
  });
  res.json({ assignments, rows });
});

// A student's own grades across all courses.
app.get('/api/my/grades', requireAuth, requireRole('student'), (req, res) => {
  const rows = all(
    `SELECT c.title AS course, a.title AS assignment, a.type, a.max_points,
            s.score, s.feedback, s.graded_at
     FROM assignments a
     JOIN courses c ON c.id = a.course_id
     JOIN enrollments e ON e.course_id = c.id AND e.student_id = ?
     LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = ?
     ORDER BY c.title, a.due_date`,
    req.user.id, req.user.id
  );
  res.json(rows);
});

// ===========================================================================
// ATTENDANCE
// ===========================================================================
app.get('/api/courses/:id/attendance', requireAuth, (req, res) => {
  const { date } = req.query;
  const rows = date
    ? all('SELECT * FROM attendance WHERE course_id = ? AND date = ?', req.params.id, date)
    : all('SELECT * FROM attendance WHERE course_id = ? ORDER BY date DESC', req.params.id);
  res.json(rows);
});

// Bulk record attendance for a date: body = { date, records: [{student_id, status, note}] }
app.post('/api/courses/:id/attendance', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const { date, records = [] } = req.body || {};
  if (!date) return res.status(400).json({ error: 'date is required' });
  for (const r of records) {
    run(
      `INSERT INTO attendance (course_id, student_id, date, status, note)
       VALUES (?,?,?,?,?)
       ON CONFLICT(course_id, student_id, date)
       DO UPDATE SET status = excluded.status, note = excluded.note`,
      req.params.id, r.student_id, date, r.status ?? 'present', r.note ?? null
    );
  }
  res.status(201).json({ ok: true, count: records.length });
});

// ===========================================================================
// ANNOUNCEMENTS
// ===========================================================================
app.get('/api/announcements', requireAuth, (req, res) => {
  // School-wide + announcements for courses the user is involved in.
  const rows = all(
    `SELECT an.*, u.full_name AS author_name, c.title AS course_title
     FROM announcements an
     JOIN users u ON u.id = an.author_id
     LEFT JOIN courses c ON c.id = an.course_id
     ORDER BY an.created_at DESC LIMIT 50`
  );
  res.json(rows);
});

app.post('/api/announcements', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const { title, body, course_id } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'title and body are required' });
  const info = run(
    'INSERT INTO announcements (course_id, author_id, title, body) VALUES (?,?,?,?)',
    course_id ?? null, req.user.id, title, body
  );
  res.status(201).json(get('SELECT * FROM announcements WHERE id = ?', info.lastInsertRowid));
});

// ===========================================================================
// DASHBOARD — role-aware summary counts.
// ===========================================================================
app.get('/api/dashboard', requireAuth, (req, res) => {
  const { role, id } = req.user;
  if (role === 'admin') {
    return res.json({
      role,
      students: get("SELECT COUNT(*) n FROM users WHERE role='student'").n,
      teachers: get("SELECT COUNT(*) n FROM users WHERE role='teacher'").n,
      courses: get('SELECT COUNT(*) n FROM courses').n,
      announcements: get('SELECT COUNT(*) n FROM announcements').n,
    });
  }
  if (role === 'teacher') {
    return res.json({
      role,
      courses: get('SELECT COUNT(*) n FROM courses WHERE teacher_id = ?', id).n,
      students: get(
        `SELECT COUNT(DISTINCT e.student_id) n FROM enrollments e
         JOIN courses c ON c.id = e.course_id WHERE c.teacher_id = ?`, id
      ).n,
      assignments: get(
        `SELECT COUNT(*) n FROM assignments a JOIN courses c ON c.id = a.course_id
         WHERE c.teacher_id = ?`, id
      ).n,
      ungraded: get(
        `SELECT COUNT(*) n FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN courses c ON c.id = a.course_id
         WHERE c.teacher_id = ? AND s.score IS NULL`, id
      ).n,
    });
  }
  // student
  return res.json({
    role,
    courses: get("SELECT COUNT(*) n FROM enrollments WHERE student_id = ? AND status='active'", id).n,
    assignments: get(
      `SELECT COUNT(*) n FROM assignments a
       JOIN enrollments e ON e.course_id = a.course_id
       WHERE e.student_id = ?`, id
    ).n,
    submitted: get('SELECT COUNT(*) n FROM submissions WHERE student_id = ?', id).n,
    graded: get('SELECT COUNT(*) n FROM submissions WHERE student_id = ? AND score IS NOT NULL', id).n,
  });
});

// ===========================================================================
// STUDENTS — records & admissions (Students Manager → Students List).
// ===========================================================================
const STUDENT_FIELDS = ['admission_no', 'full_name', 'gender', 'category', 'class_name', 'guardian_name', 'guardian_phone',
  'transfer_date', 'transfer_reason', 'transfer_to_school', 'alumni_year'];

// List with search / filters / pagination. status defaults to 'active'.
app.get('/api/students', requireAuth, (req, res) => {
  const { search = '', class: klass = '', gender = '', category = '', status = 'active' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 10));

  const where = ['status = ?'];
  const params = [status];
  if (search) {
    where.push('(full_name LIKE ? OR admission_no LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (klass) { where.push('class_name = ?'); params.push(klass); }
  if (gender) { where.push('gender = ?'); params.push(gender); }
  if (category) { where.push('category = ?'); params.push(category); }
  const clause = `WHERE ${where.join(' AND ')}`;

  const total = get(`SELECT COUNT(*) n FROM school_students ${clause}`, ...params).n;
  const rows = all(
    `SELECT * FROM school_students ${clause} ORDER BY full_name LIMIT ? OFFSET ?`,
    ...params, pageSize, (page - 1) * pageSize
  );
  res.json({ rows, total, page, pageSize });
});

// Summary figures for the stat cards.
app.get('/api/students/stats', requireAuth, (_req, res) => {
  const n = (sql, ...p) => get(sql, ...p).n;
  res.json({
    total: n("SELECT COUNT(*) n FROM school_students WHERE status='active'"),
    male: n("SELECT COUNT(*) n FROM school_students WHERE status='active' AND gender='male'"),
    female: n("SELECT COUNT(*) n FROM school_students WHERE status='active' AND gender='female'"),
    boarding: n("SELECT COUNT(*) n FROM school_students WHERE status='active' AND category='boarding'"),
    day: n("SELECT COUNT(*) n FROM school_students WHERE status='active' AND category='day'"),
    by_class: all(
      `SELECT COALESCE(NULLIF(class_name,''),'Unassigned') AS class, COUNT(*) AS count
       FROM school_students WHERE status='active' GROUP BY class ORDER BY class`
    ),
    classes: all(
      `SELECT DISTINCT class_name AS name FROM school_students
       WHERE class_name IS NOT NULL AND class_name <> '' ORDER BY class_name`
    ).map((r) => r.name),
  });
});

app.post('/api/students', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const b = req.body || {};
  if (!b.full_name) return res.status(400).json({ error: 'full_name is required' });
  if (b.admission_no && get('SELECT id FROM school_students WHERE admission_no = ?', b.admission_no))
    return res.status(409).json({ error: 'Admission number already exists' });
  const vals = STUDENT_FIELDS.map((f) => b[f] ?? null);
  const info = run(
    `INSERT INTO school_students (${STUDENT_FIELDS.join(',')}) VALUES (${STUDENT_FIELDS.map(() => '?').join(',')})`,
    ...vals
  );
  res.status(201).json(get('SELECT * FROM school_students WHERE id = ?', info.lastInsertRowid));
});

app.put('/api/students/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const student = get('SELECT * FROM school_students WHERE id = ?', req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  const b = req.body || {};
  if (b.admission_no && b.admission_no !== student.admission_no &&
      get('SELECT id FROM school_students WHERE admission_no = ?', b.admission_no))
    return res.status(409).json({ error: 'Admission number already exists' });
  const f = { ...student, ...b };
  run(
    `UPDATE school_students SET ${STUDENT_FIELDS.map((c) => `${c}=?`).join(',')}, status=? WHERE id=?`,
    ...STUDENT_FIELDS.map((c) => f[c] ?? null), f.status ?? 'active', req.params.id
  );
  res.json(get('SELECT * FROM school_students WHERE id = ?', req.params.id));
});

app.delete('/api/students/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  run('DELETE FROM school_students WHERE id = ?', req.params.id);
  res.json({ ok: true });
});

// ===========================================================================
// CLASSES — class list with streams (Students Manager → Class List).
// ===========================================================================
const CLASS_FIELDS = ['name', 'stream', 'level', 'class_teacher'];

app.get('/api/classes', requireAuth, (_req, res) => {
  // Student count matches by class label ("name" or "name stream").
  const rows = all(
    `SELECT c.*,
       (SELECT COUNT(*) FROM school_students s
        WHERE s.status='active'
          AND (s.class_name = c.name OR s.class_name = c.name || ' ' || c.stream)
       ) AS student_count
     FROM school_classes c ORDER BY c.name, c.stream`
  );
  res.json(rows);
});

app.post('/api/classes', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'name is required' });
  const info = run(
    `INSERT INTO school_classes (${CLASS_FIELDS.join(',')}) VALUES (${CLASS_FIELDS.map(() => '?').join(',')})`,
    ...CLASS_FIELDS.map((f) => b[f] ?? null)
  );
  res.status(201).json(get('SELECT * FROM school_classes WHERE id = ?', info.lastInsertRowid));
});

app.put('/api/classes/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const cls = get('SELECT * FROM school_classes WHERE id = ?', req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  const f = { ...cls, ...req.body };
  run(
    `UPDATE school_classes SET ${CLASS_FIELDS.map((c) => `${c}=?`).join(',')} WHERE id=?`,
    ...CLASS_FIELDS.map((c) => f[c] ?? null), req.params.id
  );
  res.json(get('SELECT * FROM school_classes WHERE id = ?', req.params.id));
});

app.delete('/api/classes/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  run('DELETE FROM school_classes WHERE id = ?', req.params.id);
  res.json({ ok: true });
});

// ===========================================================================
// SCHOOL DASHBOARD — overview figures for the management dashboard.
// Counts are read live from the database, so a brand-new (empty) system shows
// zeros everywhere and each number grows only as the related records are
// created. Finance figures return 0 until the Finance module is built.
// ===========================================================================
app.get('/api/dashboard/overview', requireAuth, (_req, res) => {
  const count = (sql, ...p) => get(sql, ...p).n;

  res.json({
    // ── Top stat cards ──────────────────────────────────────────────────
    // People come from the dedicated school tables, which start empty, so a
    // new system reads 0 and each number changes only as records are
    // added/deleted through its module.
    students: count('SELECT COUNT(*) n FROM school_students'),
    classes: count('SELECT COUNT(*) n FROM school_classes'),
    staff: count('SELECT COUNT(*) n FROM school_staff'),
    // "system users" subtitle also reflects staff records so it starts at 0
    // and grows only as staff are added.
    system_users: count('SELECT COUNT(*) n FROM school_staff'),

    // Finance / attendance summaries — wired to their modules as they're built.
    fee_collected: 0,
    fee_expected: 0,
    fee_collection_pct: 0,
    attendance_marked: false, // false → card shows "--" / "Not marked yet"

    // ── Secondary info cards ────────────────────────────────────────────
    library: { books: 0, issued: 0, overdue: 0 },
    transport: { vehicles: 0, routes: 0 },
    inventory: { items: 0, low_stock: 0, out: 0 },
    payroll: { runs: 0 },

    // ── Charts & panels (empty until their modules produce data) ────────
    fee_trend: [],          // [{ month, amount }]
    gender: {
      boys: count("SELECT COUNT(*) n FROM school_students WHERE status='active' AND gender='male'"),
      girls: count("SELECT COUNT(*) n FROM school_students WHERE status='active' AND gender='female'"),
    },
    balances_by_class: [],  // [{ class, balance }]
    recent_activity: [],    // [{ action, user, when }]
    top_defaulters: [],     // [{ name, balance }]
    recent_payments: [],    // [{ name, amount, when }]
  });
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`LMS API listening on http://localhost:${PORT}`));
