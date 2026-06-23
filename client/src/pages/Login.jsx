import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={submit}>
        <div className="login-brand">
          <span className="brand-mark">E</span>
          <h1>Elimikasasa</h1>
        </div>
        <p className="muted">School Management System</p>
        <label>Email or username
          {/* type="text" so plain usernames (e.g. "administrator") are accepted */}
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="text"
            autoComplete="username" required />
        </label>
        <label>Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password"
            autoComplete="current-password" required />
        </label>
        {error && <div className="error">{error}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
