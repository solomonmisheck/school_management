import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [tab, setTab] = useState('assignments');
  const isStaff = user.role === 'admin' || user.role === 'teacher';

  useEffect(() => {
    api(`/courses/${id}`).then(setCourse).catch(() => {});
  }, [id]);

  if (!course) return <div>Loading…</div>;

  const tabs = ['assignments', 'roster'];
  if (isStaff) tabs.push('attendance', 'gradebook');

  return (
    <div>
      <h2>{course.title}</h2>
      <p className="muted">{course.subject} · Grade {course.grade_level} · {course.teacher_name} · {course.room}</p>
      {course.description && <p>{course.description}</p>}

      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'assignments' && <Assignments courseId={id} isStaff={isStaff} />}
      {tab === 'roster' && <Roster courseId={id} isStaff={isStaff} />}
      {tab === 'attendance' && isStaff && <Attendance courseId={id} />}
      {tab === 'gradebook' && isStaff && <Gradebook courseId={id} />}
    </div>
  );
}

// --- Assignments + submissions ---------------------------------------------
function Assignments({ courseId, isStaff }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', type: 'homework', max_points: 100, due_date: '', description: '' });
  const [show, setShow] = useState(false);

  const load = () => api(`/courses/${courseId}/assignments`).then(setItems);
  useEffect(() => { load(); }, [courseId]);

  async function create(e) {
    e.preventDefault();
    await api(`/courses/${courseId}/assignments`, { method: 'POST', body: { ...form, max_points: Number(form.max_points) } });
    setShow(false); setForm({ ...form, title: '', description: '', due_date: '' }); load();
  }

  return (
    <div>
      {isStaff && <button className="btn" onClick={() => setShow((s) => !s)}>{show ? 'Cancel' : '+ New assignment'}</button>}
      {show && (
        <form className="card form-grid" onSubmit={create}>
          <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label>Type
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {['homework', 'quiz', 'exam', 'project'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label>Max points<input type="number" value={form.max_points} onChange={(e) => setForm({ ...form, max_points: e.target.value })} /></label>
          <label>Due date<input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></label>
          <button className="btn">Create</button>
        </form>
      )}
      <ul className="list">
        {items.map((a) => (
          <li key={a.id} className="card list-item">
            <div>
              <strong>{a.title}</strong> <span className="badge">{a.type}</span>
              <div className="muted">Due {a.due_date || '—'} · {a.max_points} pts</div>
            </div>
            {isStaff
              ? <SubmissionGrader assignment={a} />
              : <StudentSubmit assignment={a} />}
          </li>
        ))}
        {items.length === 0 && <p className="muted">No assignments yet.</p>}
      </ul>
    </div>
  );
}

function StudentSubmit({ assignment }) {
  const [content, setContent] = useState('');
  const [done, setDone] = useState(false);
  async function submit() {
    await api(`/assignments/${assignment.id}/submit`, { method: 'POST', body: { content } });
    setDone(true);
  }
  return (
    <div className="inline-form">
      <input placeholder="Your answer or link…" value={content} onChange={(e) => setContent(e.target.value)} />
      <button className="btn-sm" onClick={submit}>{done ? 'Submitted ✓' : 'Submit'}</button>
    </div>
  );
}

function SubmissionGrader({ assignment }) {
  const [subs, setSubs] = useState(null);
  const load = () => api(`/assignments/${assignment.id}/submissions`).then(setSubs);
  async function grade(s, score) {
    await api(`/submissions/${s.id}/grade`, { method: 'PUT', body: { score: Number(score), feedback: s.feedback || '' } });
    load();
  }
  return (
    <div>
      <button className="btn-sm" onClick={() => (subs ? setSubs(null) : load())}>{subs ? 'Hide' : 'Submissions'}</button>
      {subs && (
        <table className="table">
          <tbody>
            {subs.map((s) => (
              <tr key={s.id}>
                <td>{s.student_name}</td>
                <td className="muted">{s.content?.slice(0, 30)}</td>
                <td>
                  <input className="score-input" type="number" defaultValue={s.score ?? ''} max={assignment.max_points}
                    onBlur={(e) => grade(s, e.target.value)} /> / {assignment.max_points}
                </td>
              </tr>
            ))}
            {subs.length === 0 && <tr><td className="muted">No submissions.</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}

// --- Roster + enrollment ----------------------------------------------------
function Roster({ courseId, isStaff }) {
  const [students, setStudents] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [pick, setPick] = useState('');

  const load = () => api(`/courses/${courseId}/students`).then(setStudents);
  useEffect(() => {
    load();
    if (isStaff) api('/users?role=student').then(setAllStudents);
  }, [courseId]);

  async function enroll() {
    if (!pick) return;
    await api(`/courses/${courseId}/enroll`, { method: 'POST', body: { student_id: Number(pick) } });
    setPick(''); load();
  }
  async function remove(sid) {
    await api(`/courses/${courseId}/enroll/${sid}`, { method: 'DELETE' });
    load();
  }

  const enrolledIds = new Set(students.map((s) => s.id));

  return (
    <div>
      {isStaff && (
        <div className="inline-form">
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Add a student…</option>
            {allStudents.filter((s) => !enrolledIds.has(s.id)).map((s) => (
              <option key={s.id} value={s.id}>{s.full_name} (Grade {s.grade_level})</option>
            ))}
          </select>
          <button className="btn-sm" onClick={enroll}>Enroll</button>
        </div>
      )}
      <table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Grade</th><th>Status</th>{isStaff && <th></th>}</tr></thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td>{s.full_name}</td><td>{s.email}</td><td>{s.grade_level}</td><td>{s.status}</td>
              {isStaff && <td><button className="btn-ghost" onClick={() => remove(s.id)}>Remove</button></td>}
            </tr>
          ))}
          {students.length === 0 && <tr><td className="muted">No students enrolled.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// --- Attendance -------------------------------------------------------------
function Attendance({ courseId }) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api(`/courses/${courseId}/students`).then(setStudents);
  }, [courseId]);

  useEffect(() => {
    api(`/courses/${courseId}/attendance?date=${date}`).then((rows) => {
      const m = {};
      rows.forEach((r) => { m[r.student_id] = r.status; });
      setMarks(m);
    });
  }, [courseId, date]);

  async function save() {
    const records = students.map((s) => ({ student_id: s.id, status: marks[s.id] || 'present' }));
    await api(`/courses/${courseId}/attendance`, { method: 'POST', body: { date, records } });
    setSaved(true); setTimeout(() => setSaved(false), 1500);
  }

  return (
    <div>
      <div className="inline-form">
        <label>Date <input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <button className="btn-sm" onClick={save}>{saved ? 'Saved ✓' : 'Save attendance'}</button>
      </div>
      <table className="table">
        <thead><tr><th>Student</th><th>Status</th></tr></thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td>{s.full_name}</td>
              <td>
                <select value={marks[s.id] || 'present'} onChange={(e) => setMarks({ ...marks, [s.id]: e.target.value })}>
                  {['present', 'absent', 'late', 'excused'].map((st) => <option key={st}>{st}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- Gradebook --------------------------------------------------------------
function Gradebook({ courseId }) {
  const [data, setData] = useState(null);
  useEffect(() => { api(`/courses/${courseId}/gradebook`).then(setData); }, [courseId]);
  if (!data) return <div>Loading…</div>;

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Student</th>
          {data.assignments.map((a) => <th key={a.id}>{a.title}<br /><small>/{a.max_points}</small></th>)}
          <th>Average</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r) => (
          <tr key={r.student_id}>
            <td>{r.student_name}</td>
            {data.assignments.map((a) => <td key={a.id}>{r.grades[a.id] ?? '—'}</td>)}
            <td><strong>{r.average != null ? `${r.average}%` : '—'}</strong></td>
          </tr>
        ))}
        {data.rows.length === 0 && <tr><td className="muted">No students.</td></tr>}
      </tbody>
    </table>
  );
}
