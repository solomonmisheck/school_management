import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Announcements() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', body: '' });
  const [show, setShow] = useState(false);
  const canPost = user.role === 'admin' || user.role === 'teacher';

  const load = () => api('/announcements').then(setItems);
  useEffect(() => { load(); }, []);

  async function post(e) {
    e.preventDefault();
    await api('/announcements', { method: 'POST', body: form });
    setForm({ title: '', body: '' }); setShow(false); load();
  }

  return (
    <div>
      <div className="row-between">
        <h2>Announcements</h2>
        {canPost && <button className="btn" onClick={() => setShow((s) => !s)}>{show ? 'Cancel' : '+ Post'}</button>}
      </div>
      {show && (
        <form className="card form-grid" onSubmit={post}>
          <label className="full">Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label className="full">Message<textarea required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></label>
          <button className="btn">Publish</button>
        </form>
      )}
      <div className="list">
        {items.map((a) => (
          <div className="card" key={a.id}>
            <div className="row-between">
              <strong>{a.title}</strong>
              {a.course_title && <span className="badge">{a.course_title}</span>}
            </div>
            <p>{a.body}</p>
            <div className="muted">By {a.author_name} · {a.created_at}</div>
          </div>
        ))}
        {items.length === 0 && <p className="muted">No announcements.</p>}
      </div>
    </div>
  );
}
