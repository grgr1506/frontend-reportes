import React, { useState } from 'react';
import axios from 'axios';
import { Mail, Lock, LogIn } from 'lucide-react'; // Usamos icono de Mail ahora

const Login = ({ onLogin }) => {
  // Estado para los campos
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Estado para errores y carga
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // CONEXIÓN AL BACKEND
      // Nota importante: Enviamos 'email', ya no 'username'
      const response = await axios.post('http://localhost:8080/api/auth/login', {
        email: email, 
        password: password
      });

      // Si todo sale bien, extraemos token y rol
      const { token, role } = response.data;
      
      // Enviamos los datos a App.jsx para guardar la sesión
      onLogin(token, role);

    } catch (err) {
      console.error(err);
      // Mensaje de error amigable
      if (err.response && err.response.status === 401) {
        setError('Credenciales incorrectas. Verifica tu correo y contraseña.');
      } else {
        setError('Error de conexión con el servidor.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-dark">
      <div className="card p-4 shadow-lg border-0" style={{ width: '380px', borderRadius: '15px' }}>
        
        <div className="text-center mb-4">
          <h3 className="fw-bold text-primary">GLI SYSTEM</h3>
          <p className="text-muted small">Ingreso al Sistema de Control</p>
        </div>

        {error && (
          <div className="alert alert-danger p-2 small text-center" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Campo EMAIL */}
          <div className="mb-3">
            <label className="form-label fw-bold small text-secondary">Correo Corporativo</label>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Mail size={18} className="text-secondary"/>
              </span>
              <input 
                type="email" 
                className="form-control border-start-0 ps-0" 
                placeholder="ejemplo@gli.pe"
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required
                autoFocus
              />
            </div>
          </div>

          {/* Campo CONTRASEÑA */}
          <div className="mb-4">
            <label className="form-label fw-bold small text-secondary">Contraseña</label>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Lock size={18} className="text-secondary"/>
              </span>
              <input 
                type="password" 
                className="form-control border-start-0 ps-0" 
                placeholder="••••••"
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Botón INGRESAR */}
          <button 
            type="submit" 
            className="btn btn-primary w-100 fw-bold py-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <span>Cargando...</span>
            ) : (
              <>
                <LogIn size={18} className="me-2 mb-1"/> INGRESAR
              </>
            )}
          </button>
        </form>
        
        <div className="text-center mt-3">
          <small className="text-muted">Sistema de Gestión Interna v1.0</small>
        </div>
      </div>
    </div>
  );
};

export default Login;