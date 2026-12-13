import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';

export default function CreateIncident() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/incidents', form);
      navigate(`/incidents/${data._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>New incident</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit} className="stack">
        <label>Title</label>
        <input name="title" value={form.title} onChange={change} required />
        <label>Description</label>
        <textarea name="description" rows="4" value={form.description} onChange={change} required />
        <label>Severity</label>
        <select name="severity" value={form.severity} onChange={change}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Create incident'}</button>
      </form>
    </div>
  );
}