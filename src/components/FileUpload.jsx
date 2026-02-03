import React, { useState } from 'react';
import axios from 'axios';
import { UploadCloud, FileSpreadsheet, CheckCircle, AlertTriangle, DollarSign, Trash2 } from 'lucide-react';

const FileUpload = ({ token }) => {
  const [fileLinros, setFileLinros] = useState(null);
  const [fileInter, setFileInter] = useState(null);
  const [fileSaldo, setFileSaldo] = useState(null);
  
  const [status, setStatus] = useState('idle');
  const [msg, setMsg] = useState('');

  const handleUpload = async () => {
    if (!fileLinros && !fileInter && !fileSaldo) {
      setMsg("Selecciona al menos un archivo.");
      return;
    }

    const formData = new FormData();
    if (fileLinros) formData.append('fileLinros', fileLinros);
    if (fileInter) formData.append('fileInterinsumos', fileInter);
    if (fileSaldo) formData.append('fileSaldo', fileSaldo); // Nombre corregido

    setStatus('uploading');
    setMsg('Procesando datos y buscando anomalías...');

    try {
      // Petición al Backend
      const res = await axios.post('http://localhost:8080/api/ventas/upload', formData, {
        headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
        }
      });
      setStatus('success');
      setMsg(res.data);
      
      // Limpiar inputs
      setFileLinros(null); setFileInter(null); setFileSaldo(null);
      document.getElementById('inLin').value = ""; 
      document.getElementById('inInt').value = ""; 
      document.getElementById('inSal').value = "";

    } catch (error) {
      setStatus('error');
      console.error(error);
      setMsg('Error en la carga. Revisa que el Excel no tenga fórmulas rotas.');
    }
  };

  return (
    <div className="card shadow-lg border-0" style={{ maxWidth: '600px', width: '100%' }}>
      <div className="card-header bg-dark text-white text-center py-3">
        <h5 className="mb-0 fw-bold"><UploadCloud className="me-2"/> Centro de Carga</h5>
      </div>
      <div className="card-body p-4">
        <div className="mb-3">
          <label className="fw-bold text-primary"><FileSpreadsheet size={18}/> Ventas LINROS</label>
          <input id="inLin" type="file" className="form-control" accept=".xlsx" onChange={(e) => setFileLinros(e.target.files[0])} />
        </div>
        <div className="mb-3">
          <label className="fw-bold text-info"><FileSpreadsheet size={18}/> Ventas INTERINSUMOS</label>
          <input id="inInt" type="file" className="form-control" accept=".xlsx" onChange={(e) => setFileInter(e.target.files[0])} />
        </div>
        <div className="mb-4">
          <label className="fw-bold text-success"><DollarSign size={18}/> Saldo Valorado ($)</label>
          <input id="inSal" type="file" className="form-control" accept=".xlsx" onChange={(e) => setFileSaldo(e.target.files[0])} />
        </div>

        <button onClick={handleUpload} disabled={status === 'uploading'} className="btn btn-primary w-100 fw-bold py-2">
          {status === 'uploading' ? 'PROCESANDO...' : 'PROCESAR ARCHIVOS'}
        </button>

        {status === 'success' && <div className="alert alert-success mt-3"><CheckCircle size={16} className="me-2"/> {msg}</div>}
        {status === 'error' && <div className="alert alert-danger mt-3"><AlertTriangle size={16} className="me-2"/> {msg}</div>}
      </div>
    </div>
  );
};

export default FileUpload;