import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Student view of their own grades across every enrolled course.
export default function Grades() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api('/my/grades').then(setRows); }, []);

  return (
    <div>
      <h2>My Grades</h2>
      <table className="table">
        <thead>
          <tr><th>Course</th><th>Assignment</th><th>Type</th><th>Score</th><th>Feedback</th></tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.course}</td>
              <td>{r.assignment}</td>
              <td><span className="badge">{r.type}</span></td>
              <td>{r.score != null ? `${r.score} / ${r.max_points}` : <span className="muted">ungraded</span>}</td>
              <td className="muted">{r.feedback || '—'}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td className="muted">No grades yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
