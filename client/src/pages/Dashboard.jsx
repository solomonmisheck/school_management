import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icons.jsx';

const SCHOOL_NAME = 'Demo School';

// School-management overview. Every figure is read live from the backend, so a
// brand-new system shows zeros / empty states and each value changes only as
// the related records are created in its module.
export default function Dashboard() {
  const { user } = useAuth();
  const [d, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard/overview').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!d) return <div>Loading…</div>;

  const n = (x) => Number(x || 0).toLocaleString();
  const first = (user.full_name || '').split(' ')[0];

  return (
    <div className="dashboard">
      <div className="page-head">
        <h2>School Overview</h2>
        <p className="muted">Welcome back, {first}! Here's what's happening at {SCHOOL_NAME}.</p>
      </div>

      {/* ── Primary stat cards ─────────────────────────────────────────── */}
      <div className="stat-cards">
        <StatCard icon="graduation-cap" tint="blue"
          title="Total Students" value={n(d.students)} sub={`${n(d.classes)} classes`} />
        <StatCard icon="users" tint="purple"
          title="Total Staff" value={n(d.staff)} sub={`${n(d.system_users)} system users`} />
        <StatCard icon="wallet" tint="green"
          title="Fee Collection" value={`${n(d.fee_collection_pct)}%`}
          sub={`KES ${n(d.fee_collected)} of ${n(d.fee_expected)}`} />
        <StatCard icon="calendar-check" tint="amber"
          title="Attendance Today" value={d.attendance_marked ? `${n(d.attendance_pct)}%` : '--'}
          sub={d.attendance_marked ? 'Marked' : 'Not marked yet'} />
      </div>

      {/* ── Secondary info cards ───────────────────────────────────────── */}
      <div className="info-cards">
        <InfoCard icon="book-open" title="Library"
          lines={[`${n(d.library.books)} books`, `${n(d.library.issued)} issued, ${n(d.library.overdue)} overdue`]} />
        <InfoCard icon="truck" title="Transport"
          lines={[`${n(d.transport.vehicles)} vehicles`, `${n(d.transport.routes)} routes`]} />
        <InfoCard icon="box" title="Inventory"
          lines={[`${n(d.inventory.items)} items`, `${n(d.inventory.low_stock)} low stock, ${n(d.inventory.out)} out`]} />
        <InfoCard icon="banknote" title="Payroll"
          lines={[`${n(d.payroll.runs)} runs`, d.payroll.runs ? 'View runs' : 'No runs yet']} />
      </div>

      {/* ── Charts ─────────────────────────────────────────────────────── */}
      <div className="panel-grid two">
        <Panel icon="trending-up" title="Fee Collection Trend" subtitle="Monthly fee collections">
          {d.fee_trend.length === 0
            ? <EmptyLineChart />
            : <div className="empty-note">Chart</div>}
        </Panel>
        <Panel icon="users" title="Students by Gender" subtitle="Boys vs Girls enrollment per form">
          {(d.gender.boys + d.gender.girls) === 0
            ? <div className="empty-note tall">No gender data available</div>
            : <div className="empty-note">Chart</div>}
        </Panel>
      </div>

      {/* ── Cumulative balances ────────────────────────────────────────── */}
      <Panel icon="wallet" title="Cumulative Balances by Class"
        subtitle={`Current outstanding fee balances — Total: KES ${n(sum(d.balances_by_class, 'balance'))}`}>
        {d.balances_by_class.length === 0
          ? <div className="empty-note tall">No balance data available</div>
          : <div className="empty-note">Chart</div>}
      </Panel>

      {/* ── Activity / defaulters / payments ───────────────────────────── */}
      <div className="panel-grid three">
        <Panel icon="clock" title="Recent Activity" subtitle="Latest system activity">
          <ListOrEmpty items={d.recent_activity} empty="No activity yet"
            render={(a, i) => (
              <li key={i} className="activity-row">
                <span className="activity-text">{a.action}<small>{a.user} — {a.when}</small></span>
                <span className="tag">{a.type || 'data_view'}</span>
              </li>
            )} />
        </Panel>
        <Panel icon="alert-circle" title="Top Fee Defaulters" subtitle="Highest outstanding balances">
          <ListOrEmpty items={d.top_defaulters} empty="No defaulters"
            render={(x, i) => (
              <li key={i} className="activity-row">
                <span className="activity-text">{x.name}</span>
                <span className="tag red">KES {Number(x.balance).toLocaleString()}</span>
              </li>
            )} />
        </Panel>
        <Panel icon="credit-card" title="Recent Payments" subtitle="Latest fee payments received">
          <ListOrEmpty items={d.recent_payments} empty="No payments yet"
            render={(x, i) => (
              <li key={i} className="activity-row">
                <span className="activity-text">{x.name}<small>{x.when}</small></span>
                <span className="tag green">KES {Number(x.amount).toLocaleString()}</span>
              </li>
            )} />
        </Panel>
      </div>
    </div>
  );
}

const sum = (arr, key) => arr.reduce((t, x) => t + Number(x[key] || 0), 0);

function StatCard({ icon, tint, title, value, sub }) {
  return (
    <div className="card stat-card">
      <div className="stat-card-head">
        <span className="stat-title">{title}</span>
        <span className={`stat-icon ${tint}`}><Icon name={icon} size={20} /></span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
}

function InfoCard({ icon, title, lines }) {
  return (
    <div className="card info-card">
      <span className="info-icon"><Icon name={icon} size={20} /></span>
      <div>
        <div className="info-title">{title}</div>
        {lines.map((l, i) => <div key={i} className="info-line">{l}</div>)}
      </div>
    </div>
  );
}

function Panel({ icon, title, subtitle, children }) {
  return (
    <div className="card panel">
      <div className="panel-head">
        <h3><Icon name={icon} size={18} /> {title}</h3>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function ListOrEmpty({ items, empty, render }) {
  if (!items || items.length === 0) return <div className="empty-note tall">{empty}</div>;
  return <ul className="activity-list">{items.map(render)}</ul>;
}

// Flat baseline chart matching the empty Fee Collection Trend.
function EmptyLineChart() {
  const months = ['Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26'];
  return (
    <div className="line-chart">
      <div className="line-y">{[4, 3, 2, 1, 0].map((v) => <span key={v}>{v}</span>)}</div>
      <div className="line-plot"><div className="line-baseline" /></div>
      <div className="line-x">{months.map((m) => <span key={m}>{m}</span>)}</div>
    </div>
  );
}
