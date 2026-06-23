# 🔌 API Guide — How to Create & Use APIs in This Project

A practical, code-along guide to how data flows through this app, and how to add
a new API endpoint and consume it from a React page. Every snippet matches the
patterns already in the codebase (see [Students](client/src/pages/Students.jsx)
for a complete real example).

---

## 1. The big picture — how a request flows

```
 React page (Students.jsx)
      │  calls
      ▼
 api('/students')                      ← client/src/api.js  (fetch wrapper)
      │  HTTP GET http://localhost:4000/api/students
      ▼
 Express route  app.get('/api/students', …)   ← server/src/server.js
      │  uses helpers get() / all() / run()
      ▼
 SQLite database (lms.db)              ← server/src/db.js  (schema + connection)
      │  rows
      ▲
      └── JSON response ──► api() parses JSON ──► React state ──► UI
```

There are **two halves**:

| Half | Folder | Responsibility |
|------|--------|----------------|
| **Backend** | `server/` | Defines the database tables and the HTTP endpoints (the "API"). |
| **Frontend** | `client/` | Calls those endpoints with `api()` and renders the result. |

The backend runs on `http://localhost:4000`, the frontend dev server on
`http://localhost:5173`. They talk over HTTP (CORS is enabled on the server).

---

## 2. The backend building blocks

### 2.1 Database connection & helpers — `server/src/db.js`

The database is a single SQLite file. `initSchema()` creates every table with
`CREATE TABLE IF NOT EXISTS`, so it's safe to run on every server start.

```js
export const db = new DatabaseSync(DB_PATH);   // the connection

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS school_parents (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name   TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
```

### 2.2 Query helpers — `server/src/server.js`

Three tiny wrappers around the SQLite API are defined once near the top and used
by every route:

```js
const get = (sql, ...p) => db.prepare(sql).get(...p);  // ONE row  (or undefined)
const all = (sql, ...p) => db.prepare(sql).all(...p);  // MANY rows (array)
const run = (sql, ...p) => db.prepare(sql).run(...p);  // INSERT/UPDATE/DELETE
```

- `?` are **placeholders** — never build SQL by string-concatenating user input
  (that's how SQL injection happens). Pass values as extra arguments instead.
- `run(...)` returns `{ lastInsertRowid, changes }`.

### 2.3 Auth middleware — `server/src/auth.js`

Two guards protect routes:

```js
app.get('/api/students', requireAuth, (req, res) => { … });
//                        ▲ must be logged in; sets req.user = { id, role, … }

app.post('/api/students', requireAuth, requireRole('admin', 'teacher'), …);
//                                     ▲ must ALSO have one of these roles
```

Inside a guarded route you can read `req.user.id` and `req.user.role`.

### 2.4 The shape of one route

```js
app.METHOD('/api/PATH', ...middleware, (req, res) => {
  // req.query  → ?search=foo&page=2     (GET filters)
  // req.params → /api/students/:id      (path segments)
  // req.body   → JSON body              (POST/PUT)
  res.json(data);              // 200 with JSON
  res.status(201).json(data);  // created
  res.status(400).json({ error: 'message' });  // client error
});
```

---

## 3. The frontend building block — `client/src/api.js`

All HTTP calls go through one helper so the JWT token and JSON parsing are
handled in one place:

```js
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;   // attach JWT

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}
```

**How to call it** (note: `path` is relative to `/api`):

```js
import { api } from '../api.js';

await api('/students');                                   // GET list
await api('/students/stats');                             // GET
await api('/students', { method: 'POST', body: {…} });    // POST (create)
await api(`/students/${id}`, { method: 'PUT', body: {…} });// PUT (update)
await api(`/students/${id}`, { method: 'DELETE' });        // DELETE

// Query string: build it with URLSearchParams
const q = new URLSearchParams({ search: 'ann', page: '1', pageSize: '10' });
await api(`/students?${q}`);
```

`api()` **throws** on any non-2xx response, so always wrap calls in `try/catch`
(or `.catch()`), and the message is whatever the backend put in `{ error }`.

---

## 4. 🚀 Full worked example — build the "Parents" API & page

We'll build a complete CRUD feature from scratch. The `school_parents` table
already exists, so this runs for real.

### Step 1 — (DB) make sure the table has the columns you need

In [`server/src/db.js`](server/src/db.js), expand the table inside `initSchema()`
and add a migration for databases created earlier (so existing installs gain the
new columns without losing data):

```js
CREATE TABLE IF NOT EXISTS school_parents (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name   TEXT NOT NULL,
  phone       TEXT,
  email       TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

```js
// ...after the db.exec(`...`) block, alongside the other ensureColumns calls:
ensureColumns('school_parents', [
  ['phone', 'phone TEXT'],
  ['email', 'email TEXT'],
]);
```

> `ensureColumns(table, [[name, ddl], …])` is the helper already in `db.js`. It
> checks `PRAGMA table_info` and only `ALTER TABLE … ADD COLUMN` for missing
> ones. This is our **migration pattern** — `CREATE TABLE IF NOT EXISTS` never
> alters an existing table, so new columns must be added this way.

### Step 2 — (API) add the routes in `server/src/server.js`

Put this next to the other resource sections (e.g. after the Classes block):

```js
// ===========================================================================
// PARENTS — guardian records (Parents module).
// ===========================================================================
const PARENT_FIELDS = ['full_name', 'phone', 'email'];

// LIST with optional search + pagination
app.get('/api/parents', requireAuth, (req, res) => {
  const { search = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 10));

  const where = [];
  const params = [];
  if (search) {
    where.push('(full_name LIKE ? OR phone LIKE ? OR email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = get(`SELECT COUNT(*) n FROM school_parents ${clause}`, ...params).n;
  const rows = all(
    `SELECT * FROM school_parents ${clause} ORDER BY full_name LIMIT ? OFFSET ?`,
    ...params, pageSize, (page - 1) * pageSize
  );
  res.json({ rows, total, page, pageSize });
});

// CREATE
app.post('/api/parents', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const b = req.body || {};
  if (!b.full_name) return res.status(400).json({ error: 'full_name is required' });
  const info = run(
    `INSERT INTO school_parents (${PARENT_FIELDS.join(',')})
     VALUES (${PARENT_FIELDS.map(() => '?').join(',')})`,
    ...PARENT_FIELDS.map((f) => b[f] ?? null)
  );
  res.status(201).json(get('SELECT * FROM school_parents WHERE id = ?', info.lastInsertRowid));
});

// UPDATE
app.put('/api/parents/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  const row = get('SELECT * FROM school_parents WHERE id = ?', req.params.id);
  if (!row) return res.status(404).json({ error: 'Parent not found' });
  const f = { ...row, ...req.body };               // merge: keeps unspecified fields
  run(
    `UPDATE school_parents SET ${PARENT_FIELDS.map((c) => `${c}=?`).join(',')} WHERE id=?`,
    ...PARENT_FIELDS.map((c) => f[c] ?? null), req.params.id
  );
  res.json(get('SELECT * FROM school_parents WHERE id = ?', req.params.id));
});

