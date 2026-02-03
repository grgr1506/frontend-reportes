import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, User, Shield, UserPlus } from 'lucide-react';

const UserManagement = ({ token }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cargar usuarios (Asumiendo que tienes un endpoint /api/auth/users o similar)
  // Si no tienes endpoint de listar, tendrás que crearlo en el Backend
  const loadUsers = async () => {
    try {
      const res = await axios.get('http://localhost:8080/api/auth/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("¿Eliminar usuario del sistema?")) return;
    try {
      await axios.delete(`http://localhost:8080/api/auth/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch (e) { alert("Error al eliminar usuario."); }
  };

  return (
    <div className="container mt-4" style={{maxWidth:'800px'}}>
        <h4 className="fw-bold mb-4"><Shield className="me-2"/> Gestión de Usuarios</h4>
        <div className="card shadow-sm border-0">
            <div className="list-group list-group-flush">
                {users.map(u => (
                    <div key={u.id} className="list-group-item d-flex justify-content-between align-items-center p-3">
                        <div className="d-flex align-items-center">
                            <div className="bg-light rounded-circle p-2 me-3"><User size={20}/></div>
                            <div>
                                <h6 className="mb-0 fw-bold">{u.username}</h6>
                                <small className="text-muted text-uppercase">{u.role}</small>
                            </div>
                        </div>
                        <button onClick={() => handleDelete(u.id)} className="btn btn-sm btn-outline-danger">
                            <Trash2 size={16}/> Eliminar
                        </button>
                    </div>
                ))}
                {users.length === 0 && !loading && <div className="p-4 text-center text-muted">No se encontraron usuarios.</div>}
            </div>
        </div>
    </div>
  );
};

export default UserManagement;