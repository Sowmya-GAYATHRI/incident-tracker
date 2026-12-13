import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';

export default function IncidentDetail() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/incidents/${id}`);
      setIncident(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (e) => {
    setError('');
    try {
      await api.patch(`/incidents/${id}/status`, { status: e.target.value });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setError('');
    try {
      await api.post(`/incidents/${id}/comments`, { text: comment });
      setComment('');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <div className="container"><p>Loading...</p></div>;
  if (!incident) return <div className="container"><p className="error">{error || 'Incident not found'}</p><Link to="/">Back</Link></div>;

  return (
    <div className="container">
      <Link to="/">← Back to incidents</Link>
      <h1>{incident.title}</h1>
      {error && <p className="error">{error}</p>}
      <p>
        <span className={`badge sev-${incident.severity}`}>{incident.severity}</span>{' '}
        Created by {incident.createdBy?.name} on {new Date(incident.createdAt).toLocaleString()}
      </p>
      <p>{incident.description}</p>

      <label>Status: </label>
      <select value={incident.status} onChange={changeStatus}>
        <option value="open">Open</option>
        <option value="investigating">Investigating</option>
        <option value="resolved">Resolved</option>
      </select>

      <h2>Timeline</h2>
      {incident.statusHistory.length === 0 ? <p>No status changes yet.</p> : (
        <ul>
          {incident.statusHistory.map((h) => (
            <li key={h._id}>
              {h.from} → {h.to} by {h.changedBy?.name} at {new Date(h.changedAt).toLocaleString()}
            </li>
          ))}
        </ul>
      )}

      <h2>Comments</h2>
      {incident.comments.length === 0 ? <p>No comments yet.</p> : (
        <ul>
          {incident.comments.map((c) => (
            <li key={c._id}><strong>{c.author?.name}:</strong> {c.text}</li>
          ))}
        </ul>
      )}
      <form onSubmit={addComment} className="stack">
        <textarea rows="3" placeholder="Add a comment..." value={comment} onChange={(e) => setComment(e.target.value)} />
        <button type="submit">Add comment</button>
      </form>
    </div>
  );
}