'use client';
import { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TIP_INFO, DASH_PATTERNS } from '@/lib/typology-mapping';

const GOLD = '#F59E0B';
const GREEN = '#10B981';
const RED = '#EF4444';

const ALL_IDS = Object.keys(TIP_INFO);

function fmtPm2(n) { return n ? `$${Math.round(n).toLocaleString()}/m2` : '—'; }

function formatDate(ts) {
  const d = new Date(ts);
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear().toString().slice(2)}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, padding: '10px 14px', fontSize: 11 }}>
      <div style={{ fontWeight: 700, color: '#94A3B8', marginBottom: 6, fontSize: 10 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 2 }}>
          <span style={{ color: p.color, fontWeight: 600 }}>{TIP_INFO[p.dataKey]?.short || p.dataKey.toUpperCase()}</span>
          <span style={{ color: '#E2E8F0', fontFamily: "'JetBrains Mono', monospace" }}>{fmtPm2(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

function LegendLine({ color, dash, label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10 }}>
      <svg width={24} height={10}>
        <line x1={0} y1={5} x2={24} y2={5} stroke={color} strokeWidth={2}
          strokeDasharray={dash || undefined} />
      </svg>
      <span style={{ color: '#94A3B8', fontWeight: 600 }}>{label}</span>
    </div>
  );
}

