import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

const STATUSES = ['open', 'investigating', 'resolved'];
const SEVERITIES = ['critical', 'high', 'medium', 'low'];

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/incidents/stats')
      .then((res) => setStats({ status: toMap(res.data.byStatus), severity: toMap(res.data.bySeverity) }))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="container"><p className="error">{error}</p></div>;
  if (!stats) return <div className="container"><p>Loading...</p></div>;

  return (
    <div className="container">
      <h1>Dashboard</h1>

      <h2>By status</h2>
      <div className="cards">
        {STATUSES.map((s) => (
          <div className="card" key={s}>
            <div className="count">{stats.status[s] || 0}</div>
            <div>{s}</div>
          </div>
        ))}
      </div>

      <h2>By severity</h2>
      <div className="cards">
        {SEVERITIES.map((s) => (
          <div className={`card sev-${s}`} key={s}>
            <div className="count">{stats.severity[s] || 0}</div>
            <div>{s}</div>
          </div>
        ))}
      </div>
    </div>
  );
}