import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import IncidentList from './pages/IncidentList';
import CreateIncident from './pages/CreateIncident';
import IncidentDetail from './pages/IncidentDetail';
import Dashboard from './pages/Dashboard';

const Layout = ({ children }) => (
  <ProtectedRoute>
    <Navbar />
    {children}
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Layout><IncidentList /></Layout>} />
      <Route path="/new" element={<Layout><CreateIncident /></Layout>} />
      <Route path="/incidents/:id" element={<Layout><IncidentDetail /></Layout>} />
      <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
    </Routes>
  );
}