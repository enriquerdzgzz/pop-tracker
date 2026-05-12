'use client';
import { useState, useMemo, useRef } from 'react';

// Project colors
const ATK = '#DC2626', PTK = '#7C3AED', GOLD = '#F59E0B', RED = '#EF4444';
// Status colors (CAPI standard)
const S_DISP = '#F8FAFC', S_BLOQ = '#3B82F6', S_SEP = '#F59E0B', S_VENTA = '#10B981', S_VE = '#DC2626';
const statusColor = s => s === 'D' ? S_DISP : s === 'B' ? S_BLOQ : s === 'S' ? S_SEP : '#64748B';
const statusLabel = s => s === 'D' ? 'DISP' : s === 'B' ? 'BLOQ' : s === 'S' ? 'SEP' : '—';
const statusFull = s => s === 'D' ? 'Disponible' : s === 'B' ? 'Bloqueado' : s === 'S' ? 'Separado' : '—';

const fmtM = n => n ? `$${(n / 1e6).toFixed(2)}M` : '—';
const fmtF = n => n ? `$${Math.round(n).toLocaleString('es-MX')}` : '—';
const fmtK = n => n ? `$${Math.round(n / 1000)}K` : '—';

const TIPO_LABEL = {
  ATK: { A: 'Open Space', D: 'Open Space', C: '1R+1B', B: '2R+2B' },
  PTK: { A: 'Open Space', B: '1R+1B', D: '2R+1B', C: '2R+2B' },
};
const EXCLUDED_DESDE = ['1611'];
function isSemilla(u) { return EXCLUDED_DESDE.includes(u.u) || u.inv === 'Capital Semilla'; }

function sectionStats(units) {
  const prices = units.map(u => u.l).filter(p => p > 0);
  const m2u = units.filter(u => u.m2 > 0 && u.l > 0);
  return {
    count: units.length, revenue: units.reduce((a, u) => a + u.l, 0),
    min: prices.length > 0 ? Math.min(...prices) : 0, max: prices.length > 0 ? Math.max(...prices) : 0,
    avg: prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0,
    pm2Avg: m2u.length > 0 ? m2u.reduce((a, u) => a + u.l / u.m2, 0) / m2u.length : 0,
  };
}

const COMP_GROUPS = [
  { tip: 'Open Space', color: '#06B6D4', label: 'Open Space' },
  { tip: '1R+1B', color: '#FB923C', label: '1R+1B' },
  { tip: '2R+2B', color: '#F472B6', label: '2R+2B' },
  { tip: '2R+1B', color: '#64748B', label: '2R+1B' },
];

const LABEL_W = 190;
const ROW_H = 48;
const SEG_H = 34;
const SEG_W = 30;

