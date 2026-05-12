'use client';
import { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TIP_INFO } from '@/lib/typology-mapping';

const GOLD = '#F59E0B';
const GREEN = '#10B981';
const RED = '#EF4444';

const ALL_TIPS = Object.keys(TIP_INFO);
const fmtF = n => n != null ? `$${Math.round(n).toLocaleString()}` : '—';

export default function HistoricoDataTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTip, setSelectedTip] = useState('atk-os');

  const loadData = async (refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/historico${refresh ? '?refresh=1' : ''}`);
      const d = await resp.json();
      if (d.error) throw new Error(d.message);
      setData(d.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const selected = useMemo(() => {
    if (!data) return null;
    return data.find(b => b.tipologia_sim === selectedTip) || null;
  }, [data, selectedTip]);

  const chartData = useMemo(() => {
    if (!selected) return [];
    return selected.meses.map((mes, i) => ({
      name: mes,
      capi: selected.capi[i]?.precio,
      publicado: selected.publicado[i]?.precio,
    }));
  }, [selected]);

  const lastGap = useMemo(() => {
    if (!selected) return null;
    const gaps = selected.gaps.filter(g => g.gap_pct != null);
    return gaps.length > 0 ? gaps[gaps.length - 1] : null;
  }, [selected]);

  const tipInfo = TIP_INFO[selectedTip] || {};

  if (loading) {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto', textAlign: 'center', padding: 60 }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', border: `3px solid ${GOLD}`, borderTopColor: 'transparent', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#94A3B8', fontSize: 12 }}>Cargando historico...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ background: '#1E293B', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>⚠️</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: RED, marginBottom: 8 }}>Error al cargar historico</div>
          <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 16 }}>{error}</div>
          <button onClick={() => loadData(true)} style={{
            padding: '8px 16px', border: 'none', borderRadius: 8, cursor: 'pointer',
            background: GOLD, color: '#0F172A', fontSize: 12, fontWeight: 700,
          }}>Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', gap: 12 }}>
      {/* Sidebar */}
      <div style={{ width: 200, flexShrink: 0 }}>
        <div style={{ background: '#1E293B', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #334155' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: GOLD }}>TIPOLOGIAS</div>
          </div>
          {ALL_TIPS.map(id => {
            const info = TIP_INFO[id];
            const isActive = selectedTip === id;
            return (
              <button key={id} onClick={() => setSelectedTip(id)} style={{
                display: 'block', width: '100%', padding: '8px 14px', border: 'none', cursor: 'pointer',
                background: isActive ? `${info.color}22` : 'transparent',
                borderLeft: isActive ? `3px solid ${info.color}` : '3px solid transparent',
                textAlign: 'left',
              }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: isActive ? info.color : '#94A3B8' }}>{info.short}</div>
                <div style={{ fontSize: 8, color: '#64748B' }}>{info.label}</div>
              </button>
            );
          })}
        </div>
        <button onClick={() => loadData(true)} style={{
          marginTop: 8, width: '100%', padding: '8px 14px', border: '1px solid #334155',
          borderRadius: 8, cursor: 'pointer', background: '#1E293B', color: '#94A3B8',
          fontSize: 10, fontWeight: 600,
        }}>Refrescar historico</button>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {!selected ? (
          <div style={{ background: '#1E293B', borderRadius: 12, padding: 40, textAlign: 'center' }}>
            <div style={{ fontSize: 14, color: '#94A3B8' }}>Selecciona una tipologia para ver datos</div>
          </div>
        ) : (
          <>
            {/* GAP Banner */}
            {lastGap && (
              <div style={{
                background: '#1E293B', borderRadius: 12, padding: '12px 16px', marginBottom: 12,
                borderLeft: `4px solid ${lastGap.gap_pct > 0 ? RED : GREEN}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontSize: 10, color: '#64748B', fontWeight: 600 }}>GAP ACTUAL (Pub vs CAPI) — {lastGap.mes}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: lastGap.gap_pct > 0 ? RED : GREEN }}>
                    {lastGap.gap_pct > 0 ? '+' : ''}{lastGap.gap_pct?.toFixed(1)}%
                  </div>
                </div>
                {selected.delta_pct != null && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 9, color: '#64748B' }}>Variacion total</div>
                    <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: selected.delta_pct > 0 ? GREEN : RED }}>
                      {selected.delta_pct > 0 ? '+' : ''}{selected.delta_pct?.toFixed(1)}%
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mini chart */}
            <div style={{ background: '#1E293B', borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: tipInfo.color, marginBottom: 8 }}>
                {tipInfo.short} — CAPI vs Publicado
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 9 }} stroke="#475569" />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 9 }} stroke="#475569" tickFormatter={v => `$${(v / 1e6).toFixed(1)}M`} />
                  <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }} />
                  <Line type="monotone" dataKey="capi" stroke={tipInfo.color} strokeWidth={2} name="CAPI" dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="publicado" stroke={GOLD} strokeWidth={2} strokeDasharray="5 5" name="Publicado" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Data table */}
            <div style={{ background: '#1E293B', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '10px 16px', borderBottom: '1px solid #334155' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#CBD5E1' }}>
                  {selected.proyecto} — {selected.tipologia} ({selected.m2}m2) · Ref: {selected.ref}
                </div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 9, minWidth: 900 }}>
                  <thead>
                    <tr style={{ background: '#0F172A' }}>
                      <th style={{ padding: '6px 8px', color: '#64748B', fontWeight: 600, textAlign: 'left', minWidth: 140 }}>Metrica</th>
                      {selected.meses.map((m, i) => (
                        <th key={i} style={{ padding: '4px 6px', color: '#64748B', fontWeight: 600, textAlign: 'center', minWidth: 70 }}>{m}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* CAPI rows */}
                    <tr style={{ background: `${tipInfo.color}08` }}>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: tipInfo.color, fontSize: 10 }}>Precio Desde CAPI</td>
                      {selected.capi.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: d.precio ? tipInfo.color : '#475569', fontWeight: 700 }}>
                          {fmtF(d.precio)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ padding: '5px 8px', color: '#94A3B8' }}>MSI Hasta</td>
                      {selected.capi.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: d.msi ? '#A78BFA' : '#475569' }}>
                          {d.msi ?? '—'}
                        </td>
                      ))}
                    </tr>
                    <tr style={{ background: '#0F172A44' }}>
                      <td style={{ padding: '5px 8px', color: '#64748B' }}>Mensualidad CAPI</td>
                      {selected.capi.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8' }}>
                          {fmtF(d.mensualidad)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ padding: '5px 8px', color: '#64748B' }}>Pago Inicial CAPI</td>
                      {selected.capi.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8' }}>
                          {fmtF(d.pago_inicial)}
                        </td>
                      ))}
                    </tr>
                    {/* Separator */}
                    <tr><td colSpan={selected.meses.length + 1} style={{ height: 4, background: '#334155' }} /></tr>
                    {/* Publicado rows */}
                    <tr style={{ background: `${GOLD}08` }}>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: GOLD, fontSize: 10 }}>Precio Desde Pub</td>
                      {selected.publicado.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: d.precio ? GOLD : '#475569', fontWeight: 700 }}>
                          {fmtF(d.precio)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ padding: '5px 8px', color: '#64748B' }}>Mensualidad Pub</td>
                      {selected.publicado.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8' }}>
                          {fmtF(d.mensualidad)}
                        </td>
                      ))}
                    </tr>
                    <tr style={{ background: '#0F172A44' }}>
                      <td style={{ padding: '5px 8px', color: '#64748B' }}>Pago Inicial Pub</td>
                      {selected.publicado.map((d, i) => (
                        <td key={i} style={{ padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8' }}>
                          {fmtF(d.pago_inicial)}
                        </td>
                      ))}
                    </tr>
                    {/* GAP row */}
                    <tr style={{ background: '#0F172A' }}>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#CBD5E1', fontSize: 10 }}>GAP (Pub vs CAPI)</td>
                      {selected.gaps.map((d, i) => (
                        <td key={i} style={{
                          padding: '4px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace",
                          fontWeight: 700, color: d.gap_pct == null ? '#475569' : d.gap_pct > 0 ? RED : GREEN,
                        }}>
                          {d.gap_pct != null ? `${d.gap_pct > 0 ? '+' : ''}${d.gap_pct.toFixed(1)}%` : '—'}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
