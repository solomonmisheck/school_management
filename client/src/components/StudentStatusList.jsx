import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from './Icons.jsx';

const initials = (name = '') =>
  name.split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

// Read-only list of students in a non-active status (transferred / alumni),
// with restore-to-active and delete. `extraColumns` adds status-specific cells.
export default function StudentStatusList({ status, title, subtitle, emptyText, icon, extraColumns = [] }) {
  const { user } = useAuth();
  const canEdit = user.role === 'admin' || user.role === 'teacher';

  const [data, setData] = useState({ rows: [], total: 0, page: 1, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const q = new URLSearchParams({ status, search, page: String(page), pageSize: '10' });
    api(`/students?${q}`).then(setData).catch((e) => setError(e.message));
  }, [status, search, page]);

  useEffect(() => { load(); }, [load]);

  async function restore(s) {
    if (!confirm(`Restore ${s.full_name} to the active student list?`)) return;
    try { await api(`/students/${s.id}`, { method: 'PUT', body: { status: 'active' } }); load(); }
    catch (e) { setError(e.message); }
  }
  async function remove(s) {
    if (!confirm(`Delete ${s.full_name}? This cannot be undone.`)) return;
    try { await api(`/students/${s.id}`, { method: 'DELETE' }); load(); }
    catch (e) { setError(e.message); }
  }

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <div>
      <div className="page-head">
        <h2>{title}</h2>
        <p className="muted">{subtitle}</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="stat-cards">
        <div className="card stat-card">
          <div className="stat-card-head">
            <span className="stat-title">{title}</span>
            <span className="stat-icon blue"><Icon name={icon} size={20} /></span>
          </div>
          <div className="stat-value">{data.total}</div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-left">
            <div className="search-box">
              <input placeholder="Search name, admission no…"
                value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>

        {data.rows.length === 0 ? (
          <div className="empty-state">
            <Icon name={icon} size={56} />
            <h3>Nothing here yet</h3>
            <p className="muted">{emptyText}</p>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th><th>Adm No</th><th>Name</th><th>Gender</th><th>Class</th>
                  {extraColumns.map((c) => <th key={c.key}>{c.label}</th>)}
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
                        <span className="avatar sm">{initials(s.full_name)}</span>{s.full_name}
                      </span>
                    </td>
                    <td className="cap">{s.gender || '—'}</td>
                    <td>{s.class_name || '—'}</td>
                    {extraColumns.map((c) => <td key={c.key}>{s[c.key] || '—'}</td>)}
                    {canEdit && (
                      <td className="ta-right">
                        <button className="icon-btn" title="Restore to active" onClick={() => restore(s)}>
                          <Icon name="swap" size={16} />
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
    </div>
  );
}
