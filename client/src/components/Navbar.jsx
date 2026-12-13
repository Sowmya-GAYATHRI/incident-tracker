import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav className="navbar">
      <Link to="/" className="brand">Incident Tracker</Link>
      <div className="nav-links">
        <Link to="/">Incidents</Link>
        <Link to="/new">New incident</Link>
        <Link to="/dashboard">Dashboard</Link>
        <span className="who">{user.name} ({user.role})</span>
        <button onClick={logout}>Log out</button>
      </div>
    </nav>
  );
}