// DELETE
app.delete('/api/parents/:id', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
  run('DELETE FROM school_parents WHERE id = ?', req.params.id);
  res.json({ ok: true });
});
```

> This is the exact CRUD skeleton used by Students and Classes. The
> `FIELDS` array + `.map()` trick keeps the INSERT/UPDATE in sync with one list,
> so adding a column later means editing one array.

### Step 3 — restart the API and test with `curl`

The server only loads new code on (re)start:

```bash
cd server
npm start          # or: npm run dev   (auto-restarts on file changes)
```

Then exercise the endpoints (grab a token by logging in):

```bash
# 1. log in → copy the token
curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"administrator","password":"1234"}'

TOKEN="paste-the-token-here"

# 2. create a parent
curl -s -X POST http://localhost:4000/api/parents \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"full_name":"Jane Mwangi","phone":"0712345678"}'

# 3. list parents
curl -s "http://localhost:4000/api/parents?page=1&pageSize=10" \
  -H "Authorization: Bearer $TOKEN"
```

If you get `{"error":"Authentication required"}`, your token is missing/expired.
If you get `Cannot GET /api/parents`, the server wasn't restarted.

### Step 4 — (UI) consume the API in a React page

Create `client/src/pages/Parents.jsx`. This mirrors the structure of
[Students.jsx](client/src/pages/Students.jsx) but trimmed to the essentials:

```jsx
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icons.jsx';
import Modal from '../components/Modal.jsx';

const EMPTY = { full_name: '', phone: '', email: '' };