export default function TrackerFinal({ atkUnits, ptkUnits }) {
  const [filter, setFilter] = useState('ambos');
  const [expanded, setExpanded] = useState(null);
  const [hover, setHover] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [tableFilter, setTableFilter] = useState('todos');
  const [sortAsc, setSortAsc] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState(new Set());
  const scrollRef = useRef(null);

  const toggleGroup = (tip) => setCollapsedGroups(prev => {
    const next = new Set(prev);
    next.has(tip) ? next.delete(tip) : next.add(tip);
    return next;
  });

  const allUnits = useMemo(() => {
    const tag = (units, proy) => units.map(u => ({
      ...u, proy, color: proy === 'ATK' ? ATK : PTK,
      tipLabel: TIPO_LABEL[proy]?.[u.t] || u.t, semilla: isSemilla(u),
    }));
    return [...tag(atkUnits, 'ATK'), ...tag(ptkUnits, 'PTK')];
  }, [atkUnits, ptkUnits]);

  const rowMap = useMemo(() => {
    const map = {};
    for (const u of allUnits) {
      const key = `${u.proy}-${u.tipLabel}`;
      if (!map[key]) map[key] = { proy: u.proy, tipLabel: u.tipLabel, color: u.color, units: [] };
      map[key].units.push(u);
    }
    return map;
  }, [allUnits]);

  const computeRow = (r) => {
    const disp = r.units.filter(u => u.s === 'D');
    const bloq = r.units.filter(u => u.s === 'B');
    const sep = r.units.filter(u => u.s === 'S');
    let barUnits;
    if (filter === 'disp') barUnits = [...disp];
    else if (filter === 'bloq') barUnits = [...bloq];
    else barUnits = [...disp, ...bloq, ...sep];
    const semillas = barUnits.filter(u => u.semilla).sort((a, b) => a.l - b.l);
    const tradDisp = barUnits.filter(u => !u.semilla && u.s === 'D').sort((a, b) => a.l - b.l);
    const tradBloq = barUnits.filter(u => !u.semilla && u.s === 'B').sort((a, b) => a.l - b.l);
    const tradSep = barUnits.filter(u => !u.semilla && u.s === 'S').sort((a, b) => a.l - b.l);
    const segments = [...semillas, ...tradDisp, ...tradBloq, ...tradSep];
    const prices = segments.map(u => u.l).filter(p => p > 0);
    const tradDesdeU = disp.filter(u => !u.semilla && u.l > 0);
    const tradDesde = tradDesdeU.length > 0 ? tradDesdeU.reduce((m, u) => u.l < m.l ? u : m, tradDesdeU[0]) : null;
    return {
      ...r, segments, disp, bloq, sep,
      dCount: disp.length, bCount: bloq.length, sCount: sep.length,
      semillaCount: r.units.filter(u => u.semilla).length,
      barMin: prices.length > 0 ? Math.min(...prices) : 0,
      barMax: prices.length > 0 ? Math.max(...prices) : 0,
      tradDesde, revenue: segments.reduce((a, u) => a + u.l, 0),
    };
  };

  const groups = useMemo(() => {
    return COMP_GROUPS.map(g => {
      const atkRow = rowMap[`ATK-${g.tip}`] ? computeRow(rowMap[`ATK-${g.tip}`]) : null;
      const ptkRow = rowMap[`PTK-${g.tip}`] ? computeRow(rowMap[`PTK-${g.tip}`]) : null;
      if (!atkRow && !ptkRow) return null;
      const atkDesde = atkRow?.tradDesde?.l || null;
      const ptkDesde = ptkRow?.tradDesde?.l || null;
      let gap = null, gapLabel = '';
      if (atkDesde && ptkDesde) {
        gap = ptkDesde - atkDesde;
        gapLabel = gap > 0 ? `Gap: +${fmtK(gap)} PTK mas caro` : gap < 0 ? `Gap: -${fmtK(Math.abs(gap))} ATK mas caro` : 'Gap: $0';
      }
      const rows = [atkRow, ptkRow].filter(Boolean).filter(r => r.segments.length > 0);
      return { ...g, atkRow, ptkRow, rows, hasPair: atkRow && ptkRow, gap, gapLabel };
    }).filter(Boolean).filter(g => g.rows.length > 0);
  }, [rowMap, filter]);

  const allPrices = groups.flatMap(g => g.rows.flatMap(r => r.segments.map(u => u.l))).filter(p => p > 0);
  const gMin = allPrices.length > 0 ? Math.min(...allPrices) - 300000 : 0;
  const gMax = allPrices.length > 0 ? Math.max(...allPrices) + 300000 : 1;
  const sc = v => Math.max(0, Math.min(100, ((v - gMin) / (gMax - gMin)) * 100));
  const ticks = [];
  for (let t = Math.ceil(gMin / 500000) * 500000; t <= gMax; t += 500000) ticks.push(t);

  const atkRem = allUnits.filter(u => u.proy === 'ATK');
  const ptkRem = allUnits.filter(u => u.proy === 'PTK');
  const desdeATK = useMemo(() => { const e = atkRem.filter(u => u.s === 'D' && !u.semilla && u.l > 0); return e.length > 0 ? e.reduce((m, u) => u.l < m.l ? u : m, e[0]) : null; }, [atkRem]);
  const desdePTK = useMemo(() => { const e = ptkRem.filter(u => u.s === 'D' && !u.semilla && u.l > 0); return e.length > 0 ? e.reduce((m, u) => u.l < m.l ? u : m, e[0]) : null; }, [ptkRem]);

  const handleExpand = (key) => { setExpanded(expanded === key ? null : key); setTableFilter('todos'); setSortAsc(true); };

  // Flatten all gantt visual rows for the 2-column layout
  const ganttItems = [];
  groups.forEach(g => {
    const isCollapsed = collapsedGroups.has(g.tip);
    ganttItems.push({ type: 'groupHeader', g, isCollapsed });
    if (!isCollapsed) {
      g.rows.forEach((r, ri) => {
        if (ri > 0) ganttItems.push({ type: 'separator', g });
        ganttItems.push({ type: 'row', r, g });
        if (expanded === `${r.proy}-${r.tipLabel}`) ganttItems.push({ type: 'expanded', r, g });
      });
    }
    ganttItems.push({ type: 'groupEnd' });
  });

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex justify-between items-center mb-3">
        <div>
          <h1 className="text-lg font-bold" style={{ color: GOLD }}>TRACKER FINAL — Escalera de Inventario</h1>
          <p className="text-[11px] text-[#94A3B8] mt-0.5">ATK vs PTK agrupados por comparable · <span style={{ color: '#991B1B' }}>CS</span> = Capital Semilla</p>
        </div>
        <div className="flex gap-1.5 items-center">
          {[{ id: 'ambos', label: 'Ambos', c: '#94A3B8' }, { id: 'disp', label: 'Solo Disponible', c: S_DISP }, { id: 'bloq', label: 'Solo Bloqueado', c: S_BLOQ }].map(f => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className="px-3 py-1.5 border-none rounded-md cursor-pointer text-[10px] font-bold"
              style={{ background: filter === f.id ? f.c : '#1E293B', color: filter === f.id ? '#0F172A' : '#64748B' }}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[{ label: 'ATIKO', c: ATK, rem: atkRem, desde: desdeATK }, { label: 'PORTIKO', c: PTK, rem: ptkRem, desde: desdePTK }].map(proj => {
          const d = proj.rem.filter(u => u.s === 'D').length, b = proj.rem.filter(u => u.s === 'B').length;
          const s = proj.rem.filter(u => u.s === 'S').length, sem = proj.rem.filter(u => u.semilla).length;
          const rev = proj.rem.reduce((a, u) => a + u.l, 0);
          return (
            <div key={proj.label} className="bg-[#1E293B] rounded-xl p-3" style={{ borderTop: `3px solid ${proj.c}` }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold" style={{ color: proj.c }}>{proj.label}</span>
                <span className="text-[10px] text-[#64748B]">Revenue: <strong className="font-mono" style={{ color: GOLD }}>{fmtM(rev)}</strong></span>
              </div>
              <div className="grid grid-cols-5 gap-2 text-center">
                <div><div className="text-[20px] font-extrabold font-mono" style={{ color: S_DISP }}>{d}</div><div className="text-[8px] text-[#475569]">Disponibles</div></div>
                <div><div className="text-[20px] font-extrabold font-mono" style={{ color: S_BLOQ }}>{b}</div><div className="text-[8px] text-[#475569]">Bloqueadas</div></div>
                <div><div className="text-[20px] font-extrabold font-mono" style={{ color: S_SEP }}>{s}</div><div className="text-[8px] text-[#475569]">Separadas</div></div>
                <div><div className="text-[14px] font-extrabold font-mono" style={{ color: '#60A5FA' }}>{proj.desde ? fmtF(proj.desde.l) : '—'}</div><div className="text-[8px] text-[#475569]">Desde (trad)</div></div>
                {sem > 0 && <div><div className="text-[16px] font-extrabold font-mono" style={{ color: RED }}>{sem}</div><div className="text-[8px] text-[#475569]">Semilla</div></div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Zoom */}
      <div className="flex items-center gap-3 mb-2">
        <span className="text-[10px] text-[#64748B]">Zoom</span>
        <button onClick={() => setZoom(z => Math.max(1, z - 0.5))} className="w-6 h-6 bg-[#334155] border-none rounded text-[#CBD5E1] text-sm font-bold cursor-pointer">-</button>
        <input type="range" min="1" max="3" step="0.25" value={zoom} onChange={e => setZoom(parseFloat(e.target.value))} className="w-32" style={{ accentColor: GOLD }} />
        <button onClick={() => setZoom(z => Math.min(3, z + 0.5))} className="w-6 h-6 bg-[#334155] border-none rounded text-[#CBD5E1] text-sm font-bold cursor-pointer">+</button>
        <span className="text-[10px] text-[#475569] font-mono">{zoom.toFixed(1)}x</span>
      </div>

      {/* GANTT — 2-column: fixed labels + scrollable bars */}
      <div className="bg-[#1E293B] rounded-xl overflow-hidden mb-3.5">
        <div className="px-4 py-2.5 flex justify-between items-center" style={{ borderBottom: '1px solid #334155' }}>
          <div className="text-xs font-bold text-[#CBD5E1]">ESCALERA DE INVENTARIO REMANENTE</div>
          <div className="flex gap-4 text-[8px] text-[#94A3B8]">
            <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm" style={{ background: S_DISP }} /> Disponible</span>
            <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm" style={{ background: S_BLOQ }} /> Bloqueado</span>
            <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm" style={{ background: S_SEP }} /> Separado</span>
            <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm flex items-center justify-center text-[6px] font-bold text-white" style={{ background: '#991B1B' }}>CS</div> Semilla</span>
          </div>
        </div>

        <div className="flex">
          {/* LEFT: fixed label column */}
          <div className="shrink-0" style={{ width: LABEL_W, background: '#1E293B', zIndex: 10 }}>
            {/* Tick spacer — matches right column */}
            <div style={{ height: 40 }} />
            {ganttItems.map((item, idx) => {
              if (item.type === 'groupHeader') return (
                <div key={`gh-${idx}`} className="flex items-center gap-1.5 py-1.5 px-3 cursor-pointer" onClick={() => toggleGroup(item.g.tip)}
                  style={{ background: item.g.color + '18', borderTop: `3px solid ${item.g.color}`, borderLeft: `3px solid ${item.g.color}` }}>
                  <span className="text-[10px]" style={{ color: item.g.color }}>{item.isCollapsed ? '▶' : '▼'}</span>
                  <span className="text-[10px] font-bold truncate" style={{ color: item.g.color }}>{item.g.label}</span>
                  {!item.g.hasPair && <span className="text-[7px] text-[#64748B] italic">Sin par</span>}
                </div>
              );
              if (item.type === 'separator') return <div key={`sep-${idx}`} style={{ height: 1, borderTop: `1px dashed ${item.g.color}44`, marginLeft: 8, marginRight: 8 }} />;
              if (item.type === 'row') {
                const r = item.r, bc = r.color, isA = r.proy === 'ATK';
                const isExp = expanded === `${r.proy}-${r.tipLabel}`;
                return (
                  <div key={`lbl-${idx}`} className="cursor-pointer hover:bg-[#1A2332] flex items-center" style={{ height: ROW_H, borderLeft: `3px solid ${item.g.color}` }}
                    onClick={() => handleExpand(`${r.proy}-${r.tipLabel}`)}>
                    <div className="flex-1 py-1.5 px-3">
                      <div className="text-[11px] font-bold" style={{ color: bc }}>{r.tipLabel}</div>
                      <div className="text-[8px] text-[#64748B]">
                        <span className="px-1 rounded-[3px] font-semibold" style={{ background: isA ? '#FEE2E2' : '#EDE9FE', color: bc }}>{r.proy}</span>
                        {' '}<span style={{ color: S_DISP }}>{r.dCount}d</span> / <span style={{ color: S_BLOQ }}>{r.bCount}b</span>
                        {r.sCount > 0 && <span style={{ color: S_SEP }}> / {r.sCount}s</span>}
                        {r.semillaCount > 0 && <span style={{ color: RED }}> ({r.semillaCount} CS)</span>}
                      </div>
                      {r.tradDesde && <div className="text-[9px] font-mono mt-0.5" style={{ color: '#60A5FA' }}>Desde {fmtF(r.tradDesde.l)}</div>}
                    </div>
                    <span className="text-[10px] text-[#475569] pr-1">{isExp ? '▲' : '▼'}</span>
                  </div>
                );
              }
              if (item.type === 'groupEnd') return <div key={`ge-${idx}`} style={{ height: 6 }} />;
              if (item.type === 'expanded') return <div key={`exp-lbl-${idx}`} />; // expanded fills full width below
              return null;
            })}
          </div>

          {/* RIGHT: scrollable bar area */}
          <div className="flex-1 overflow-x-auto" ref={scrollRef}>
            <div style={{ minWidth: `${Math.max(zoom * 100, 100)}%`, position: 'relative' }}>
              {/* Tick labels + top padding */}
              <div className="relative" style={{ height: 40 }}>
                {ticks.map(t => <div key={t} className="absolute text-[9px] text-[#475569] font-mono -translate-x-1/2" style={{ left: `${sc(t)}%`, bottom: 4 }}>{fmtM(t)}</div>)}
              </div>

              {/* Gridlines — full height behind everything */}
              <div className="absolute inset-0" style={{ top: 40, zIndex: 0, pointerEvents: 'none' }}>
                {ticks.map(t => <div key={t} className="absolute top-0 bottom-0" style={{ left: `${sc(t)}%`, width: 1, borderLeft: '1px dashed #334155' }} />)}
              </div>

              {/* Rows synced with left column */}
              {ganttItems.map((item, idx) => {
                if (item.type === 'groupHeader') {
                  return (
                    <div key={`grh-${idx}`} className="flex items-center justify-end py-1.5 px-3 cursor-pointer" onClick={() => toggleGroup(item.g.tip)}
                      style={{ background: item.g.color + '18', borderTop: `3px solid ${item.g.color}`, borderRight: `3px solid ${item.g.color}` }}>
                      {item.g.gapLabel && <span className="text-[10px] font-bold font-mono" style={{ color: item.g.gap > 0 ? PTK : item.g.gap < 0 ? ATK : '#94A3B8' }}>{item.g.gapLabel}</span>}
                    </div>
                  );
                }
                if (item.type === 'separator') return <div key={`bsep-${idx}`} style={{ height: 1, borderTop: `1px dashed ${item.g.color}44` }} />;
                if (item.type === 'row') {
                  const r = item.r, bc = r.color;
                  const key = `${r.proy}-${r.tipLabel}`;
                  const isExp = expanded === key;
                  // Check if this is the first visible row (for tooltip direction)
                  const isFirstRow = idx === ganttItems.findIndex(i => i.type === 'row');
                  return (
                    <div key={`bar-${idx}`} className="flex cursor-pointer hover:bg-[#1A2332]"
                      style={{ height: ROW_H, borderRight: `3px solid ${item.g.color}` }}
                      onClick={() => handleExpand(key)}>
                      <div className="flex-1 relative">
                        {/* Unit blocks */}
                        {r.segments.map(u => {
                          const x = sc(u.l);
                          const segBg = u.semilla ? '#991B1B' : statusColor(u.s);
                          const textColor = (u.s === 'D' && !u.semilla) ? '#0F172A' : '#fff';
                          const isHov = hover === `${r.proy}-${u.u}`;
                          return (
                            <div key={u.u} className="absolute flex items-center justify-center"
                              style={{
                                left: `${x}%`, top: (ROW_H - SEG_H) / 2, height: SEG_H,
                                width: SEG_W, marginLeft: -SEG_W / 2,
                                background: segBg, border: '1px solid #0F172A', borderRadius: 4,
                                zIndex: isHov ? 50 : 10, opacity: isHov ? 1 : 0.9,
                              }}
                              onMouseEnter={(e) => { e.stopPropagation(); setHover(`${r.proy}-${u.u}`); }}
                              onMouseLeave={() => setHover(null)}
                              onClick={(e) => e.stopPropagation()}>
                              <span className="text-[7px] font-bold font-mono select-none" style={{ color: textColor, textShadow: u.s !== 'D' ? '0 1px 2px rgba(0,0,0,0.6)' : 'none' }}>
                                {u.semilla ? 'CS' : u.u}
                              </span>
                              {isHov && (
                                <div className={`absolute left-1/2 -translate-x-1/2 bg-[#0F172A] rounded-lg p-2.5 text-[10px] whitespace-nowrap z-50 pointer-events-none ${isFirstRow ? 'top-full mt-2' : 'bottom-full mb-2'}`}
                                  style={{ border: '1px solid #475569', boxShadow: '0 4px 12px rgba(0,0,0,0.6)' }}>
                                  <div className="font-bold text-[12px]" style={{ color: bc }}>Unidad {u.u}</div>
                                  <div className="text-[#94A3B8] mt-1">Piso {u.p} · {u.vista || '—'}</div>
                                  <div className="font-bold font-mono text-[14px] mt-1" style={{ color: GOLD }}>{fmtF(u.l)}</div>
                                  <div className="text-[#64748B]">{u.m2}m² · {u.m2 > 0 ? fmtK(Math.round(u.l / u.m2)) + '/m²' : '—'}</div>
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded mt-1 inline-block" style={{ color: statusColor(u.s), background: statusColor(u.s) + '22' }}>{statusFull(u.s)}</span>
                                  {u.semilla && <div className="mt-1 text-[10px] font-bold" style={{ color: RED }}>⚠️ Capital Semilla</div>}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {r.barMin > 0 && <div className="absolute text-[8px] font-bold font-mono text-[#94A3B8]" style={{ left: `${sc(r.barMin)}%`, bottom: 1, transform: 'translateX(-100%) translateX(-4px)' }}>{fmtM(r.barMin)}</div>}
                        {r.barMax > 0 && <div className="absolute text-[8px] font-bold font-mono" style={{ left: `${sc(r.barMax)}%`, bottom: 1, transform: 'translateX(4px)', color: '#FCD34D' }}>{fmtM(r.barMax)}</div>}
                      </div>
                      {/* Expand arrow */}
                      <div className="w-5 shrink-0 flex items-center justify-center text-[10px] text-[#475569]">{isExp ? '▲' : '▼'}</div>
                    </div>
                  );
                }
                if (item.type === 'groupEnd') return <div key={`bge-${idx}`} style={{ height: 6 }} />;
                if (item.type === 'expanded') return null; // rendered outside this column
                return null;
              })}
            </div>
          </div>
        </div>

        {/* Expanded tables — full width, outside the 2-column layout */}
        {ganttItems.filter(i => i.type === 'expanded').map((item, idx) => (
          <ExpandedTable key={`exp-${idx}`} r={item.r} bc={item.r.color} tableFilter={tableFilter} setTableFilter={setTableFilter} sortAsc={sortAsc} setSortAsc={setSortAsc} />
        ))}
      </div>

      {/* Footer */}
      <div className="bg-[#1E293B] rounded-lg px-4 py-3 flex flex-col gap-1.5">
        <div className="text-[10px] text-[#64748B] font-bold">DESDE REAL PARA ASESORES (excluye Capital Semilla y Ud 1611)</div>
        <div className="flex gap-6">
          {[{ p: 'ATIKO', c: ATK, d: desdeATK }, { p: 'PORTIKO', c: PTK, d: desdePTK }].map(({ p, c, d }) => (
            <div key={p} className="text-[11px]">
              <strong style={{ color: c }}>{p}:</strong>
              {d ? <span className="ml-1.5"><strong className="font-mono" style={{ color: '#60A5FA' }}>{fmtF(d.l)}</strong><span className="text-[#94A3B8] ml-1">(Ud {d.u}, P{d.p}, {d.m2}m², {fmtK(Math.round(d.l / d.m2))}/m²)</span></span>
                : <span className="text-[#475569] ml-1">Sin disponibles</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ExpandedTable({ r, bc, tableFilter, setTableFilter, sortAsc, setSortAsc }) {
  const allSegs = r.segments;
  const dispOnly = allSegs.filter(u => u.s === 'D' && !u.semilla);
  const dispStats = sectionStats(dispOnly);
  const semCount = allSegs.filter(u => u.semilla).length;
  const sections = [
    { id: 'D', label: 'DISPONIBLES', color: S_DISP, units: allSegs.filter(u => u.s === 'D') },
    { id: 'B', label: 'BLOQUEADAS', color: S_BLOQ, units: allSegs.filter(u => u.s === 'B') },
    { id: 'S', label: 'SEPARADAS', color: S_SEP, units: allSegs.filter(u => u.s === 'S') },
  ].filter(s => s.units.length > 0);
  const visibleSections = tableFilter === 'todos' ? sections : tableFilter === 'disp' ? sections.filter(s => s.id === 'D') : tableFilter === 'bloq' ? sections.filter(s => s.id === 'B') : sections;
  const sortFn = (a, b) => sortAsc ? a.l - b.l : b.l - a.l;

  return (
    <div className="bg-[#0F172A] px-4 py-3" style={{ borderBottom: '1px solid #334155' }}>
      <div className="flex gap-4 mb-3 py-2 px-3 bg-[#1E293B] rounded-lg text-[10px] font-mono flex-wrap items-center">
        <span className="text-[#94A3B8]">Desde (disp): <strong style={{ color: '#60A5FA' }}>{fmtF(dispStats.min)}</strong></span>
        <span className="text-[#94A3B8]">Hasta (disp): <strong className="text-[#CBD5E1]">{fmtF(dispStats.max)}</strong></span>
        <span className="text-[#94A3B8]">Prom (disp): <strong style={{ color: GOLD }}>{fmtM(dispStats.avg)}</strong></span>
        <span className="text-[#94A3B8]">$/m² prom: <strong className="text-[#CBD5E1]">{fmtK(Math.round(dispStats.pm2Avg))}</strong></span>
        <span className="text-[#475569]">{allSegs.length} uds</span>
        {semCount > 0 && <span className="font-bold" style={{ color: RED }}>({semCount} semilla excluidas del prom)</span>}
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[9px] text-[#64748B]">Filtrar:</span>
        {[{ id: 'todos', label: 'Todos' }, { id: 'disp', label: 'Solo Disp' }, { id: 'bloq', label: 'Solo Bloq' }].map(f => (
          <button key={f.id} onClick={() => setTableFilter(f.id)} className="px-2 py-1 border-none rounded text-[9px] font-bold cursor-pointer"
            style={{ background: tableFilter === f.id ? '#334155' : '#1E293B', color: tableFilter === f.id ? '#CBD5E1' : '#475569' }}>{f.label}</button>
        ))}
        <div className="w-px h-4 bg-[#334155] mx-1" />
        <button onClick={() => setSortAsc(!sortAsc)} className="px-2 py-1 border-none rounded text-[9px] font-bold cursor-pointer bg-[#334155] text-[#CBD5E1]">
          {sortAsc ? 'Menor → Mayor' : 'Mayor → Menor'}
        </button>
      </div>
      {visibleSections.map(section => {
        const stats = sectionStats(section.units);
        const sorted = [...section.units].sort(sortFn);
        const headerTextColor = section.id === 'D' ? '#0F172A' : '#fff';
        return (
          <div key={section.id} className="mb-3 last:mb-0">
            <div className="flex items-center justify-between py-1.5 px-3 rounded-t-lg" style={{ background: section.color + '22', borderLeft: `4px solid ${section.color}` }}>
              <span className="text-[11px] font-bold" style={{ color: section.color }}>{section.label} ({stats.count})</span>
              <div className="flex gap-3 text-[9px] font-mono text-[#94A3B8]">
                <span>Rev: <strong style={{ color: GOLD }}>{fmtM(stats.revenue)}</strong></span>
                <span>Desde: <strong style={{ color: '#60A5FA' }}>{fmtF(stats.min)}</strong></span>
                <span>Hasta: <strong className="text-[#CBD5E1]">{fmtF(stats.max)}</strong></span>
                <span>Prom: <strong style={{ color: GOLD }}>{fmtM(stats.avg)}</strong></span>
              </div>
            </div>
            <table className="w-full border-collapse text-[10px]">
              <thead><tr className="text-[#64748B] font-semibold" style={{ background: '#0F172A' }}>
                <th className="text-left py-1 px-2">Unidad</th><th className="text-center py-1 px-2">Piso</th>
                <th className="text-right py-1 px-2">Precio</th><th className="text-right py-1 px-2">m²</th>
                <th className="text-right py-1 px-2">$/m²</th><th className="text-left py-1 px-2">Vista</th>
                <th className="text-center py-1 px-2">Status</th><th className="text-left py-1 px-2">Tipo Inv.</th>
              </tr></thead>
              <tbody>
                {sorted.map((u, i) => {
                  const pm2 = u.m2 > 0 ? Math.round(u.l / u.m2) : 0;
                  const sc = statusColor(u.s);
                  return (
                    <tr key={u.u} style={{ background: u.semilla ? '#EF444410' : i % 2 === 0 ? '#1E293B33' : 'transparent', borderBottom: '1px solid #1E293B' }}>
                      <td className="py-1.5 px-2 font-bold font-mono" style={{ color: u.semilla ? RED : bc }}>{u.u}</td>
                      <td className="py-1.5 px-2 text-center text-[#94A3B8]">P{u.p}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold" style={{ color: GOLD }}>{fmtF(u.l)}</td>
                      <td className="py-1.5 px-2 text-right text-[#94A3B8]">{u.m2}</td>
                      <td className="py-1.5 px-2 text-right font-mono text-[#CBD5E1]">{fmtK(pm2)}</td>
                      <td className="py-1.5 px-2 text-[#64748B]">{u.vista || '—'}</td>
                      <td className="py-1.5 px-2 text-center">
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ color: sc, background: sc + '22' }}>{statusLabel(u.s)}</span>
                      </td>
                      <td className="py-1.5 px-2 text-[9px]">
                        {u.semilla ? <span className="font-bold" style={{ color: RED }}>Capital Semilla</span> : <span className="text-[#475569]">{u.inv || '—'}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
