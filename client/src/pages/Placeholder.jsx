import Icon from '../components/Icons.jsx';

// Generic "coming soon" page for sidebar modules that are not built yet.
// Each module gets wired up step by step; until then this keeps every route
// reachable without dead links.
export default function Placeholder({ title, icon }) {
  return (
    <div className="placeholder">
      <span className="placeholder-icon"><Icon name={icon} size={40} /></span>
      <h2>{title}</h2>
      <p className="muted">This module is coming soon.</p>
    </div>
  );
}