export default function Parents() {
  const { user } = useAuth();
  const canEdit = user.role === 'admin' || user.role === 'teacher';

  const [data, setData] = useState({ rows: [], total: 0, page: 1, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);  // null=closed, {}=new, {…}=edit

  // useCallback so the function identity is stable for the effect dependency.
  const load = useCallback(() => {
    const q = new URLSearchParams({ search, pageSize: '10' });
    api(`/parents?${q}`).then(setData).catch((e) => setError(e.message));
  }, [search]);

  // Re-fetch whenever `load` changes (i.e. when `search` changes).
  useEffect(() => { load(); }, [load]);

  async function remove(p) {
    if (!confirm(`Delete ${p.full_name}?`)) return;
    try { await api(`/parents/${p.id}`, { method: 'DELETE' }); load(); }
    catch (e) { setError(e.message); }
  }

  return (
    <div>
      <div className="page-head">
        <h2>Parents</h2>
        <p className="muted">Manage parent / guardian records</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-left">
            <div className="search-box">
              <input placeholder="Search…" value={search}
                     onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="toolbar-right">
            {canEdit && (
              <button className="btn btn-dark" onClick={() => setEditing({ ...EMPTY })}>
                <Icon name="plus" size={16} /> Add Parent
              </button>
            )}
          </div>
        </div>

        {data.rows.length === 0 ? (
          <div className="empty-state">
            <Icon name="users" size={56} />
            <h3>No parents yet</h3>
            <p className="muted">Add your first parent record.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th>
                {canEdit && <th className="ta-right">Actions</th>}</tr>
            </thead>
            <tbody>
              {data.rows.map((p, i) => (
                <tr key={p.id}>
                  <td>{i + 1}</td>
                  <td>{p.full_name}</td>
                  <td>{p.phone || '—'}</td>
                  <td>{p.email || '—'}</td>
                  {canEdit && (
                    <td className="ta-right">
                      <button className="icon-btn" onClick={() => setEditing(p)}>
                        <Icon name="edit" size={16} />
                      </button>
                      <button className="icon-btn danger" onClick={() => remove(p)}>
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
        <ParentForm parent={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
          onError={setError} />
      )}
    </div>
  );
}

function ParentForm({ parent, onClose, onSaved, onError }) {
  const isNew = !parent.id;
  const [form, setForm] = useState({ ...EMPTY, ...parent });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (isNew) await api('/parents', { method: 'POST', body: form });
      else await api(`/parents/${parent.id}`, { method: 'PUT', body: form });
      onSaved();
    } catch (err) { onError(err.message); setBusy(false); }
  }

  return (
    <Modal title={isNew ? 'Add Parent' : 'Edit Parent'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Full Name<input value={form.full_name} onChange={set('full_name')} required /></label>
          <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
          <label>Email<input value={form.email} onChange={set('email')} /></label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
```

### Step 5 — register the page so a route renders it

Two small edits:

**a)** Make sure the sidebar links to it — in
[`client/src/nav.js`](client/src/nav.js) add a child under the right module,
e.g.:

```js
{ to: '/parents', label: 'Parents', icon: 'users' },
```

**b)** Map that path to your component in
[`client/src/App.jsx`](client/src/App.jsx):

```js
import Parents from './pages/Parents.jsx';

const PAGES = {
  '/students': Students,
  // …
  '/parents': Parents,          // ← add this line
};
```

Anything in `PAGES` renders the real component; everything else falls back to
the "coming soon" `Placeholder`. Done — open the page in the browser and it
works.

---

## 5. Quick reference

### `api(path, options)`

| Argument | Type | Notes |
|----------|------|-------|
| `path` | string | Relative to `/api`, e.g. `'/parents'`. |
| `options.method` | string | `'GET'` (default), `'POST'`, `'PUT'`, `'DELETE'`. |
| `options.body` | object | JS object; auto-serialized to JSON. |
| **returns** | Promise | Resolved JSON, or **throws** `Error(message)` on non-2xx. |

### HTTP status conventions used here

| Code | Meaning | Sent by |
|------|---------|---------|
| 200 | OK | `res.json(...)` |
| 201 | Created | `res.status(201).json(...)` after INSERT |
| 400 | Bad request (missing field) | validation |
| 401 | Not authenticated | `requireAuth` |
| 403 | Wrong role | `requireRole` |
| 404 | Not found | missing row |
| 409 | Conflict (duplicate) | unique checks |

### Reading request data on the backend

| Source | Used for | Example |
|--------|----------|---------|
| `req.query` | GET filters / pagination | `?search=ann&page=2` |
| `req.params` | path segments | `/api/parents/:id` → `req.params.id` |
| `req.body` | POST/PUT payload | `{ full_name: 'Jane' }` |
| `req.user` | the logged-in user | `req.user.id`, `req.user.role` |

---

## 6. Conventions & gotchas

- **Restart the server** after editing `server/` files (or run `npm run dev` for
  auto-restart). The browser hitting `Cannot GET /api/...` almost always means
  the server is on old code.
- **New DB columns** need an `ensureColumns(...)` migration — `CREATE TABLE IF
  NOT EXISTS` will not alter an existing table.
- **Always use `?` placeholders**, never string concatenation, in SQL.
- **Guard write routes** with `requireRole('admin', 'teacher')`; read routes
  usually just need `requireAuth`.
- **Wrap `api()` calls in try/catch** and show `err.message` — the backend's
  `{ error }` text flows straight through.
- **Keep the `FIELDS` array pattern** — one array drives INSERT, UPDATE, and the
  form, so columns stay in sync.
- The frontend base URL is `http://localhost:4000/api` (override with the
  `VITE_API_URL` env var) — see [`client/src/api.js`](client/src/api.js).
```
