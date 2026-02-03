import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import UserManagement from './components/UserManagement';
import AnomalyReview from './components/AnomalyReview';
import FileUpload from './components/FileUpload';
import { LogOut, LayoutDashboard, UploadCloud, Users, AlertTriangle } from 'lucide-react';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role')); 
  const [view, setView] = useState('dashboard');

  const login = (t, r) => { localStorage.setItem('token', t); localStorage.setItem('role', r); setToken(t); setRole(r); };
  const logout = () => { localStorage.clear(); setToken(null); setRole(null); setView('dashboard'); };

  if (!token) return <Login onLogin={login} />;

  return (
    <div className="bg-light min-vh-100">
      <nav className="navbar navbar-dark bg-dark px-4 shadow-sm">
        <span className="navbar-brand fw-bold font-monospace">GLI SYSTEM <span className="badge bg-white text-dark ms-2" style={{fontSize: '0.7rem'}}>{role}</span></span>
        <div className="d-flex gap-2">
          <button onClick={()=>setView('dashboard')} className={`btn btn-sm ${view==='dashboard'?'btn-light':'btn-outline-light'}`}><LayoutDashboard size={16} className="me-1"/> Dashboard</button>
          {role === 'ADMIN' && <button onClick={()=>setView('upload')} className={`btn btn-sm ${view==='upload'?'btn-light':'btn-outline-light'}`}><UploadCloud size={16} className="me-1"/> Cargar</button>}
          {role === 'ADMIN' && <button onClick={()=>setView('users')} className={`btn btn-sm ${view==='users'?'btn-light':'btn-outline-warning'}`}><Users size={16} className="me-1"/> Usuarios</button>}
          {['ADMIN', 'ANALYST'].includes(role) && <button onClick={()=>setView('anomalies')} className={`btn btn-sm ${view==='anomalies'?'btn-light':'btn-outline-danger'}`}><AlertTriangle size={16} className="me-1"/> Alertas</button>}
          <button onClick={logout} className="btn btn-danger btn-sm ms-3"><LogOut size={16}/></button>
        </div>
      </nav>
      <div className="fade-in"> 
        {view === 'dashboard' && <Dashboard token={token} role={role} onViewAlerts={() => setView('anomalies')} />}
        {view === 'upload' && role === 'ADMIN' && <div className="p-5 d-flex justify-content-center"><FileUpload token={token} /></div>}
        {view === 'users' && role === 'ADMIN' && <UserManagement token={token} />}
        {view === 'anomalies' && ['ADMIN', 'ANALYST'].includes(role) && <AnomalyReview token={token} />}
      </div>
    </div>
  );
}
export default App;