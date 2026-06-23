import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icons.jsx';
import Modal from '../components/Modal.jsx';

const EMPTY = { name: '', stream: '', level: '', class_teacher: '' };

export default function Classes() {
  const { user } = useAuth();
  const canEdit = user.role === 'admin' || user.role === 'teacher';

  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    api('/classes').then(setRows).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function remove(c) {
    if (!confirm(`Delete class "${label(c)}"? This cannot be undone.`)) return;
    try { await api(`/classes/${c.id}`, { method: 'DELETE' }); load(); }
    catch (e) { setError(e.message); }
  }

  const filtered = rows.filter((c) =>
    label(c).toLowerCase().includes(search.toLowerCase()));
  const totalStudents = rows.reduce((t, c) => t + (c.student_count || 0), 0);
  const streams = new Set(rows.map((c) => c.stream).filter(Boolean)).size;

  return (
    <div>
      <div className="page-head">
        <h2>Class List</h2>
        <p className="muted">Manage classes and streams</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="stat-cards">
        <StatCard icon="table" tint="blue" title="Total Classes" value={rows.length} />
        <StatCard icon="git-compare" tint="purple" title="Streams" value={streams} />
        <StatCard icon="users" tint="green" title="Students Placed" value={totalStudents} />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-left">
            <div className="search-box">
              <input placeholder="Search class…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="toolbar-right">
            {canEdit && (
              <button className="btn btn-dark" onClick={() => setEditing({ ...EMPTY })}>
                <Icon name="plus" size={16} /> Add Class
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <Icon name="table" size={56} />
            <h3>No classes yet</h3>
            <p className="muted">Add your first class to start placing students.</p>
            {canEdit && (
              <button className="btn btn-dark" onClick={() => setEditing({ ...EMPTY })}>
                <Icon name="plus" size={16} /> Add Class
              </button>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th><th>Class</th><th>Stream</th><th>Level</th>
                <th>Class Teacher</th><th>Students</th>
                {canEdit && <th className="ta-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <tr key={c.id}>
                  <td>{i + 1}</td>
                  <td>{c.name}</td>
                  <td>{c.stream || '—'}</td>
                  <td>{c.level || '—'}</td>
                  <td>{c.class_teacher || '—'}</td>
                  <td><span className="tag">{c.student_count || 0}</span></td>
                  {canEdit && (
                    <td className="ta-right">
                      <button className="icon-btn" title="Edit" onClick={() => setEditing(c)}>
                        <Icon name="edit" size={16} />
                      </button>
                      <button className="icon-btn danger" title="Delete" onClick={() => remove(c)}>
                        <Icon name="trash" size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <ClassForm
          cls={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
          onError={setError}
        />
      )}
    </div>
  );
}

const label = (c) => (c.stream ? `${c.name} ${c.stream}` : c.name);

function StatCard({ icon, tint, title, value }) {
  return (
    <div className="card stat-card">
      <div className="stat-card-head">
        <span className="stat-title">{title}</span>
        <span className={`stat-icon ${tint}`}><Icon name={icon} size={20} /></span>
      </div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

function ClassForm({ cls, onClose, onSaved, onError }) {
  const isNew = !cls.id;
  const [form, setForm] = useState({ ...EMPTY, ...cls });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (isNew) await api('/classes', { method: 'POST', body: form });
      else await api(`/classes/${cls.id}`, { method: 'PUT', body: form });
      onSaved();
    } catch (err) { onError(err.message); setBusy(false); }
  }

  return (
    <Modal title={isNew ? 'Add Class' : 'Edit Class'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Class Name
            <input value={form.name} onChange={set('name')} placeholder="e.g. Form 1" required />
          </label>
          <label>Stream
            <input value={form.stream} onChange={set('stream')} placeholder="e.g. East" />
          </label>
          <label>Level
            <input value={form.level} onChange={set('level')} placeholder="e.g. Secondary" />
          </label>
          <label>Class Teacher
            <input value={form.class_teacher} onChange={set('class_teacher')} />
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-dark" disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Add Class' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
