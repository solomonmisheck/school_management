import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { NAV, HELP_NAV } from '../nav.js';
import Icon from './Icons.jsx';

// School name shown in the top bar. Wired to a real School/Settings record once
// the System Settings module is built.
const SCHOOL = { name: 'Demo School', code: '000' };

const ROLE_LABEL = { admin: 'School Admin', teacher: 'Teacher', student: 'Student' };

function initials(name = '') {
  return name.split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

// True when the current path matches a link (exact for `end`, prefix otherwise).
function pathActive(pathname, to, end) {
  return end ? pathname === to : pathname === to || pathname.startsWith(to + '/');
}

// Collapsible group of sub-modules.
function NavGroup({ item, pathname }) {
  const hasActiveChild = item.children.some((c) => c.to && pathActive(pathname, c.to, c.end));
  const [open, setOpen] = useState(hasActiveChild);

  // Keep the group open whenever one of its children is the active route.
  useEffect(() => { if (hasActiveChild) setOpen(true); }, [hasActiveChild]);

  return (
    <div className="nav-group">
      <button
        className={`navlink nav-group-head${hasActiveChild ? ' active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <Icon name={item.icon} size={18} className="navlink-icon" />
        <span className="navlink-label">{item.label}</span>
        <Icon name="chevron-down" size={16} className={`navlink-caret${open ? ' up' : ''}`} />
      </button>
      {open && (
        <div className="subnav">
          {item.children.map((c) =>
            c.section ? (
              <p key={c.section} className="subnav-section">{c.section}</p>
            ) : (
              <NavLink key={c.to} to={c.to} end={c.end} className="navlink subnavlink">
                <Icon name={c.icon} size={16} className="navlink-icon" />
                <span className="navlink-label">{c.label}</span>
              </NavLink>
            )
          )}
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">E</span>
          <span className="brand-text">
            <span className="brand-name">Elimikasasa</span>
            <span className="brand-sub">SCHOOL MANAGEMENT SYSTEM</span>
            <span className="brand-tag">Proudly Kenyan • Since 2009</span>
          </span>
        </div>

        <nav className="nav">
          <p className="nav-section">Main Navigation</p>
          {NAV.map((m) =>
            m.children ? (
              <NavGroup key={m.label} item={m} pathname={pathname} />
            ) : (
              <NavLink key={m.to} to={m.to} end={m.end} className="navlink">
                <Icon name={m.icon} size={18} className="navlink-icon" />
                <span className="navlink-label">{m.label}</span>
              </NavLink>
            )
          )}

          <p className="nav-section">Help</p>
          {HELP_NAV.map((m) => (
            <NavLink key={m.to} to={m.to} className="navlink">
              <Icon name={m.icon} size={18} className="navlink-icon" />
              <span className="navlink-label">{m.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <span className="avatar">{initials(user.full_name)}</span>
          <span className="sidebar-user-info">
            <span className="sidebar-user-name">{user.full_name}</span>
            <span className="sidebar-user-email">{user.email}</span>
          </span>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-title">
            <span className="topbar-school">{SCHOOL.name}</span>
            <span className="topbar-code">(Code: {SCHOOL.code})</span>
          </div>
          <div className="topbar-right">
            <button className="icon-btn" aria-label="Billing"><Icon name="credit-card" /></button>
            <button
              className="icon-btn"
              aria-label="Toggle theme"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            >
              <Icon name="sun" />
            </button>
            <button className="icon-btn" aria-label="Notifications"><Icon name="bell" /></button>
            <button className="icon-btn" aria-label="Help"><Icon name="help-circle" /></button>
            <button className="user-chip" onClick={handleLogout} title="Log out">
              <span className="avatar">{initials(user.full_name)}</span>
              <span className="user-chip-info">
                <span className="user-chip-name">{user.full_name}</span>
                <span className="user-chip-role">{ROLE_LABEL[user.role] || user.role}</span>
              </span>
              <Icon name="chevron-down" size={16} />
            </button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
