import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Courses() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', subject: 'Mathematics', grade_level: 9, description: '', room: '', term: 'Fall 2026' });

  const canCreate = user.role === 'admin' || user.role === 'teacher';

  function load() {
    api('/courses').then(setCourses).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    try {
      await api('/courses', { method: 'POST', body: { ...form, grade_level: Number(form.grade_level) } });
      setShowForm(false);
      setForm({ ...form, title: '', description: '', room: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="row-between">
        <h2>Courses</h2>
        {canCreate && <button className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Cancel' : '+ New course'}</button>}
      </div>
      {error && <div className="error">{error}</div>}

      {showForm && (
        <form className="card form-grid" onSubmit={create}>
          <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label>Subject<input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
          <label>Grade level
            <select value={form.grade_level} onChange={(e) => setForm({ ...form, grade_level: e.target.value })}>
              {[9, 10, 11, 12].map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label>Room<input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></label>
          <label className="full">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <button className="btn">Create course</button>
        </form>
      )}

      <div className="card-grid">
        {courses.map((c) => (
          <Link to={`/courses/${c.id}`} className="card course-card" key={c.id}>
            <div className="course-subject">{c.subject}</div>
            <h3>{c.title}</h3>
            <p className="muted">Grade {c.grade_level} · {c.teacher_name}</p>
            <div className="course-meta">
              <span>{c.room || 'No room'}</span>
              <span>{c.student_count} students</span>
            </div>
          </Link>
        ))}
        {courses.length === 0 && <p className="muted">No courses yet.</p>}
      </div>
    </div>
  );
}
