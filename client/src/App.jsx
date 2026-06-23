import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Students from './pages/Students.jsx';
import Transferred from './pages/Transferred.jsx';
import Classes from './pages/Classes.jsx';
import Alumni from './pages/Alumni.jsx';
import Placeholder from './pages/Placeholder.jsx';
import { navRoutes } from './nav.js';

// Routes that have a real page built. Anything else falls back to Placeholder.
const PAGES = {
  '/students': Students,
  '/students/transferred': Transferred,
  '/students/classes': Classes,
  '/students/alumni': Alumni,
};

// Gate that redirects unauthenticated users to the login screen.
function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

// Every routable leaf comes from the shared nav config. '/' is the real
// dashboard; the rest render a shared placeholder until their module is built.
const LEAVES = navRoutes();

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        {LEAVES.filter((l) => l.to !== '/').map((l) => {
          const Page = PAGES[l.to];
          return (
            <Route
              key={l.to}
              path={l.to}
              element={Page ? <Page /> : <Placeholder title={l.label} icon={l.icon} />}
            />
          );
        })}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
