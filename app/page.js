'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import LoginScreen from './components/LoginScreen';
import Simulator from './components/Simulator';
import NarrativaControl from './components/NarrativaControl';
import HistorialTab from './components/HistorialTab';
import EvolucionTab from './components/EvolucionTab';
import ResumenTab from './components/ResumenTab';
import HistoricoDataTab from './components/HistoricoDataTab';
import { buildAllTyps, buildUnits, buildNarrativaData } from '@/lib/transform';

const GOLD = '#F59E0B';
const ATK = '#DC2626';
const PTK = '#7C3AED';
const GREEN = '#10B981';

const TABS = [
  { id: 'resumen', label: 'Resumen', color: GOLD, dk: true },
  { id: 'jalon', label: 'Jalon + Gantt', color: GOLD, dk: true },
  { id: 'capi', label: 'CAPI Modelo', color: ATK },
  { id: 'pnl', label: 'P&L + Cobranza', color: GREEN },
  { id: 'mercado', label: 'Inputs Mercado', color: '#3B82F6' },
  { id: 'evolucion', label: 'Evolucion Precios', color: '#06B6D4' },
  { id: 'historico', label: 'Historico CAPI', color: '#64748B' },
  { id: 'narrativa', label: 'Narrativa Control', color: '#F97316' },
  { id: 'historial', label: 'Historial', color: '#A78BFA' },
];

const SIM_TABS = ['jalon', 'capi', 'pnl', 'mercado'];

