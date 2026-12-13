import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';

export default function IncidentList() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: '', severity: '', search: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const params = { page, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
        const res = await api.get('/incidents', { params });
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);

  const change = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <div className="container">
      <h1>Incidents</h1>
      <div className="filters">
        <input name="search" placeholder="Search title..." value={filters.search} onChange={change} />
        <select name="status" value={filters.status} onChange={change}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
        </select>
        <select name="severity" value={filters.severity} onChange={change}>
          <option value="">All severities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? <p>Loading...</p> : data.items.length === 0 ? <p>No incidents found.</p> : (
        <ul className="incident-list">
          {data.items.map((i) => (
            <li key={i._id}>
              <Link to={`/incidents/${i._id}`}>{i.title}</Link>
              <span className={`badge sev-${i.severity}`}>{i.severity}</span>
              <span className="badge">{i.status}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {data.page} of {data.pages}</span>
        <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}