export default function EvolucionTab() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [vista, setVista] = useState('granular');
  const [proyecto, setProyecto] = useState('ambos');
  const [periodo, setPeriodo] = useState('todo');

  useEffect(() => {
    fetch('/api/price-history')
      .then(r => r.json())
      .then(d => { if (d.success) setHistory(d.entries); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (periodo === 'todo') return history;
    const months = { '3m': 3, '6m': 6, '12m': 12 }[periodo];
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - months);
    return history.filter(e => new Date(e.timestamp) >= cutoff);
  }, [history, periodo]);

  const visibleIds = useMemo(() => {
    if (vista === 'consolidado') return [];
    return ALL_IDS.filter(id => {
      if (proyecto === 'ambos') return true;
      return TIP_INFO[id].proyecto === proyecto.toUpperCase();
    });
  }, [vista, proyecto]);

  const chartData = useMemo(() => {
    return filtered.map(entry => {
      const row = { name: formatDate(entry.timestamp) };
      if (vista === 'granular') {
        visibleIds.forEach(id => { row[id] = entry.prices[id]; });
      } else {
        const atkVals = [], ptkVals = [];
        ALL_IDS.forEach(id => {
          if (entry.prices[id]) {
            if (id.startsWith('atk')) atkVals.push(entry.prices[id]);
            else ptkVals.push(entry.prices[id]);
          }
        });
        if (proyecto !== 'ptk' && atkVals.length)
          row.atk = Math.round(atkVals.reduce((a, b) => a + b, 0) / atkVals.length);
        if (proyecto !== 'atk' && ptkVals.length)
          row.ptk = Math.round(ptkVals.reduce((a, b) => a + b, 0) / ptkVals.length);
      }
      return row;
    });
  }, [filtered, vista, visibleIds, proyecto]);

  const trends = useMemo(() => {
    if (history.length < 2) return {};
    const curr = history[history.length - 1].prices;
    const prev = history[history.length - 2].prices;
    const t = {};
    ALL_IDS.forEach(id => {
      if (curr[id] && prev[id]) {
        const change = curr[id] - prev[id];
        const pct = ((change / prev[id]) * 100).toFixed(1);
        t[id] = { change, pct, up: change > 0 };
      }
    });
    return t;
  }, [history]);

  const lastChanges = useMemo(() => {
    const last5 = history.slice(-5).reverse();
    return last5.map(entry => {
      const idx = history.indexOf(entry);
      const prevEntry = idx > 0 ? history[idx - 1] : null;
      const diffs = [];
      if (prevEntry) {
        ALL_IDS.forEach(id => {
          if (entry.prices[id] && prevEntry.prices[id] && entry.prices[id] !== prevEntry.prices[id]) {
            diffs.push({ id, from: prevEntry.prices[id], to: entry.prices[id], change: entry.prices[id] - prevEntry.prices[id] });
          }
        });
      }
      return { ...entry, diffs };
    });
  }, [history]);

  const btnStyle = (active) => ({
    padding: '5px 12px', border: 'none', borderRadius: 6, cursor: 'pointer',
    fontSize: 10, fontWeight: 700,
    background: active ? GOLD : '#334155',
    color: active ? '#0F172A' : '#94A3B8',
  });

  if (loading) {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto', textAlign: 'center', padding: 60 }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', border: `3px solid ${GOLD}`, borderTopColor: 'transparent', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#94A3B8', fontSize: 12 }}>Cargando historial de precios...</p>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ background: '#1E293B', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📈</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#94A3B8' }}>Sin datos de precios</div>
          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>Guarda una version para comenzar a rastrear la evolucion.</div>
        </div>
      </div>
    );
  }

  const vals = chartData.flatMap(d => Object.entries(d).filter(([k]) => k !== 'name').map(([, v]) => v).filter(Boolean));
  const yMin = vals.length ? Math.min(...vals) - 2000 : 0;
  const yMax = vals.length ? Math.max(...vals) + 2000 : 150000;

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      {/* Header Controls */}
      <div style={{ background: '#1E293B', borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: GOLD }}>EVOLUCION DE PRECIOS</div>
            <div style={{ fontSize: 10, color: '#64748B' }}>{history.length} registros · $/m2 por tipologia</div>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600, marginRight: 2 }}>VISTA:</span>
              <button onClick={() => setVista('granular')} style={btnStyle(vista === 'granular')}>Granular</button>
              <button onClick={() => setVista('consolidado')} style={btnStyle(vista === 'consolidado')}>Consolidado</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600, marginRight: 2 }}>PROYECTO:</span>
              {['ambos', 'atk', 'ptk'].map(p => (
                <button key={p} onClick={() => setProyecto(p)} style={btnStyle(proyecto === p)}>
                  {p === 'ambos' ? 'Ambos' : p.toUpperCase()}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600, marginRight: 2 }}>PERIODO:</span>
              {['3m', '6m', '12m', 'todo'].map(p => (
                <button key={p} onClick={() => setPeriodo(p)} style={btnStyle(periodo === p)}>
                  {p === 'todo' ? 'Todo' : p.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div style={{ background: '#1E293B', borderRadius: 12, padding: '16px 16px 8px', marginBottom: 12 }}>
        <ResponsiveContainer width="100%" height={380}>
          <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} stroke="#475569" />
            <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} stroke="#475569" domain={[yMin, yMax]}
              tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
            <Tooltip content={<CustomTooltip />} />
            {vista === 'granular' ? (
              visibleIds.map(id => {
                const info = TIP_INFO[id];
                const dash = DASH_PATTERNS[info.dashType];
                return (
                  <Line key={id} type="monotone" dataKey={id}
                    stroke={info.color} strokeWidth={2}
                    strokeDasharray={dash || undefined}
                    dot={{ r: 3, fill: info.color }} activeDot={{ r: 5 }} />
                );
              })
            ) : (
              <>
                {proyecto !== 'ptk' && <Line type="monotone" dataKey="atk" stroke="#DC2626" strokeWidth={3} dot={{ r: 5, fill: '#DC2626' }} activeDot={{ r: 7 }} />}
                {proyecto !== 'atk' && <Line type="monotone" dataKey="ptk" stroke="#7C3AED" strokeWidth={3} dot={{ r: 5, fill: '#7C3AED' }} activeDot={{ r: 7 }} />}
              </>
            )}
          </LineChart>
        </ResponsiveContainer>

        {/* Legend with mini-lines */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', padding: '8px 0 4px', borderTop: '1px solid #334155' }}>
          {vista === 'granular' ? (
            visibleIds.map(id => {
              const info = TIP_INFO[id];
              return <LegendLine key={id} color={info.color} dash={DASH_PATTERNS[info.dashType]} label={info.short} />;
            })
          ) : (
            <>
              {proyecto !== 'ptk' && <LegendLine color="#DC2626" dash="" label="ATIKO (promedio)" />}
              {proyecto !== 'atk' && <LegendLine color="#7C3AED" dash="" label="PORTIKO (promedio)" />}
            </>
          )}
        </div>
      </div>

      {/* Trend indicators */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8, marginBottom: 12 }}>
        {ALL_IDS.filter(id => proyecto === 'ambos' || TIP_INFO[id].proyecto === proyecto.toUpperCase()).map(id => {
          const info = TIP_INFO[id];
          const latest = history.length > 0 ? history[history.length - 1].prices[id] : null;
          const trend = trends[id];
          return (
            <div key={id} style={{ background: '#1E293B', borderRadius: 8, padding: '10px 12px', borderLeft: `3px solid ${info.color}` }}>
              <div style={{ fontSize: 9, color: '#64748B', fontWeight: 600, marginBottom: 2 }}>{info.short}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#E2E8F0', fontFamily: "'JetBrains Mono', monospace" }}>
                  {fmtPm2(latest)}
                </span>
                {trend && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: trend.up ? GREEN : RED }}>
                    {trend.up ? '▲' : '▼'} {trend.pct}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Last changes table */}
      <div style={{ background: '#1E293B', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #334155' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: GOLD }}>ULTIMOS CAMBIOS</div>
          <div style={{ fontSize: 9, color: '#64748B' }}>Historial de ajustes de precio/m2</div>
        </div>
        {lastChanges.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', fontSize: 11, color: '#64748B' }}>Sin cambios registrados</div>
        ) : (
          lastChanges.map((entry, i) => (
            <div key={i} style={{ padding: '10px 16px', borderBottom: '1px solid #1A2332', background: i % 2 === 0 ? '#1A2332' : '#1E293B' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: entry.diffs.length > 0 ? 6 : 0 }}>
                <div>
                  <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8' }}>
                    {formatDate(entry.timestamp)}
                  </span>
                  <span style={{ fontSize: 9, color: '#64748B', marginLeft: 8 }}>{entry.source}</span>
                </div>
                <span style={{ fontSize: 9, color: entry.diffs.length > 0 ? GOLD : '#475569', fontWeight: 600 }}>
                  {entry.diffs.length > 0 ? `${entry.diffs.length} cambios` : 'baseline'}
                </span>
              </div>
              {entry.diffs.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {entry.diffs.map((d, di) => {
                    const info = TIP_INFO[d.id];
                    return (
                      <span key={di} style={{ fontSize: 9, background: '#0F172A', borderRadius: 4, padding: '2px 6px', fontFamily: "'JetBrains Mono', monospace" }}>
                        <span style={{ color: info?.color || '#94A3B8' }}>{info?.short || d.id}</span>
                        {' '}
                        <span style={{ color: RED }}>{fmtPm2(d.from)}</span>
                        <span style={{ color: '#475569' }}> → </span>
                        <span style={{ color: GREEN, fontWeight: 700 }}>{fmtPm2(d.to)}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
