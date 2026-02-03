import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle, Trash2, CheckCircle, RefreshCw, ChevronDown, ChevronUp, DollarSign, Activity } from 'lucide-react';

const formatUSD = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

const AnomalyReview = ({ token }) => {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const loadAnomalies = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:8080/api/ventas/anomalias', { headers: { Authorization: `Bearer ${token}` } });
      setAnomalies(res.data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => { loadAnomalies(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("¿Eliminar registro permanentemente?")) return;
    setProcessing(id);
    try {
      await axios.post(`http://localhost:8080/api/ventas/anomalias/${id}/DELETE`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setAnomalies(prev => prev.filter(a => a.id !== id));
    } catch (e) { alert("Error al eliminar"); } finally { setProcessing(null); }
  };

  const handleApprove = async (id) => {
    setProcessing(id);
    try {
      await axios.post(`http://localhost:8080/api/ventas/anomalias/${id}/APPROVE`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setAnomalies(prev => prev.filter(a => a.id !== id));
    } catch (e) { alert("Error al aprobar"); } finally { setProcessing(null); }
  };

  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"/></div>;

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold text-danger"><AlertTriangle className="me-2"/> Alertas de Integridad</h4>
        <button onClick={loadAnomalies} className="btn btn-outline-secondary btn-sm"><RefreshCw size={14} className="me-1"/> Actualizar</button>
      </div>

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light text-muted small text-uppercase">
              <tr>
                <th className="ps-4" style={{width:'40px'}}></th>
                <th>Fecha / ID</th>
                <th>Tipo Doc</th>
                <th>Responsable</th>
                <th>Producto / Cliente</th>
                <th className="text-end">Ingreso ($)</th>
                <th className="text-end">Costo ($)</th>
                <th className="text-end">Utilidad ($)</th>
                <th className="text-center">Acción</th>
              </tr>
            </thead>
            <tbody>
              {anomalies.map((item) => {
                const isExpanded = expandedId === item.id;
                const isNegative = item.utilidadNetaUsd < 0;
                return (
                  <React.Fragment key={item.id}>
                    <tr onClick={() => toggleExpand(item.id)} style={{cursor:'pointer', backgroundColor: isExpanded?'#fff5f5':'white'}}>
                      <td className="ps-4 text-muted">{isExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</td>
                      <td>
                        <div className="fw-bold text-dark">{item.fecha}</div>
                        <small className="text-muted">#{item.id}</small>
                      </td>
                      <td>
                        <span className={`badge ${item.tipoDoc === '07' ? 'bg-success' : 'bg-secondary'}`}>{item.tipoDoc || 'N/A'}</span>
                      </td>
                      <td>
                        <div className="fw-bold text-dark small">{item.vendedor}</div>
                        <small className="text-muted" style={{fontSize:'0.7rem'}}>{item.sede}</small>
                      </td>
                      <td style={{maxWidth:'200px'}}>
                        <div className="text-truncate fw-bold text-primary">{item.producto}</div>
                        <div className="text-truncate text-muted small">{item.cliente}</div>
                      </td>
                      
                      {/* NUEVAS COLUMNAS PARA ANÁLISIS */}
                      <td className="text-end font-monospace">{formatUSD(item.ingresoTotalUsd)}</td>
                      <td className="text-end font-monospace text-danger">{formatUSD(item.costoTotalUsd)}</td>
                      <td className={`text-end font-monospace fw-bold ${isNegative ? 'text-danger' : 'text-success'}`}>{formatUSD(item.utilidadNetaUsd)}</td>
                      
                      <td className="text-center">
                        <div className="btn-group" onClick={(e)=>e.stopPropagation()}>
                          <button onClick={() => handleApprove(item.id)} className="btn btn-sm btn-outline-success" title="Aprobar"><CheckCircle size={14}/></button>
                          <button onClick={() => handleDelete(item.id)} className="btn btn-sm btn-outline-danger" title="Eliminar"><Trash2 size={14}/></button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                        <tr className="bg-light">
                            <td colSpan={9} className="p-3">
                                <div className="alert alert-warning mb-0 d-flex align-items-center">
                                    <Activity size={18} className="me-2"/>
                                    <div>
                                        <strong>Diagnóstico:</strong> {item.motivoAnomalia}. 
                                        {item.tipoDoc !== '07' && item.utilidadNetaUsd < 0 && " Se detectó negativo en un documento que NO es Nota de Crédito. Revise costos."}
                                    </div>
                                </div>
                            </td>
                        </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {anomalies.length === 0 && <div className="p-5 text-center text-muted"><h5><CheckCircle className="text-success mb-2"/> Todo en orden</h5>No hay anomalías pendientes.</div>}
      </div>
    </div>
  );
};

export default AnomalyReview;