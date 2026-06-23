import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Admin-only user management: list, create, delete.
export default function Users() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'student', grade_level: 9 });

  const load = () => api('/users').then(setUsers).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    try {
      const body = { ...form };
      if (body.role !== 'student') delete body.grade_level;
      else body.grade_level = Number(body.grade_level);
      await api('/users', { method: 'POST', body });
      setForm({ ...form, full_name: '', email: '', password: '' });
      setShow(false); load();
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    await api(`/users/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <div className="row-between">
        <h2>Users</h2>
        <button className="btn" onClick={() => setShow((s) => !s)}>{show ? 'Cancel' : '+ Add user'}</button>
      </div>
      {error && <div className="error">{error}</div>}
      {show && (
        <form className="card form-grid" onSubmit={create}>
          <label>Full name<input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
          <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>Password<input required type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          <label>Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {['student', 'teacher', 'admin'].map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          {form.role === 'student' && (
            <label>Grade
              <select value={form.grade_level} onChange={(e) => setForm({ ...form, grade_level: e.target.value })}>
                {[9, 10, 11, 12].map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
          )}
          <button className="btn">Create user</button>
        </form>
      )}
      <table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Grade</th><th></th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.full_name}</td><td>{u.email}</td>
              <td><span className="badge">{u.role}</span></td>
              <td>{u.grade_level || '—'}</td>
              <td><button className="btn-ghost" onClick={() => remove(u.id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
