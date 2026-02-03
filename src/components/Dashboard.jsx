import React, { useState, useMemo, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler, BarElement
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { 
  Filter, Activity, DollarSign, ShoppingCart, Shield, Calendar, ChevronDown, ChevronRight, 
  PieChart, BarChart3, User, MapPin, Search, ArrowUpDown, AlertTriangle, MoreHorizontal, Download, RefreshCw
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler, BarElement);

// --- TEMA VISUAL (PROFESIONAL) ---
const theme = {
  colors: {
    primary: '#2563eb', // Royal Blue
    secondary: '#64748b', // Slate
    success: '#10b981', // Emerald
    warning: '#f59e0b', // Amber
    danger: '#ef4444', // Red
    dark: '#0f172a', // Navy Dark
    light: '#f8fafc',
    white: '#ffffff',
    border: '#e2e8f0'
  },
  shadows: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    glow: '0 0 20px rgba(37, 99, 235, 0.15)'
  }
};

const styles = {
  card: { 
    border: `1px solid ${theme.colors.border}`, 
    borderRadius: '16px', 
    boxShadow: theme.shadows.sm, 
    background: theme.colors.white,
    transition: 'all 0.3s ease'
  },
  kpiCard: {
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    color: 'white',
    boxShadow: theme.shadows.lg,
    border: 'none',
    position: 'relative',
    overflow: 'hidden'
  },
  stickyHeader: { 
    position: 'sticky', 
    top: 0, 
    zIndex: 10, 
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(8px)',
    borderBottom: `1px solid ${theme.colors.border}`
  },
  rowClickable: { cursor: 'pointer', transition: 'background-color 0.2s ease' },
  detailRow: { backgroundColor: '#f8fafc', borderLeft: `4px solid ${theme.colors.primary}` }
};

const formatUSD = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
const formatNumber = (val) => new Intl.NumberFormat('en-US').format(val);