export default function Home() {
  const [role, setRole] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState('resumen');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState(null);

  // CAPI data
  const [allTyps, setAllTyps] = useState(null);
  const [atkUnits, setAtkUnits] = useState(null);
  const [ptkUnits, setPtkUnits] = useState(null);
  const [narrData, setNarrData] = useState(null);

  // EDM toggle
  const [edmOn, setEdmOn] = useState(true);

  // EDM metadata
  const [edmMeta, setEdmMeta] = useState(null);

  // Saves
  const [saves, setSaves] = useState([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveAuthor, setSaveAuthor] = useState('');
  const [saveDesc, setSaveDesc] = useState('');
  const [saving, setSaving] = useState(false);

  // Consolidar acuerdo
  const [showConsolidar, setShowConsolidar] = useState(false);
  const [consolAuthor, setConsolAuthor] = useState('');
  const [consolDesc, setConsolDesc] = useState('');
  const [consolidando, setConsolidando] = useState(false);

  // State for restore
  const [simKey, setSimKey] = useState(0);
  const [initialState, setInitialState] = useState(null);

  // Refs
  const simRef = useRef(null);
  const narrRef = useRef(null);

  // Check auth on mount
  useEffect(() => {
    fetch('/api/auth')
      .then(r => r.json())
      .then(d => { setRole(d.role); setAuthChecked(true); })
      .catch(() => setAuthChecked(true));
  }, []);

  // Load CAPI data
  const loadData = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/inventario${refresh ? '?refresh=1' : ''}`);
      const data = await resp.json();
      if (data.error) throw new Error(data.message);
      const inv = data.data;
      setAllTyps(buildAllTyps(inv));
      setAtkUnits(buildUnits(inv, 'ATK'));
      setPtkUnits(buildUnits(inv, 'PTK'));
      setNarrData(buildNarrativaData(inv));
      setMeta(data._meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSaves = useCallback(async () => {
    try {
      const resp = await fetch('/api/saves');
      const data = await resp.json();
      if (data.success) setSaves(data.saves);
    } catch { /* ignore */ }
  }, []);

  const loadEdmMeta = useCallback(async () => {
    try {
      const resp = await fetch('/api/edm-metadata');
      const data = await resp.json();
      setEdmMeta(data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (role) { loadData(); loadSaves(); loadEdmMeta(); }
  }, [role, loadData, loadSaves, loadEdmMeta]);

  const handleLogin = (r) => setRole(r);

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setRole(null);
  };

  const collectSnapshot = () => {
    const simState = simRef.current?.getState() || {};
    const narrState = narrRef.current?.getState() || {};
    return { ...simState, ...narrState, edmOn };
  };

  const handleSave = async () => {
    if (!saveAuthor || !saveDesc) return;
    setSaving(true);
    try {
      const snapshot = collectSnapshot();
      const resp = await fetch('/api/saves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: saveAuthor, description: saveDesc, snapshot }),
      });
      const data = await resp.json();
      if (data.success) {
        setSaves(prev => [...prev, data.save]);
        setShowSaveModal(false);
        setSaveAuthor('');
        setSaveDesc('');
        loadEdmMeta();
      }
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const handleConsolidar = async () => {
    if (!consolAuthor || !consolDesc) return;
    setConsolidando(true);
    try {
      const snapshot = collectSnapshot();
      const resp = await fetch('/api/saves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: consolAuthor,
          description: `[ACUERDO] ${consolDesc}`,
          snapshot,
          type: 'acuerdo_consolidado',
        }),
      });
      const data = await resp.json();
      if (data.success) {
        setSaves(prev => [...prev, data.save]);
        setShowConsolidar(false);
        setConsolAuthor('');
        setConsolDesc('');
        // Reset jalones to 0
        if (simRef.current?.resetJalones) {
          simRef.current.resetJalones();
        }
        loadEdmMeta();
      }
    } catch { /* ignore */ }
    finally { setConsolidando(false); }
  };

  const handleRevert = (save) => {
    if (!confirm(`Revertir a la version de ${save.author} del ${new Date(save.timestamp).toLocaleString()}?`)) return;
    const s = save.snapshot;
    setInitialState(s);
    if (s.edmOn !== undefined) setEdmOn(s.edmOn);
    setSimKey(k => k + 1);
  };

  if (!authChecked) {
    return (
      <div style={{ minHeight: '100vh', background: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', border: `4px solid ${GOLD}`, borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!role) return <LoginScreen onLogin={handleLogin} />;

  const isSimTab = SIM_TABS.includes(activeTab);

  return (
    <main style={{ minHeight: '100vh', background: '#0F172A', color: '#E2E8F0', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      {/* Header */}
      <header style={{ borderBottom: '1px solid #334155', padding: '10px 24px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>
              <span style={{ color: GOLD }}>POP</span> Tracker
            </h1>
            <p style={{ fontSize: 10, color: '#94A3B8', margin: '2px 0 0' }}>
              CAPI en vivo
              {meta && <span style={{ marginLeft: 6 }}>{meta.fromCache ? `(cache ${meta.cacheAge}s)` : '(live)'}</span>}
              {' '}<span style={{ color: role === 'admin' ? GREEN : '#64748B', fontWeight: 700 }}>{role === 'admin' ? 'ADMIN' : 'VIEWER'}</span>
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* EDM Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#1E293B', borderRadius: 8, padding: '5px 12px' }}>
              <span style={{ fontSize: 10, color: '#94A3B8' }}>EDM Mercado:</span>
              <button onClick={() => setEdmOn(!edmOn)} style={{
                padding: '3px 10px', border: 'none', borderRadius: 5, cursor: 'pointer',
                fontSize: 11, fontWeight: 700,
                background: edmOn ? GREEN : '#475569', color: edmOn ? '#fff' : '#94A3B8',
              }}>
                {edmOn ? 'ON' : 'OFF'}
              </button>
            </div>

            {role === 'admin' && (
              <>
                <button onClick={() => setShowConsolidar(true)} style={{
                  padding: '6px 14px', border: `2px solid ${GREEN}`, borderRadius: 8, cursor: 'pointer',
                  background: 'transparent', color: GREEN, fontSize: 11, fontWeight: 700,
                }}>
                  Consolidar acuerdo
                </button>
                <button onClick={() => setShowSaveModal(true)} style={{
                  padding: '6px 14px', border: 'none', borderRadius: 8, cursor: 'pointer',
                  background: GOLD, color: '#0F172A', fontSize: 12, fontWeight: 700,
                }}>
                  Guardar version
                </button>
              </>
            )}

            <button onClick={() => loadData(true)} disabled={loading} style={{
              padding: '6px 12px', border: 'none', borderRadius: 8, cursor: 'pointer',
              background: '#334155', color: '#E2E8F0', fontSize: 11, fontWeight: 600,
              opacity: loading ? 0.5 : 1,
            }}>
              {loading ? 'Cargando...' : 'Refrescar CAPI'}
            </button>

            <button onClick={handleLogout} style={{
              padding: '6px 12px', border: '1px solid #475569', borderRadius: 8,
              cursor: 'pointer', background: 'transparent', color: '#94A3B8',
              fontSize: 11, fontWeight: 600,
            }}>
              Cerrar sesion
            </button>
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <div style={{ maxWidth: 1400, margin: '12px auto 0', padding: '0 16px' }}>
        <div style={{ display: 'flex', gap: 2, background: '#1E293B', borderRadius: 8, padding: 3, flexWrap: 'wrap' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
              flex: 1, padding: '8px 10px', border: 'none', borderRadius: 6, cursor: 'pointer',
              fontSize: 11, fontWeight: 700, minWidth: 80,
              background: activeTab === t.id ? (t.color || GOLD) : 'transparent',
              color: activeTab === t.id ? (t.dk ? '#0F172A' : '#fff') : '#94A3B8',
            }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '16px' }}>
        {error && (
          <div style={{ maxWidth: 1400, margin: '0 auto 16px', background: 'rgba(127,29,29,0.3)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: 8, padding: 12 }}>
            <p style={{ fontSize: 13, color: '#F87171', margin: 0 }}>Error: {error}</p>
          </div>
        )}

        {loading && !allTyps ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 80 }}>
            <div style={{ textAlign: 'center' }}>
              <div className="animate-spin" style={{ width: 48, height: 48, borderRadius: '50%', border: `4px solid ${GOLD}`, borderTopColor: 'transparent', margin: '0 auto 16px' }} />
              <p style={{ color: '#94A3B8' }}>Conectando a CAPI...</p>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'resumen' && allTyps && (
              <ResumenTab allTyps={allTyps} meta={meta} edmMeta={edmMeta} />
            )}
            {isSimTab && allTyps && atkUnits && ptkUnits && (
              <Simulator key={simKey} ref={simRef} allTyps={allTyps} atkUnits={atkUnits} ptkUnits={ptkUnits}
                forcedTab={activeTab} edmOn={edmOn} readOnly={role === 'viewer'} initialState={initialState} edmMeta={edmMeta} />
            )}
            {activeTab === 'evolucion' && (
              <EvolucionTab />
            )}
            {activeTab === 'historico' && (
              <HistoricoDataTab />
            )}
            {activeTab === 'narrativa' && narrData && (
              <NarrativaControl key={`narr-${simKey}`} ref={narrRef} data={narrData} edmOn={edmOn} initialState={initialState} />
            )}
            {activeTab === 'historial' && (
              <HistorialTab saves={saves} role={role} onRevert={handleRevert} />
            )}
          </>
        )}
      </div>

      {/* Save Modal */}
      {showSaveModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setShowSaveModal(false)}>
          <div style={{ background: '#1E293B', borderRadius: 16, padding: 32, width: 420, maxWidth: '90vw', border: '1px solid #334155' }}
            onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: GOLD, margin: '0 0 20px' }}>Guardar version</h2>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginBottom: 6, fontWeight: 600 }}>Quien eres?</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['Enrique', 'Jorge'].map(name => (
                  <button key={name} onClick={() => setSaveAuthor(name)} style={{
                    flex: 1, padding: 10, border: `2px solid ${saveAuthor === name ? GOLD : '#475569'}`,
                    borderRadius: 8, cursor: 'pointer',
                    background: saveAuthor === name ? `${GOLD}22` : '#0F172A',
                    color: saveAuthor === name ? GOLD : '#94A3B8', fontSize: 14, fontWeight: 700,
                  }}>
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginBottom: 6, fontWeight: 600 }}>Descripcion del cambio</label>
              <textarea value={saveDesc} onChange={e => setSaveDesc(e.target.value)}
                placeholder="Ej: Subi jalon ATK 2R a 16%"
                rows={3} style={{
                  width: '100%', boxSizing: 'border-box', padding: '10px 12px',
                  background: '#0F172A', border: '1px solid #475569', borderRadius: 8,
                  color: '#E2E8F0', fontSize: 13, fontFamily: "'DM Sans', sans-serif",
                  resize: 'vertical', outline: 'none',
                }} />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowSaveModal(false)} style={{
                flex: 1, padding: 10, border: '1px solid #475569', borderRadius: 8,
                cursor: 'pointer', background: 'transparent', color: '#94A3B8', fontSize: 13, fontWeight: 600,
              }}>
                Cancelar
              </button>
              <button onClick={handleSave} disabled={saving || !saveAuthor || !saveDesc} style={{
                flex: 1, padding: 10, border: 'none', borderRadius: 8,
                cursor: saving ? 'wait' : 'pointer', background: GOLD, color: '#0F172A',
                fontSize: 13, fontWeight: 700, opacity: saving || !saveAuthor || !saveDesc ? 0.5 : 1,
              }}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Consolidar Acuerdo Modal */}
      {showConsolidar && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setShowConsolidar(false)}>
          <div style={{ background: '#1E293B', borderRadius: 16, padding: 32, width: 440, maxWidth: '90vw', border: `2px solid ${GREEN}` }}
            onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: GREEN, margin: '0 0 8px' }}>Consolidar Acuerdo</h2>
            <p style={{ fontSize: 11, color: '#94A3B8', margin: '0 0 20px', lineHeight: 1.5 }}>
              Esto guarda el estado actual como acuerdo oficial y resetea todos los jalones a 0%.
              Los precios post-jalon se convierten en la nueva base.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginBottom: 6, fontWeight: 600 }}>Quien consolida?</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['Enrique', 'Jorge'].map(name => (
                  <button key={name} onClick={() => setConsolAuthor(name)} style={{
                    flex: 1, padding: 10, border: `2px solid ${consolAuthor === name ? GREEN : '#475569'}`,
                    borderRadius: 8, cursor: 'pointer',
                    background: consolAuthor === name ? `${GREEN}22` : '#0F172A',
                    color: consolAuthor === name ? GREEN : '#94A3B8', fontSize: 14, fontWeight: 700,
                  }}>
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginBottom: 6, fontWeight: 600 }}>Descripcion del acuerdo</label>
              <textarea value={consolDesc} onChange={e => setConsolDesc(e.target.value)}
                placeholder="Ej: Acuerdo Q2 2026 — jalones aprobados"
                rows={3} style={{
                  width: '100%', boxSizing: 'border-box', padding: '10px 12px',
                  background: '#0F172A', border: `1px solid ${GREEN}55`, borderRadius: 8,
                  color: '#E2E8F0', fontSize: 13, fontFamily: "'DM Sans', sans-serif",
                  resize: 'vertical', outline: 'none',
                }} />
            </div>

            <div style={{ background: '#7F1D1D44', border: '1px solid #EF444466', borderRadius: 8, padding: '10px 14px', marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#F87171', marginBottom: 4 }}>Confirma que entiendes:</div>
              <div style={{ fontSize: 10, color: '#FDA4AF', lineHeight: 1.6 }}>
                1. Se guardara un snapshot tipo "acuerdo_consolidado"<br />
                2. Todos los jalones se resetean a 0%<br />
                3. Esta accion NO se puede deshacer facilmente
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowConsolidar(false)} style={{
                flex: 1, padding: 10, border: '1px solid #475569', borderRadius: 8,
                cursor: 'pointer', background: 'transparent', color: '#94A3B8', fontSize: 13, fontWeight: 600,
              }}>
                Cancelar
              </button>
              <button onClick={handleConsolidar} disabled={consolidando || !consolAuthor || !consolDesc} style={{
                flex: 1, padding: 10, border: 'none', borderRadius: 8,
                cursor: consolidando ? 'wait' : 'pointer', background: GREEN, color: '#fff',
                fontSize: 13, fontWeight: 700, opacity: consolidando || !consolAuthor || !consolDesc ? 0.5 : 1,
              }}>
                {consolidando ? 'Consolidando...' : 'Consolidar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
