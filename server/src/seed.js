// Seeds the database with demo users, courses, enrollments, assignments,
// submissions, attendance and announcements. Safe to re-run: it clears first.
import bcrypt from 'bcryptjs';
import { db, initSchema } from './db.js';

initSchema();

const run = (sql, ...p) => db.prepare(sql).run(...p);
const hash = (pw) => bcrypt.hashSync(pw, 10);

console.log('Clearing existing data...');
for (const t of ['announcements', 'attendance', 'submissions', 'assignments', 'enrollments', 'courses', 'users']) {
  run(`DELETE FROM ${t}`);
  run(`DELETE FROM sqlite_sequence WHERE name = ?`, t);
}

console.log('Seeding users...');
// password for every demo account is "password123"
const pw = hash('password123');
const admin = run('INSERT INTO users (full_name,email,password_hash,role) VALUES (?,?,?,?)',
  'Alice Principal', 'admin@school.edu', pw, 'admin').lastInsertRowid;
const tMath = run('INSERT INTO users (full_name,email,password_hash,role) VALUES (?,?,?,?)',
  'Mr. Newton', 'newton@school.edu', pw, 'teacher').lastInsertRowid;
const tEng = run('INSERT INTO users (full_name,email,password_hash,role) VALUES (?,?,?,?)',
  'Ms. Austen', 'austen@school.edu', pw, 'teacher').lastInsertRowid;

const studentData = [
  ['Sam Carter', 'sam@school.edu', 10], ['Maya Patel', 'maya@school.edu', 10],
  ['Leo Garcia', 'leo@school.edu', 11], ['Nina Kim', 'nina@school.edu', 11],
  ['Omar Ali', 'omar@school.edu', 9],
];
const students = studentData.map(([n, e, g]) =>
  run('INSERT INTO users (full_name,email,password_hash,role,grade_level) VALUES (?,?,?,?,?)',
    n, e, pw, 'student', g).lastInsertRowid
);

console.log('Seeding courses...');
const algebra = run(
  `INSERT INTO courses (title,subject,description,grade_level,teacher_id,room,term)
   VALUES (?,?,?,?,?,?,?)`,
  'Algebra II', 'Mathematics', 'Quadratics, polynomials, and functions.', 10, tMath, 'B-204', 'Fall 2026'
).lastInsertRowid;
const lit = run(
  `INSERT INTO courses (title,subject,description,grade_level,teacher_id,room,term)
   VALUES (?,?,?,?,?,?,?)`,
  'English Literature', 'English', 'Reading and analyzing classic novels.', 11, tEng, 'A-110', 'Fall 2026'
).lastInsertRowid;

console.log('Seeding enrollments...');
for (const s of students) run('INSERT INTO enrollments (course_id,student_id) VALUES (?,?)', algebra, s);
for (const s of students.slice(2)) run('INSERT INTO enrollments (course_id,student_id) VALUES (?,?)', lit, s);

console.log('Seeding assignments...');
const a1 = run(
  `INSERT INTO assignments (course_id,title,description,type,max_points,due_date)
   VALUES (?,?,?,?,?,?)`,
  algebra, 'Quadratic Equations Worksheet', 'Solve problems 1-20.', 'homework', 100, '2026-07-01'
).lastInsertRowid;
const a2 = run(
  `INSERT INTO assignments (course_id,title,description,type,max_points,due_date)
   VALUES (?,?,?,?,?,?)`,
  algebra, 'Unit 1 Exam', 'Covers chapters 1-3.', 'exam', 100, '2026-07-15'
).lastInsertRowid;
run(
  `INSERT INTO assignments (course_id,title,description,type,max_points,due_date)
   VALUES (?,?,?,?,?,?)`,
  lit, 'Essay: Themes in 1984', 'Two-page analytical essay.', 'project', 50, '2026-07-10'
);

console.log('Seeding submissions & grades...');
run(`INSERT INTO submissions (assignment_id,student_id,content,score,feedback,graded_at)
     VALUES (?,?,?,?,?,datetime('now'))`,
  a1, students[0], 'Completed worksheet.', 92, 'Great work, watch sign errors.');
run(`INSERT INTO submissions (assignment_id,student_id,content,score,feedback,graded_at)
     VALUES (?,?,?,?,?,datetime('now'))`,
  a1, students[1], 'See attached.', 88, 'Nice job.');
run(`INSERT INTO submissions (assignment_id,student_id,content) VALUES (?,?,?)`,
  a2, students[0], 'My exam answers...'); // ungraded

console.log('Seeding attendance...');
for (const s of students) {
  run(`INSERT INTO attendance (course_id,student_id,date,status) VALUES (?,?,?,?)`,
    algebra, s, '2026-06-20', s === students[4] ? 'absent' : 'present');
}

console.log('Seeding announcements...');
run('INSERT INTO announcements (author_id,title,body) VALUES (?,?,?)',
  admin, 'Welcome to Fall Term 2026', 'School reopens Monday. Check your course pages for syllabi.');
run('INSERT INTO announcements (course_id,author_id,title,body) VALUES (?,?,?,?)',
  algebra, tMath, 'Calculators allowed on Unit 1 Exam', 'Bring a graphing calculator on exam day.');

console.log('\nDone! Demo logins (password for all: "password123"):');
console.log('  admin@school.edu    (admin)');
console.log('  newton@school.edu   (teacher)');
console.log('  sam@school.edu      (student)');