// --- COMPONENTE TIMELINE ---
const TimelineSelector = ({ data, range, onChange }) => {
  const granularity = useMemo(() => {
    if (!data.length) return 'month';
    const dates = data.map(d => new Date(d.fecha).getTime()).filter(t => !isNaN(t));
    if (!dates.length) return 'month';
    const min = Math.min(...dates);
    const max = Math.max(...dates);
    const diffDays = (max - min) / (1000 * 60 * 60 * 24);
    if (diffDays <= 60) return 'day';
    return 'month';
  }, [data]);

  const timelineData = useMemo(() => {
    const map = {};
    data.forEach(d => {
      const key = (d.fecha && d.fecha.length >= 7) ? (granularity === 'day' ? d.fecha : d.fecha.substring(0, 7)) : 'Sin Fecha';
      map[key] = (map[key] || 0) + d.ingresoUSD;
    });
    return Object.entries(map).sort((a,b) => a[0].localeCompare(b[0]));
  }, [data, granularity]);

  const maxVal = Math.max(...timelineData.map(d => d[1]), 1);

  return (
    <div className="card mb-4" style={styles.card}>
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h6 className="text-dark fw-bold m-0 d-flex align-items-center"><Calendar size={18} className="me-2 text-primary"/> LÍNEA DE TIEMPO</h6>
            <small className="text-muted">Selecciona un periodo para filtrar métricas.</small>
          </div>
          <button onClick={() => onChange({ start: null, end: null })} className="btn btn-sm btn-light border text-danger fw-bold hover-scale">
            <RefreshCw size={14} className="me-1"/> RESET
          </button>
        </div>
        <div className="d-flex align-items-end w-100 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
          {timelineData.map(([dateKey, val]) => {
            const isActive = range.start === dateKey || range.end === dateKey;
            const isInRange = range.start && range.end && dateKey > range.start && dateKey < range.end;
            return (
              <div 
                key={dateKey} 
                onClick={() => (!range.start || (range.start && range.end)) ? onChange({ start: dateKey, end: null }) : onChange({ start: [range.start, dateKey].sort()[0], end: [range.start, dateKey].sort()[1] })} 
                className="d-flex flex-column align-items-center justify-content-end cursor-pointer px-1 flex-shrink-0"
                style={{ minWidth: '45px', height: '100px' }} 
                title={`${dateKey}: ${formatUSD(val)}`}
              >
                <div 
                    className="rounded-top w-100 position-relative" 
                    style={{ 
                        height: `${Math.max((val/maxVal)*100, 15)}%`, 
                        backgroundColor: isActive ? theme.colors.primary : (isInRange ? '#93c5fd' : '#cbd5e1'), 
                        opacity: isInRange && !isActive ? 0.6 : 1,
                        transition: 'all 0.3s ease',
                        borderRadius: '4px 4px 0 0'
                    }}
                >
                    {isActive && <div className="position-absolute top-0 start-50 translate-middle bg-white border border-primary rounded-circle" style={{width:'8px', height:'8px'}}></div>}
                </div>
                <span className="mt-2 fw-semibold text-secondary" style={{fontSize: '0.65rem'}}>{granularity==='day'?dateKey.substring(8):dateKey}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// --- MULTI SELECTOR ---
const MultiSelect = ({ label, options, selected = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false); const [term, setTerm] = useState(""); const ref = useRef(null);
  useEffect(() => { const clickOut = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false); }; document.addEventListener("mousedown", clickOut); return () => document.removeEventListener("mousedown", clickOut); }, []);
  const safeOptions = Array.isArray(options) ? options : [];
  const filtered = safeOptions.filter(o => String(o).toLowerCase().includes(term.toLowerCase()));
  const toggleOption = (opt) => selected.includes(opt) ? onChange(selected.filter(i => i !== opt)) : onChange([...selected, opt]);
  const toggleAll = () => filtered.every(o => selected.includes(o)) ? onChange(selected.filter(s => !filtered.includes(s))) : onChange([...selected, ...filtered.filter(o => !selected.includes(o))]);
  
  return (
    <div className="position-relative w-100" ref={ref}>
      <label className="text-secondary fw-bold text-uppercase mb-1" style={{fontSize: '0.65rem', letterSpacing:'0.5px'}}>{label}</label>
      <button onClick={() => setIsOpen(!isOpen)} className={`btn btn-sm w-100 d-flex justify-content-between align-items-center text-start border transition-all ${selected.length>0?'bg-primary bg-opacity-10 text-primary border-primary':'bg-white text-dark'}`} style={{ borderRadius: '8px', height: '42px' }}>
        <span className="text-truncate fw-medium">{selected.length===0?"Todos":`${selected.length} selec.`}</span><ChevronDown size={14} className="opacity-50" />
      </button>
      {isOpen && (
        <div className="position-absolute start-0 w-100 bg-white shadow-lg p-2 rounded-3 border mt-1 animate-in" style={{ maxHeight: '250px', overflowY: 'auto', zIndex: 1050 }}>
          <input className="form-control form-control-sm mb-2 bg-light border-0" placeholder="Buscar..." value={term} onChange={e => setTerm(e.target.value)} autoFocus />
          <div className="d-flex justify-content-between px-1 mb-2 border-bottom pb-2">
            <button onClick={toggleAll} className="btn btn-sm text-primary p-0 fw-bold" style={{fontSize:'0.7rem'}}>Todos</button>
            <button onClick={() => onChange([])} className="btn btn-sm text-danger p-0 fw-bold" style={{fontSize:'0.7rem'}}>Borrar</button>
          </div>
          {filtered.map((opt, i) => (
            <button key={i} onClick={() => toggleOption(opt)} className={`btn btn-sm w-100 text-start text-truncate mb-1 rounded-2 ${selected.includes(opt)?'bg-primary text-white shadow-sm':'btn-ghost text-dark hover-bg-light'}`} style={{fontSize:'0.8rem'}}>{opt}</button>
          ))}
        </div>
      )}
    </div>
  );
};

// --- DASHBOARD PRINCIPAL ---
const Dashboard = ({ token, role, onViewAlerts }) => {
  const [data, setData] = useState({ rawSales: [] });
  const [loading, setLoading] = useState(true);
  const [anomaliesCount, setAnomaliesCount] = useState(0);
  const [currentTab, setCurrentTab] = useState('ventas');

  // Estados UI
  const [filters, setFilters] = useState({ empresa: [], vendedor: [], equipo: [], partner: [], producto: [], catN2: [], catN1: [] });
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [groupBy, setGroupBy] = useState('vendedor');
  const [activeSede, setActiveSede] = useState('LIMA'); 
  const [showFilters, setShowFilters] = useState(true);
  const [expandedRow, setExpandedRow] = useState(null); 
  const [expandedPurchaseRow, setExpandedPurchaseRow] = useState(null);
  const [mainSort, setMainSort] = useState({ key: 'utilidadUSD', dir: 'desc' });
  const [buyFilters, setBuyFilters] = useState({ condicion: [], vendedor: [], catN2: [] });
  const [buySearchTerm, setBuySearchTerm] = useState('');

  const clearFilters = () => setFilters({ empresa: [], vendedor: [], equipo: [], partner: [], producto: [], catN2: [], catN1: [] });
  const toggleRow = (id) => setExpandedRow(expandedRow === id ? null : id);
  const togglePurchaseRow = (id) => setExpandedPurchaseRow(expandedPurchaseRow === id ? null : id);

  useEffect(() => {
    if (role === 'COMPRAS') setCurrentTab('compras');
    else if (role === 'VENTAS') setCurrentTab('ventas');
    else setCurrentTab('admin'); 
  }, [role]);

  useEffect(() => {
    const fetchData = async () => {
        try {
            const res = await axios.get('http://localhost:8080/api/ventas', { headers: { Authorization: `Bearer ${token}` } });
            setData({ rawSales: res.data });
            if (['ADMIN', 'ANALYST'].includes(role)) {
                const resAlerts = await axios.get('http://localhost:8080/api/ventas/anomalias', { headers: { Authorization: `Bearer ${token}` } });
                setAnomaliesCount(resAlerts.data.length);
            }
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    if (token) fetchData();
  }, [token, role]);

  // 1. DATA PROCESSING (AQUÍ APLICAMOS EL FILTRO DE LINROS)
  const rawData = useMemo(() => {
    if (!data?.rawSales || !Array.isArray(data.rawSales)) return [];
    return data.rawSales
        // FILTRO MAESTRO: EXCLUIR LINROS COMO PARTNER
        .filter(d => !d.partner || !d.partner.toUpperCase().includes("LINROS")) 
        .map((d, idx) => {
            const equipoStr = (d.equipo || "SIN EQUIPO").toUpperCase();
            const vendedorStr = (d.vendedor || "").toUpperCase();
            let sede = "LIMA"; 
            if (vendedorStr.includes("TRUJILLO") || equipoStr.includes("TRUJILLO")) sede = "TRUJILLO";
            else if (vendedorStr.includes("AREQUIPA") || equipoStr.includes("AREQUIPA")) sede = "AREQUIPA";

            return {
                id: idx,
                empresa: d.empresa || "SIN EMPRESA",
                vendedor: d.vendedor || "SIN VENDEDOR",
                equipo: equipoStr,
                sede: sede,
                partner: d.partner || "SIN CLIENTE",
                producto: d.producto || "SIN PRODUCTO",
                catN1: d.catN1 || "OTROS",
                catN2: d.catN2 || "OTROS",
                fecha: (d.fecha && d.fecha.length >= 10) ? d.fecha.substring(0, 10) : '2026-01-01',
                ingresoUSD: Number(d.ingresoTotalUsd || d.ingresoTotalUSD || 0),
                costoUSD: Number(d.costoTotalUsd || d.costoTotalUSD || 0), 
                utilidadUSD: Number(d.utilidadNetaUsd || d.utilidadNetaUSD || 0),
                cantidad: Number(d.cantidad || 0)
            };
        });
  }, [data]);

  // 2. FILTROS
  const filteredData = useMemo(() => {
    return rawData.filter(row => {
      if (dateRange.start && row.fecha < dateRange.start) return false;
      if (dateRange.end && row.fecha > dateRange.end) return false;
      return Object.keys(filters).every(key => filters[key].length === 0 || filters[key].includes(row[key]));
    });
  }, [rawData, filters, dateRange]);

  const totalIngresoUSDGlobal = filteredData.reduce((acc, row) => acc + row.ingresoUSD, 0);
  const totalUtilidadUSDGlobal = filteredData.reduce((acc, row) => acc + row.utilidadUSD, 0);
  const margenPromedio = totalIngresoUSDGlobal === 0 ? 0 : (totalUtilidadUSDGlobal / totalIngresoUSDGlobal) * 100;

  // 3. CHART INTELIGENTE
  const chartData = useMemo(() => {
      if (filteredData.length === 0) return { labels: [], datasets: [] };
      const dates = filteredData.map(r => new Date(r.fecha).getTime()).filter(t => !isNaN(t));
      let isDaily = false;
      if (dates.length > 0) {
          const min = Math.min(...dates);
          const max = Math.max(...dates);
          isDaily = (max - min) / (1000 * 60 * 60 * 24) <= 60; 
      }
      const map = {};
      filteredData.forEach(r => {
          const key = isDaily ? r.fecha : r.fecha.substring(0, 7); 
          map[key] = (map[key] || 0) + r.ingresoUSD;
      });
      const labels = Object.keys(map).sort();
      return {
          labels,
          datasets: [{
              label: isDaily ? 'Venta Diaria ($)' : 'Venta Mensual ($)',
              data: labels.map(k => map[k]),
              borderColor: theme.colors.primary,
              backgroundColor: (context) => {
                  const ctx = context.chart.ctx;
                  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
                  gradient.addColorStop(0, 'rgba(37, 99, 235, 0.4)');
                  gradient.addColorStop(1, 'rgba(37, 99, 235, 0.0)');
                  return gradient;
              },
              fill: true, tension: 0.4, pointRadius: isDaily ? 3 : 5,
              pointBackgroundColor: theme.colors.white, pointBorderColor: theme.colors.primary, pointBorderWidth: 2
          }]
      };
  }, [filteredData]);

  // 4. LOGICA COMPRAS
  const automatedPurchases = useMemo(() => {
    const map = {};
    rawData.forEach(row => {
        if (row.catN1 === 'SERVICIOS') return;
        const key = `${row.producto}|${row.sede}`;
        if (!map[key]) map[key] = { id: key, producto: row.producto, sede: row.sede, catN2: row.catN2, totalQty: 0, vendors: new Map() };
        map[key].totalQty += row.cantidad;
        map[key].vendors.set(row.vendedor, (map[key].vendors.get(row.vendedor)||0) + row.cantidad);
    });
    return Object.values(map).map(item => {
        const uniqueVendors = item.vendors.size;
        let condicion = uniqueVendors > 2 ? "DE LÍNEA" : "A PEDIDO";
        return { 
            ...item, promedio: item.totalQty / 12, uniqueVendorsCount: uniqueVendors, condicion, 
            vendorString: Array.from(item.vendors.keys()).slice(0,3).join(", "), 
            vendorDetails: Array.from(item.vendors.entries()).map(([name, qty]) => ({ name, qty })).sort((a,b) => b.qty - a.qty) 
        };
    }).sort((a,b) => b.promedio - a.promedio);
  }, [rawData]);

  const purchasesBySede = useMemo(() => {
      return automatedPurchases.filter(p => p.sede === activeSede).filter(row => {
          if (buySearchTerm && !row.producto.toLowerCase().includes(buySearchTerm.toLowerCase())) return false;
          if (buyFilters.condicion.length > 0 && !buyFilters.condicion.includes(row.condicion)) return false;
          if (buyFilters.catN2.length > 0 && !buyFilters.catN2.includes(row.catN2)) return false;
          if (buyFilters.vendedor.length > 0) {
             const sellers = row.vendorDetails.map(v => v.name);
             if (!buyFilters.vendedor.some(s => sellers.includes(s))) return false;
          }
          return true;
      });
  }, [automatedPurchases, activeSede, buyFilters, buySearchTerm]);

  // 5. PIVOTE
  const getPivotedDataForSede = (sedeName) => {
    const dataForSede = filteredData.filter(r => r.sede === sedeName);
    const map = {}; const pk = groupBy === 'cliente' ? 'partner' : groupBy === 'producto' ? 'producto' : 'vendedor';
    dataForSede.forEach(r => {
      const k = r[pk]||'N/A';
      if(!map[k]) map[k] = { key: k, uniqueId: `${sedeName}-${k}`, ingresoUSD: 0, costoUSD:0, utilidadUSD:0, cantidad:0 };
      map[k].ingresoUSD += r.ingresoUSD; map[k].costoUSD += r.costoUSD; map[k].utilidadUSD += r.utilidadUSD; map[k].cantidad += r.cantidad;
    });
    return Object.values(map).sort((a,b) => {
        let valA, valB;
        if(mainSort.key === 'utilidadUSD') { valA = a.utilidadUSD; valB = b.utilidadUSD; }
        else if(mainSort.key === 'ingresoUSD') { valA = a.ingresoUSD; valB = b.ingresoUSD; }
        else if(mainSort.key === 'costoUSD') { valA = a.costoUSD; valB = b.costoUSD; }
        return mainSort.dir === 'asc' ? valA - valB : valB - valA;
    });
  };

  const getRowDetails = (groupKey, sedeName) => {
      return filteredData.filter(r => (groupBy==='cliente'?r.partner:groupBy==='producto'?r.producto:r.vendedor) === groupKey && r.sede === sedeName)
        .map(r => ({ col1: r.fecha, catN2: r.catN2, col2: r.producto, ingreso: r.ingresoUSD }));
  };

  const handleMainSort = (key) => setMainSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  const filterOptions = useMemo(() => { const opts = { empresa: new Set(), vendedor: new Set(), equipo: new Set(), partner: new Set(), producto: new Set(), catN2: new Set(), catN1: new Set() }; rawData.forEach(r => { Object.keys(opts).forEach(k => { if(r[k]) opts[k].add(r[k]) }) }); return Object.fromEntries(Object.entries(opts).map(([k,v]) => [k, Array.from(v).sort()])); }, [rawData]);
  const buyFilterOptions = useMemo(() => { const dataSede = automatedPurchases.filter(p => p.sede === activeSede); const opts = { vendedor: new Set(), condicion: new Set(), catN2: new Set() }; dataSede.forEach(r => { opts.condicion.add(r.condicion); if(r.catN2) opts.catN2.add(r.catN2); r.vendorDetails.forEach(v => opts.vendedor.add(v.name)); }); return Object.fromEntries(Object.entries(opts).map(([k,v]) => [k, Array.from(v).sort()])); }, [automatedPurchases, activeSede]);

  if (loading) return <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-light"><div className="spinner-border text-primary mb-3"/><h5 className="text-muted fw-bold">Cargando GLI Intelligence...</h5></div>;

  return (
    <div className="min-vh-100 pb-5" style={{backgroundColor: '#f1f5f9', fontFamily: 'Inter, system-ui, sans-serif'}}>
      <nav className="navbar navbar-expand-lg bg-white sticky-top px-4 py-3" style={{boxShadow: theme.shadows.sm, zIndex: 100}}>
        <div className="container-fluid p-0 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-3">
            <div className="bg-dark text-white p-2 rounded-3 shadow-sm d-flex align-items-center justify-content-center" style={{width:'42px', height:'42px'}}><Shield size={22}/></div>
            <div><h5 className="fw-black m-0 text-dark">GLI <span className="text-primary">CONTROL</span></h5><small className="text-muted fw-bold text-uppercase" style={{fontSize:'0.65rem'}}>Rol: {role}</small></div>
          </div>
          <div className="d-flex align-items-center gap-3">
            {['ADMIN', 'ANALYST'].includes(role) && (<button className={`btn btn-sm fw-bold px-3 py-2 rounded-pill d-flex align-items-center transition-all ${anomaliesCount > 0 ? 'btn-danger shadow-lg animate-pulse' : 'btn-outline-success bg-white text-success border-success'}`} onClick={onViewAlerts}><AlertTriangle size={16} className="me-2"/> {anomaliesCount > 0 ? `${anomaliesCount} Alertas` : 'Sistema Saludable'}</button>)}
            <div className="d-flex bg-light p-1 rounded-pill border">
              {['ADMIN', 'ANALYST'].includes(role) && <button onClick={() => setCurrentTab('admin')} className={`btn btn-sm fw-bold px-4 rounded-pill transition-all ${currentTab === 'admin' ? 'bg-dark text-white shadow-md' : 'text-muted hover-text-dark'}`}>Admin</button>}
              {['ADMIN', 'ANALYST', 'VENTAS'].includes(role) && <button onClick={() => setCurrentTab('ventas')} className={`btn btn-sm fw-bold px-4 rounded-pill transition-all ${currentTab === 'ventas' ? 'bg-dark text-white shadow-md' : 'text-muted hover-text-dark'}`}>Ventas</button>}
              {['ADMIN', 'ANALYST', 'COMPRAS'].includes(role) && <button onClick={() => setCurrentTab('compras')} className={`btn btn-sm fw-bold px-4 rounded-pill transition-all ${currentTab === 'compras' ? 'bg-dark text-white shadow-md' : 'text-muted hover-text-dark'}`}>Compras</button>}
            </div>
          </div>
        </div>
      </nav>

      <div className="container-fluid px-4 mt-4" style={{maxWidth: '1600px'}}>
        {(currentTab === 'admin' || currentTab === 'ventas') && (
            <div className="row g-4 mb-4">
                <div className="col-lg-8">
                    <TimelineSelector data={rawData} range={dateRange} onChange={setDateRange} />
                    <div className="card p-4 mb-4" style={styles.card}>
                        <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-2"><h6 className="text-dark fw-bold text-uppercase m-0 d-flex align-items-center"><Filter size={16} className="me-2 text-primary"/> Filtros Avanzados</h6><button onClick={() => setShowFilters(!showFilters)} className="btn btn-sm btn-link text-decoration-none fw-bold">{showFilters ? 'Ocultar' : 'Mostrar'}</button></div>
                        {showFilters && (<div className="row g-3"><div className="col-md-3"><MultiSelect label="Empresa" options={filterOptions.empresa} selected={filters.empresa} onChange={v=>setFilters({...filters,empresa:v})} /></div><div className="col-md-3"><MultiSelect label="Vendedor" options={filterOptions.vendedor} selected={filters.vendedor} onChange={v=>setFilters({...filters,vendedor:v})} /></div><div className="col-md-3"><MultiSelect label="Equipo" options={filterOptions.equipo} selected={filters.equipo} onChange={v=>setFilters({...filters,equipo:v})} /></div><div className="col-md-3"><MultiSelect label="Partner" options={filterOptions.partner} selected={filters.partner} onChange={v=>setFilters({...filters,partner:v})} /></div><div className="col-md-3"><MultiSelect label="Producto" options={filterOptions.producto} selected={filters.producto} onChange={v=>setFilters({...filters,producto:v})} /></div><div className="col-md-3"><MultiSelect label="Categoría N2" options={filterOptions.catN2} selected={filters.catN2} onChange={v=>setFilters({...filters,catN2:v})} /></div><div className="col-md-3"><MultiSelect label="Categoría N1" options={filterOptions.catN1} selected={filters.catN1} onChange={v=>setFilters({...filters,catN1:v})} /></div><div className="col-md-3 d-flex align-items-end"><button onClick={clearFilters} className="btn btn-sm btn-outline-danger w-100 fw-bold border-2" style={{height:'42px'}}>LIMPIAR TODO</button></div></div>)}
                    </div>
                    <div className="card mb-4 border-0 bg-transparent"><div className="d-flex gap-2 mb-3"><button onClick={()=>setGroupBy('vendedor')} className={`btn btn-sm fw-bold rounded-pill px-4 shadow-sm transition-all ${groupBy==='vendedor'?'bg-primary text-white border-0':'bg-white text-secondary border'}`}>Por Vendedores</button><button onClick={()=>setGroupBy('cliente')} className={`btn btn-sm fw-bold rounded-pill px-4 shadow-sm transition-all ${groupBy==='cliente'?'bg-primary text-white border-0':'bg-white text-secondary border'}`}>Por Clientes</button><button onClick={()=>setGroupBy('producto')} className={`btn btn-sm fw-bold rounded-pill px-4 shadow-sm transition-all ${groupBy==='producto'?'bg-primary text-white border-0':'bg-white text-secondary border'}`}>Por Productos</button></div>
                        {['LIMA', 'TRUJILLO', 'AREQUIPA'].map((sede) => {
                            const pivotedSedeData = getPivotedDataForSede(sede);
                            if (pivotedSedeData.length === 0) return null; 
                            const bgHeader = sede === 'LIMA' ? '#eff6ff' : (sede === 'TRUJILLO' ? '#fef2f2' : '#f0fdf4');
                            const textHeader = sede === 'LIMA' ? '#1e40af' : (sede === 'TRUJILLO' ? '#991b1b' : '#166534');
                            const borderHeader = sede === 'LIMA' ? '#bfdbfe' : (sede === 'TRUJILLO' ? '#fecaca' : '#bbf7d0');
                            return (
                                <div key={sede} className="card mb-4 border-0 shadow-sm" style={{borderRadius:'16px', overflow:'hidden'}}>
                                    <div className="px-4 py-3 d-flex align-items-center justify-content-between" style={{backgroundColor: bgHeader, borderBottom: `1px solid ${borderHeader}`}}><div className="d-flex align-items-center"><div className="p-2 rounded-circle bg-white me-3 shadow-sm"><MapPin size={18} color={textHeader}/></div><h5 className="fw-bold m-0" style={{color: textHeader}}>{sede}</h5></div><div className="bg-white px-3 py-1 rounded-pill border shadow-sm"><h6 className="m-0 fw-bold text-dark">{formatUSD(pivotedSedeData.reduce((a,b)=>a+b.ingresoUSD,0))}</h6></div></div>
                                    <div className="table-responsive" style={{maxHeight:'500px'}}><table className="table table-hover align-middle mb-0 w-100"><thead style={styles.stickyHeader}><tr className="text-secondary text-uppercase small"><th className="ps-4 py-3 text-center">#</th><th style={{minWidth:'200px'}}>Concepto</th>{currentTab === 'admin' && <><th className="text-end cursor-pointer hover-text-primary" onClick={()=>handleMainSort('costoUSD')}>Costo $ {mainSort.key==='costoUSD' && <ArrowUpDown size={12}/>}</th><th className="text-end cursor-pointer hover-text-primary" onClick={()=>handleMainSort('ingresoUSD')}>Ingreso $ {mainSort.key==='ingresoUSD' && <ArrowUpDown size={12}/>}</th><th className="text-end cursor-pointer hover-text-primary" onClick={()=>handleMainSort('utilidadUSD')}>Utilidad $ {mainSort.key==='utilidadUSD' && <ArrowUpDown size={12}/>}</th><th className="text-center">Margen %</th></>}{currentTab !== 'admin' && <><th className="text-end">Ingreso $</th><th className="text-end">Cantidad</th></>}</tr></thead><tbody>{pivotedSedeData.map(row => (
                                        <React.Fragment key={row.uniqueId}><tr onClick={() => toggleRow(row.uniqueId)} className="group" style={{...styles.rowClickable, backgroundColor: expandedRow === row.uniqueId ? '#f1f5f9' : 'white'}}><td className="ps-4 text-center text-muted">{expandedRow === row.uniqueId ? <ChevronDown size={16} className="text-primary"/> : <ChevronRight size={16}/>}</td><td className="fw-semibold text-dark">{row.key}</td>{currentTab === 'admin' ? <><td className="text-end text-muted font-monospace">{formatUSD(row.costoUSD)}</td><td className="text-end fw-bold text-dark font-monospace">{formatUSD(row.ingresoUSD)}</td><td className={`text-end fw-bold font-monospace ${row.utilidadUSD<0?'text-danger':'text-success'}`}>{formatUSD(row.utilidadUSD)}</td><td className="text-center"><span className={`badge rounded-pill ${row.ingresoUSD>0 && (row.utilidadUSD/row.ingresoUSD)>0.3?'bg-success bg-opacity-10 text-success':'bg-warning bg-opacity-10 text-warning'} border`}>{row.ingresoUSD ? ((row.utilidadUSD/row.ingresoUSD)*100).toFixed(1) : 0}%</span></td></> : <><td className="text-end fw-bold text-primary font-monospace">{formatUSD(row.ingresoUSD)}</td><td className="text-end text-secondary font-monospace">{formatNumber(row.cantidad)}</td></>}</tr>{expandedRow === row.uniqueId && <tr className="bg-light shadow-inner"><td colSpan={currentTab==='admin'?6:4} className="p-0 border-0"><div className="p-4" style={styles.detailRow}><div className="card border shadow-sm"><div className="card-header bg-white border-bottom fw-bold text-uppercase small text-muted">Detalle</div><table className="table table-sm mb-0 small table-borderless"><thead className="bg-light"><tr><th className="ps-3">Fecha</th><th>Detalle / Producto</th><th>Categoría</th><th className="text-end pe-3">Ingreso</th></tr></thead><tbody>{getRowDetails(row.key, sede).map((d, ix) => (<tr key={ix} className="border-bottom border-light"><td className="ps-3 text-muted font-monospace">{d.col1}</td><td className="fw-semibold text-dark">{d.col2}</td><td><span className="badge bg-light text-secondary border">{d.catN2}</span></td><td className="text-end pe-3 fw-bold text-dark">{formatUSD(d.ingreso)}</td></tr>))}</tbody></table></div></div></td></tr>}</React.Fragment>))}</tbody></table></div></div>
                            );
                        })}
                    </div>
                </div>
                <div className="col-lg-4"><div className="sticky-top" style={{ top: '100px', zIndex: 1 }}><div className="d-flex flex-column gap-4"><div className="card p-4 d-flex flex-column justify-content-center text-center position-relative" style={{...styles.card, ...styles.kpiCard}}><div className="position-absolute top-0 start-0 w-100 h-100" style={{background: 'radial-gradient(circle at top right, rgba(255,255,255,0.1), transparent)', pointerEvents:'none'}}></div><h6 className="text-white-50 text-uppercase fw-bold mb-2">Ingreso Total</h6><h2 className="fw-black m-0 text-white" style={{fontSize:'3rem', letterSpacing:'-1px'}}>{formatUSD(totalIngresoUSDGlobal)}</h2>{currentTab === 'admin' && <div className="mt-4 pt-3 border-top border-white border-opacity-10"><div className="d-flex justify-content-between align-items-center px-2"><span className="text-white-50 small fw-bold text-uppercase">Margen Global</span><span className="badge bg-warning text-dark fw-bold fs-6 shadow-sm px-3">{margenPromedio.toFixed(2)}%</span></div></div>}</div><div className="card p-4" style={styles.card}><h6 className="text-secondary text-uppercase fw-bold mb-4 d-flex align-items-center"><Activity size={16} className="me-2 text-primary"/> Tendencia de Ventas</h6><div style={{height:'220px'}}><Line data={chartData} options={{maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{x:{grid:{display:false}}, y:{display:false}}}} /></div></div></div></div></div>
            </div>
        )}

        {/* --- VISTA COMPRAS --- */}
        {currentTab === 'compras' && (
            <div className="row g-4"><div className="col-12"><div className="card p-4 mb-4" style={styles.card}><div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3"><div><h4 className="fw-bold text-dark m-0 d-flex align-items-center gap-2"><ShoppingCart size={24} className="text-primary"/> Gestión de Reposición ({activeSede})</h4><p className="text-muted small m-0 mt-1"><span className="badge bg-success bg-opacity-10 text-success border border-success me-2">DE LÍNEA</span> Producto con más de 2 vendedores activos</p></div><div className="d-flex bg-light p-1 rounded-3 gap-1 border">{['LIMA', 'TRUJILLO', 'AREQUIPA'].map(sede => (<button key={sede} onClick={() => { setActiveSede(sede); setBuyFilters({condicion:[], vendedor:[], catN2: []}); setBuySearchTerm(''); }} className={`btn btn-sm fw-bold px-3 rounded-2 transition-all ${activeSede === sede ? 'bg-white shadow-sm text-primary' : 'text-muted hover-text-dark'}`}>{sede}</button>))}</div></div><div className="row g-3"><div className="col-12"><input type="text" className="form-control form-control-lg bg-light border-0" placeholder="🔍 Buscar producto..." value={buySearchTerm} onChange={(e) => setBuySearchTerm(e.target.value)} /></div><div className="col-md-3"><MultiSelect label="Categoría" options={buyFilterOptions.catN2} selected={buyFilters.catN2} onChange={v=>setBuyFilters({...buyFilters,catN2:v})} /></div><div className="col-md-3"><MultiSelect label="Condición" options={buyFilterOptions.condicion} selected={buyFilters.condicion} onChange={v=>setBuyFilters({...buyFilters,condicion:v})} /></div><div className="col-md-3"><MultiSelect label="Vendedor" options={buyFilterOptions.vendedor} selected={buyFilters.vendedor} onChange={v=>setBuyFilters({...buyFilters,vendedor:v})} /></div><div className="col-md-3 d-flex align-items-end"><button onClick={()=> { setBuyFilters({condicion:[],vendedor:[], catN2: []}); setBuySearchTerm(''); }} className="btn btn-outline-danger w-100 fw-bold border-2" style={{height:'42px'}}>LIMPIAR</button></div></div></div><div className="row">{['LIMA', 'TRUJILLO', 'AREQUIPA'].map(sede => { const productsInSede = purchasesBySede.filter(p => p.sede === sede); if (productsInSede.length === 0) return null; return (<div key={sede} className="col-12 mb-4"><div className="card border-0 shadow-lg rounded-4 overflow-hidden"><div className="px-4 py-3 d-flex align-items-center justify-content-between" style={{background: 'linear-gradient(90deg, #f8fafc 0%, #ffffff 100%)', borderBottom: '1px solid #e2e8f0'}}><div className="d-flex align-items-center"><div className="p-2 rounded-circle bg-white shadow-sm border me-3"><MapPin size={18} className="text-dark"/></div><h5 className="fw-bold m-0 text-dark">{sede}</h5></div><span className="badge bg-dark text-white rounded-pill px-3 py-2">{productsInSede.length} Productos</span></div><div className="table-responsive" style={{maxHeight: '600px'}}><table className="table table-hover align-middle mb-0 w-100"><thead className="bg-light text-secondary text-uppercase small" style={{letterSpacing:'0.5px'}}><tr><th className="ps-4 py-3" style={{width:'50px'}}></th><th>Producto</th><th className="text-center">Estado</th><th>Vendedores Top</th><th className="text-end">Promedio Mes</th><th className="text-center">Vend. Únicos</th></tr></thead><tbody>{productsInSede.map(row => (<React.Fragment key={row.id}><tr onClick={() => togglePurchaseRow(row.id)} className="group" style={styles.rowClickable}><td className="ps-4 text-muted">{expandedPurchaseRow === row.id ? <ChevronDown size={16} className="text-primary"/> : <ChevronRight size={16}/>}</td><td className="fw-bold text-dark text-truncate" style={{maxWidth:'350px'}} title={row.producto}>{row.producto}</td><td className="text-center"><span className={`badge rounded-pill border ${row.condicion === 'DE LÍNEA' ? 'bg-success bg-opacity-10 text-success border-success' : 'bg-secondary bg-opacity-10 text-secondary border-secondary'}`}>{row.condicion}</span></td><td className="text-muted small text-truncate" style={{maxWidth:'200px'}}>{row.vendorString}</td><td className="text-end font-monospace text-primary fw-bold fs-6">{formatNumber(row.promedio)}</td><td className="text-center font-monospace text-muted fw-bold">{row.uniqueVendorsCount}</td></tr>{expandedPurchaseRow === row.id && <tr className="bg-light shadow-inner"><td colSpan={6} className="p-4"><div className="bg-white border rounded-3 p-4 shadow-sm" style={{maxWidth:'600px'}}><h6 className="small fw-bold text-uppercase text-muted mb-3 pb-2 border-bottom">Desglose de Venta por Vendedor</h6><table className="table table-sm mb-0"><thead className="text-muted small"><tr><th>Nombre</th><th className="text-end">Unidades Totales</th><th className="text-end">% Part.</th></tr></thead><tbody>{row.vendorDetails.map((v, i) => (<tr key={i}><td className="fw-semibold text-dark">{v.name}</td><td className="text-end fw-bold font-monospace">{formatNumber(v.qty)}</td><td className="text-end text-muted small">{((v.qty/row.totalQty)*100).toFixed(0)}%</td></tr>))}</tbody></table></div></td></tr>}</React.Fragment>))}</tbody></table></div></div></div>); })}</div></div></div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;