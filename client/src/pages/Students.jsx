import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icons.jsx';
import Modal from '../components/Modal.jsx';

const EMPTY = {
  admission_no: '', full_name: '', gender: '', category: '',
  class_name: '', guardian_name: '', guardian_phone: '',
};

const initials = (name = '') =>
  name.split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

export default function Students() {
  const { user } = useAuth();
  const canEdit = user.role === 'admin' || user.role === 'teacher';

  const [stats, setStats] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pageSize: 10 });
  const [filters, setFilters] = useState({ search: '', class: '', gender: '', category: '' });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(null);       // admit / edit
  const [transferring, setTransferring] = useState(null); // transfer modal
  const [graduating, setGraduating] = useState(null);     // mark-alumni modal

  const loadStats = useCallback(() => {
    api('/students/stats').then(setStats).catch((e) => setError(e.message));
  }, []);

  const loadList = useCallback(() => {
    const q = new URLSearchParams({
      ...filters, page: String(page), pageSize: String(pageSize),
    });
    api(`/students?${q}`).then(setData).catch((e) => setError(e.message));
  }, [filters, page, pageSize]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadList(); }, [loadList]);

  function refresh() { loadStats(); loadList(); }

  async function remove(s) {
    if (!confirm(`Delete ${s.full_name}? This cannot be undone.`)) return;
    try { await api(`/students/${s.id}`, { method: 'DELETE' }); refresh(); }
    catch (e) { setError(e.message); }
  }

  function exportCsv() {
    const cols = ['admission_no', 'full_name', 'gender', 'category', 'class_name', 'guardian_name', 'guardian_phone'];
    const head = ['Admission No', 'Name', 'Gender', 'Category', 'Class', 'Guardian', 'Phone'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [head.join(','), ...data.rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'students.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  return (
    <div className="students-page">
      <div className="page-head">
        <h2>Students</h2>
        <p className="muted">Manage student records and admissions</p>
      </div>

      {error && <div className="error">{error}</div>}

      {/* ── Stat cards ──────────────────────────────────────────────────── */}
      <div className="stat-cards">
        <StatCard icon="users" tint="blue" title="Total Students" value={stats?.total ?? 0} />
        <div className="card stat-card">
          <div className="stat-card-head">
            <span className="stat-title">Male / Female</span>
            <span className="stat-icon purple"><Icon name="users" size={20} /></span>
          </div>
          <div className="stat-value">
            <span className="c-blue">{stats?.male ?? 0}</span>
            <span className="stat-sep"> / </span>
            <span className="c-pink">{stats?.female ?? 0}</span>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-card-head">
            <span className="stat-title">Boarding / Day</span>
            <span className="stat-icon green"><Icon name="graduation-cap" size={20} /></span>
          </div>
          <div className="stat-value">
            <span className="c-green">{stats?.boarding ?? 0}</span>
            <span className="stat-sep"> / </span>
            <span className="c-amber">{stats?.day ?? 0}</span>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-card-head">
            <span className="stat-title">By Class</span>
          </div>
          <div className="by-class">
            {stats?.by_class?.length
              ? stats.by_class.map((c) => (
                  <span key={c.class} className="tag">{c.class}: {c.count}</span>
                ))
              : <span className="muted">—</span>}
          </div>
        </div>
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────── */}
      <div className="card">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="inline-control">
              Show
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
                {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              items per page
            </label>
          </div>
          <div className="toolbar-right">
            <div className="search-box">
              <input
                placeholder="Search name, admission no…"
                value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)}
              />
            </div>
            <select value={filters.class} onChange={(e) => setFilter('class', e.target.value)}>
              <option value="">All Classes</option>
              {stats?.classes?.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filters.gender} onChange={(e) => setFilter('gender', e.target.value)}>
              <option value="">All Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
            <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
              <option value="">All Category</option>
              <option value="boarding">Boarding</option>
              <option value="day">Day</option>
            </select>
            <button className="btn-ghost" onClick={exportCsv}><Icon name="download" size={16} /> CSV</button>
            {canEdit && (
              <button className="btn btn-dark" onClick={() => setEditing({ ...EMPTY })}>
                <Icon name="plus" size={16} /> Admit Student
              </button>
            )}
          </div>
        </div>

        {/* ── Table / empty state ───────────────────────────────────────── */}
        {data.rows.length === 0 ? (
          <div className="empty-state">
            <Icon name="users" size={56} />
            <h3>No students yet</h3>
            <p className="muted">Start by admitting your first student.</p>
            {canEdit && (
              <button className="btn btn-dark" onClick={() => setEditing({ ...EMPTY })}>
                <Icon name="plus" size={16} /> Admit Student
              </button>
            )}
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th><th>Adm No</th><th>Name</th><th>Gender</th>
                  <th>Category</th><th>Class</th><th>Guardian</th><th>Phone</th>
                  {canEdit && <th className="ta-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((s, i) => (
                  <tr key={s.id}>
                    <td>{(data.page - 1) * data.pageSize + i + 1}</td>
                    <td>{s.admission_no || '—'}</td>
                    <td>
                      <span className="cell-user">
                        <span className="avatar sm">{initials(s.full_name)}</span>
                        {s.full_name}
                      </span>
                    </td>
                    <td className="cap">{s.gender || '—'}</td>
                    <td className="cap">{s.category || '—'}</td>
                    <td>{s.class_name || '—'}</td>
                    <td>{s.guardian_name || '—'}</td>
                    <td>{s.guardian_phone || '—'}</td>
                    {canEdit && (
                      <td className="ta-right">
                        <button className="icon-btn" title="Edit" onClick={() => setEditing(s)}>
                          <Icon name="edit" size={16} />
                        </button>
                        <button className="icon-btn" title="Transfer" onClick={() => setTransferring(s)}>
                          <Icon name="swap" size={16} />
                        </button>
                        <button className="icon-btn" title="Mark as Alumni" onClick={() => setGraduating(s)}>
                          <Icon name="graduation-cap" size={16} />
                        </button>
                        <button className="icon-btn danger" title="Delete" onClick={() => remove(s)}>
                          <Icon name="trash" size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="table-foot">
              <span className="muted">
                Showing {(data.page - 1) * data.pageSize + 1}–
                {Math.min(data.page * data.pageSize, data.total)} of {data.total}
              </span>
              <div className="pager">
                <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <span className="muted">Page {data.page} of {totalPages}</span>
                <button className="btn-ghost" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {editing && (
        <StudentForm
          student={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh(); }}
          onError={setError}
        />
      )}
      {transferring && (
        <StatusForm
          student={transferring} title="Transfer Student"
          fields={[
            { key: 'transfer_date', label: 'Transfer Date', type: 'date' },
            { key: 'transfer_to_school', label: 'Transfer To (School)' },
            { key: 'transfer_reason', label: 'Reason', type: 'textarea' },
          ]}
          status="transferred" submitLabel="Transfer"
          onClose={() => setTransferring(null)}
          onSaved={() => { setTransferring(null); refresh(); }}
          onError={setError}
        />
      )}
      {graduating && (
        <StatusForm
          student={graduating} title="Mark as Alumni"
          fields={[{ key: 'alumni_year', label: 'Graduation Year', placeholder: 'e.g. 2026' }]}
          status="alumni" submitLabel="Mark as Alumni"
          onClose={() => setGraduating(null)}
          onSaved={() => { setGraduating(null); refresh(); }}
          onError={setError}
        />
      )}
    </div>
  );
}

// Generic modal to change a student's status (transfer / alumni) with extra fields.
function StatusForm({ student, title, fields, status, submitLabel, onClose, onSaved, onError }) {
  const [form, setForm] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.key, student[f.key] || ''])));
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/students/${student.id}`, { method: 'PUT', body: { ...form, status } });
      onSaved();
    } catch (err) { onError(err.message); setBusy(false); }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>{student.full_name}</p>
      <form onSubmit={submit}>
        {fields.map((f) => (
          <label key={f.key}>{f.label}
            {f.type === 'textarea'
              ? <textarea value={form[f.key]} onChange={set(f.key)} />
              : <input type={f.type || 'text'} placeholder={f.placeholder}
                  value={form[f.key]} onChange={set(f.key)} />}
          </label>
        ))}
        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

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

function StudentForm({ student, onClose, onSaved, onError }) {
  const isNew = !student.id;
  const [form, setForm] = useState({ ...EMPTY, ...student });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (isNew) await api('/students', { method: 'POST', body: form });
      else await api(`/students/${student.id}`, { method: 'PUT', body: form });
      onSaved();
    } catch (err) { onError(err.message); setBusy(false); }
  }

  return (
    <Modal title={isNew ? 'Admit Student' : 'Edit Student'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Full Name
            <input value={form.full_name} onChange={set('full_name')} required />
          </label>
          <label>Admission No
            <input value={form.admission_no} onChange={set('admission_no')} />
          </label>
          <label>Gender
            <select value={form.gender} onChange={set('gender')}>
              <option value="">Select…</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>Category
            <select value={form.category} onChange={set('category')}>
              <option value="">Select…</option>
              <option value="boarding">Boarding</option>
              <option value="day">Day</option>
            </select>
          </label>
          <label>Class
            <input value={form.class_name} onChange={set('class_name')} placeholder="e.g. Form 1" />
          </label>
          <label>Guardian Name
            <input value={form.guardian_name} onChange={set('guardian_name')} />
          </label>
          <label>Guardian Phone
            <input value={form.guardian_phone} onChange={set('guardian_phone')} />
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-dark" disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Admit Student' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
