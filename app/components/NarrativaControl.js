'use client';
import { useState, forwardRef, useImperativeHandle } from 'react';
import { ATK, PTK, GOLD, GREEN, RED, fmtM, fmtK, fmtN, fmtPm2 } from '@/lib/static-data';

const fmtP = n => n ? `$${(n / 1e6).toFixed(2)}M` : '—';

const NarrativaControl = forwardRef(function NarrativaControl({ data, edmOn = true, initialState }, ref) {
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState('all');
  const [engPct, setEngPct] = useState(initialState?.engPct ?? 10);
  const [msiAtk, setMsiAtk] = useState(initialState?.msiAtk ?? 20);
  const [msiPtk, setMsiPtk] = useState(initialState?.msiPtk ?? 29);

  useImperativeHandle(ref, () => ({
    getState: () => ({ engPct, msiAtk, msiPtk }),
  }));
  const filtered = filter === 'all' ? data : data.filter(d => d.proj === filter);

  const calcMensu = (precio, proj) => {
    if (!precio) return null;
    const eng = precio * engPct / 100;
    const msi = proj === 'ÁTIKO' ? msiAtk : msiPtk;
    return Math.round((precio - eng) / msi);
  };

  const vsEdm = (myPm2, edmProm) => {
    if (!myPm2 || !edmProm) return { pct: 0, color: '#64748B', tag: '—' };
    const pct = ((myPm2 - edmProm) / edmProm) * 100;
    if (pct < -8) return { pct, color: GREEN, tag: `${pct.toFixed(0)}% abajo` };
    if (pct < -2) return { pct, color: '#60A5FA', tag: `${pct.toFixed(0)}% abajo` };
    if (pct <= 2) return { pct, color: GOLD, tag: 'En linea' };
    if (pct <= 8) return { pct, color: '#F97316', tag: `+${pct.toFixed(0)}% arriba` };
    return { pct, color: RED, tag: `+${pct.toFixed(0)}% arriba` };
  };

  const atkTotal = data.filter(d => d.proj === 'ÁTIKO').reduce((a, d) => a + d.udsTotal, 0);
  const ptkTotal = data.filter(d => d.proj === 'PÓRTIKO').reduce((a, d) => a + d.udsTotal, 0);
  const projRemaining = (proj) => proj === 'ÁTIKO' ? atkTotal : ptkTotal;
  const projOrig = (proj) => proj === 'ÁTIKO' ? data.filter(d => d.proj === 'ÁTIKO').reduce((a, d) => a + d.totOrig, 0) : data.filter(d => d.proj === 'PÓRTIKO').reduce((a, d) => a + d.totOrig, 0);

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex justify-between items-center mb-1.5">
        <div>
          <h1 className="text-[22px] font-extrabold m-0" style={{ color: GOLD }}>CONTROL DE NARRATIVA</h1>
          <p className="text-[11px] text-[#64748B] mt-0.5">¿Lo que publico cuadra con lo que tengo? · EDM Marzo 2026 ({data.reduce((a, d) => a + d.edm.length, 0)} comparables) · Datos CAPI en vivo</p>
        </div>
        <div className="flex gap-1.5 items-center">
          <div className="flex gap-2 bg-[#1E293B] rounded-lg py-1.5 px-3 items-center mr-2">
            <span className="text-[10px] text-[#94A3B8]">Enganche</span>
            <input type="number" min="5" max="30" value={engPct} onChange={e => setEngPct(parseFloat(e.target.value) || 10)}
              className="w-10 bg-[#0F172A] border border-[#475569] rounded text-xs font-bold font-mono p-0.5 text-center" style={{ color: GOLD }} />
            <span className="text-[10px] text-[#64748B]">%</span>
            <span className="text-[10px] text-[#94A3B8] ml-2">MSI ATK</span>
            <input type="number" min="1" max="60" value={msiAtk} onChange={e => setMsiAtk(parseInt(e.target.value) || 20)}
              className="w-9 bg-[#0F172A] border border-[#475569] rounded text-xs font-bold font-mono p-0.5 text-center" style={{ color: ATK }} />
            <span className="text-[10px] text-[#94A3B8] ml-1">PTK</span>
            <input type="number" min="1" max="60" value={msiPtk} onChange={e => setMsiPtk(parseInt(e.target.value) || 29)}
              className="w-9 bg-[#0F172A] border border-[#475569] rounded text-xs font-bold font-mono p-0.5 text-center" style={{ color: PTK }} />
          </div>
          {['all', 'ÁTIKO', 'PÓRTIKO'].map(f =>
            <button key={f} onClick={() => setFilter(f)}
              className="py-[5px] px-3 border-none rounded-md cursor-pointer text-[11px] font-bold"
              style={{ background: filter === f ? (f === 'ÁTIKO' ? ATK : f === 'PÓRTIKO' ? PTK : GOLD) : '#1E293B', color: filter === f ? '#fff' : '#94A3B8' }}>
              {f === 'all' ? 'Todos' : f}
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-3.5 py-2 px-3.5 bg-[#1E293B] rounded-lg text-[10px] text-[#94A3B8] flex-wrap">
        <div><strong className="text-[#CBD5E1]">CAPI</strong> = precio lista Finanzas</div>
        <div><strong style={{ color: GOLD }}>RRSS</strong> = "desde" en anuncios</div>
        <div><strong className="text-[#60A5FA]">DISP DESDE</strong> = unidad mas barata disponible</div>
        <div><strong className="text-[#F97316]">EDM</strong> = promedio competencia</div>
        <div><strong style={{ color: GREEN }}>MENSU</strong> = mensualidad con {engPct}% enganche</div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-2 mb-3.5">
        <div className="bg-[#1E293B] rounded-lg p-2.5 text-center" style={{ borderTop: `3px solid ${ATK}` }}>
          <div className="text-[9px] text-[#64748B]">ATK Por vender</div>
          <div className="text-[22px] font-extrabold font-mono" style={{ color: ATK }}>{atkTotal}</div>
          <div className="text-[9px] text-[#94A3B8]">{data.filter(d => d.proj === 'ÁTIKO').reduce((a, d) => a + d.udsDisp, 0)} disp / {data.filter(d => d.proj === 'ÁTIKO').reduce((a, d) => a + d.udsBloq, 0)} bloq</div>
        </div>
        <div className="bg-[#1E293B] rounded-lg p-2.5 text-center" style={{ borderTop: `3px solid ${PTK}` }}>
          <div className="text-[9px] text-[#64748B]">PTK Por vender</div>
          <div className="text-[22px] font-extrabold font-mono" style={{ color: PTK }}>{ptkTotal}</div>
          <div className="text-[9px] text-[#94A3B8]">{data.filter(d => d.proj === 'PÓRTIKO').reduce((a, d) => a + d.udsDisp, 0)} disp / {data.filter(d => d.proj === 'PÓRTIKO').reduce((a, d) => a + d.udsBloq, 0)} bloq</div>
        </div>
        <div className="bg-[#1E293B] rounded-lg p-2.5 text-center" style={{ borderTop: `3px solid ${GOLD}` }}>
          <div className="text-[9px] text-[#64748B]">Mensualidad mas baja ATK</div>
          <div className="text-[20px] font-extrabold font-mono" style={{ color: GOLD }}>{fmtN(calcMensu(data.find(d => d.proj === 'ÁTIKO')?.dispMin, 'ÁTIKO'))}</div>
          <div className="text-[9px] text-[#94A3B8]">{engPct}% eng + {msiAtk} MSI</div>
        </div>
        <div className="bg-[#1E293B] rounded-lg p-2.5 text-center" style={{ borderTop: `3px solid ${GOLD}` }}>
          <div className="text-[9px] text-[#64748B]">Mensualidad mas baja PTK</div>
          <div className="text-[20px] font-extrabold font-mono" style={{ color: GOLD }}>{fmtN(calcMensu(data.find(d => d.proj === 'PÓRTIKO')?.dispMin, 'PÓRTIKO'))}</div>
          <div className="text-[9px] text-[#94A3B8]">{engPct}% eng + {msiPtk} MSI</div>
        </div>
      </div>

      {/* Main table */}
      <div className="bg-[#1E293B] rounded-xl overflow-hidden">
        {/* Header */}
        <div className="grid gap-0 py-2.5 px-3 bg-[#0F172A] text-[9px] font-bold text-[#64748B] border-b border-[#334155]"
          style={{ gridTemplateColumns: '140px 50px 65px 90px 90px 110px 85px 65px 85px 75px 1fr' }}>
          <div>TIPOLOGIA</div>
          <div className="text-center">POR VENDER</div>
          <div className="text-center">% MIX</div>
          <div className="text-right">CAPI</div>
          <div className="text-right" style={{ color: GOLD }}>RRSS</div>
          <div className="text-right text-[#60A5FA]">DISP DESDE</div>
          <div className="text-right text-[#F97316]">EDM PROM</div>
          <div className="text-center">vs EDM</div>
          <div className="text-right" style={{ color: GREEN }}>ENGANCHE</div>
          <div className="text-right" style={{ color: GREEN }}>MENSU</div>
          <div>¿CUADRA?</div>
        </div>

        {filtered.map((d, i) => {
          const isExp = expanded === i;
          const projColor = d.proj === 'ÁTIKO' ? ATK : PTK;
          const vs = vsEdm(d.capiPm2, d.edmProm);
          const postJPm2 = d.jalon > 0 ? Math.round(d.capiPm2 * (1 + d.jalon / 100)) : null;
          const vsPost = postJPm2 ? vsEdm(postJPm2, d.edmProm) : null;
          const mensuDesde = calcMensu(d.dispMin, d.proj);
          const engDesde = d.dispMin ? Math.round(d.dispMin * engPct / 100) : null;
          const mensuRrss = calcMensu(d.rrss, d.proj);
          let cuadra = null;
          if (d.rrss && d.dispMin) {
            if (d.rrss <= d.dispMin) cuadra = { icon: '🟢', t: 'Cuadra', color: GREEN };
            else cuadra = { icon: '🔴', t: 'No cuadra', color: RED };
          }

          return (
            <div key={i}>
              <div onClick={() => setExpanded(isExp ? null : i)}
                className="grid gap-0 py-[9px] px-3 cursor-pointer items-center text-[11px]"
                style={{ gridTemplateColumns: '140px 50px 65px 90px 90px 110px 85px 65px 85px 75px 1fr', background: i % 2 === 0 ? '#1E293B' : '#1A2332', borderLeft: `3px solid ${projColor}` }}>
                <div>
                  <div className="text-[10px] font-bold" style={{ color: projColor }}>{d.proj}</div>
                  <div className="text-[11px] text-[#CBD5E1]">{d.tipo}</div>
                  <div className="text-[8px] text-[#64748B]">{d.sub}</div>
                </div>
                <div className="text-center">
                  <span className="text-base font-extrabold font-mono" style={{ color: d.udsTotal <= 3 ? RED : d.udsTotal <= 6 ? GOLD : GREEN }}>{d.udsTotal}</span>
                  <div className="text-[8px] text-[#64748B]">{d.udsDisp}disp / {d.udsBloq}bloq</div>
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold font-mono text-[#CBD5E1]">{projRemaining(d.proj) > 0 ? Math.round(d.udsTotal / projRemaining(d.proj) * 100) : 0}%</div>
                  <div className="text-[8px] text-[#64748B]">del remanente</div>
                  <div className="w-full h-[3px] bg-[#334155] rounded-sm mt-0.5">
                    <div className="h-[3px] rounded-sm" style={{ width: `${projOrig(d.proj) > 0 ? Math.round(d.udsTotal / projOrig(d.proj) * 100) : 0}%`, background: projColor }} />
                  </div>
                  <div className="text-[7px] text-[#475569]">{d.totOrig > 0 ? Math.round((1 - d.udsTotal / d.totOrig) * 100) : 0}% vendido</div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-[10px] text-[#CBD5E1]">{fmtP(d.capi)}</div>
                  <div className="text-[8px] text-[#64748B]">{fmtPm2(d.capiPm2)}</div>
                </div>
                <div className="text-right font-mono">
                  {d.rrss ? <><div className="text-[10px] font-bold" style={{ color: GOLD }}>{fmtP(d.rrss)}</div><div className="text-[8px] text-[#64748B]">{fmtPm2(d.rrssPm2)}</div></> : <span className="text-[8px] text-[#475569]">No publica</span>}
                </div>
                <div className="text-right font-mono">
                  <div className="text-[10px] text-[#60A5FA]">{fmtP(d.dispMin)}</div>
                  <div className="text-[7px] text-[#64748B]">{d.dispMinU}</div>
                </div>
                {edmOn && <div className="text-right font-mono">
                  <div className="text-[10px] text-[#F97316]">{fmtPm2(d.edmProm)}</div>
                  <div className="text-[8px] text-[#64748B]">{d.edm.length} comp.</div>
                </div>}
                <div className="text-center">
                  <span className="text-[9px] font-bold py-0.5 px-[5px] rounded whitespace-nowrap" style={{ color: vs.color, background: vs.color + '15' }}>{vs.tag}</span>
                </div>
                <div className="text-right font-mono">
                  {engDesde ? <div className="text-[10px]" style={{ color: GREEN }}>{fmtK(engDesde)}</div> : null}
                  <div className="text-[8px] text-[#64748B]">{engPct}%</div>
                </div>
                <div className="text-right font-mono">
                  {mensuDesde ? <div className="text-[11px] font-bold" style={{ color: GREEN }}>{fmtN(mensuDesde)}</div> : null}
                  <div className="text-[8px] text-[#64748B]">{d.proj === 'ÁTIKO' ? msiAtk : msiPtk} MSI</div>
                </div>
                <div className="flex items-center gap-1">
                  {cuadra ? <><span className="text-[11px]">{cuadra.icon}</span><span className="text-[9px] font-bold" style={{ color: cuadra.color }}>{cuadra.t}</span></> : <span className="text-[9px] text-[#475569]">Sin RRSS</span>}
                  <span className="ml-auto text-[10px] text-[#475569]">{isExp ? '▲' : '▼'}</span>
                </div>
              </div>

              {/* Expanded detail */}
              {isExp && (
                <div className="p-3.5 bg-[#0F172A]" style={{ borderLeft: `3px solid ${projColor}` }}>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-bold mb-2.5" style={{ color: GOLD }}>NARRATIVA DE VENTA</div>
                      {/* Inventario */}
                      <div className="bg-[#1E293B] rounded-lg p-2.5 mb-2">
                        <div className="text-[10px] font-bold text-[#94A3B8] mb-1">INVENTARIO</div>
                        <div className="text-[11px] leading-snug" style={{ color: d.udsTotal <= 3 ? RED : d.udsTotal <= 6 ? GOLD : '#CBD5E1' }}>
                          {d.udsDisp} disponibles + {d.udsBloq} bloqueadas = {d.udsTotal} remanentes.
                          {d.udsDisp <= 2 ? ' Quedan pocas — narrativa de escasez real.' : ''}
                          {d.udsDisp >= 5 && d.udsDisp <= 10 ? ' Inventario sano. Cliente puede escoger.' : ''}
                          {d.udsDisp > 10 ? ' Inventario amplio. Vender disponibles antes de abrir.' : ''}
                        </div>
                      </div>
                      {/* Anuncio vs Realidad */}
                      <div className="bg-[#1E293B] rounded-lg p-2.5 mb-2">
                        <div className="text-[10px] font-bold text-[#94A3B8] mb-1">ANUNCIO vs REALIDAD</div>
                        {d.rrss && d.dispMin ?
                          d.rrss <= d.dispMin ?
                            <div className="text-[11px] leading-snug" style={{ color: GREEN }}>
                              Publicas {fmtP(d.rrss)} y lo mas barato es {fmtP(d.dispMin)}. Cuadra. {d.dispMin - d.rrss > 50000 ? `Colchon de ${fmtK(d.dispMin - d.rrss)}.` : ''}
                            </div> :
                            <div className="text-[11px] leading-snug" style={{ color: RED }}>
                              Publicas {fmtP(d.rrss)} pero lo mas barato es {fmtP(d.dispMin)}. Diferencia de {fmtK(d.dispMin - d.rrss)}.
                            </div>
                          : <div className="text-[11px] text-[#94A3B8]">{d.rrssNota}</div>
                        }
                      </div>
                      {/* Mensualidades */}
                      <div className="bg-[#1E293B] rounded-lg p-2.5 mb-2">
                        <div className="text-[10px] font-bold mb-1.5" style={{ color: GREEN }}>MENSUALIDADES</div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-[#0F172A] rounded-md p-2">
                            <div className="text-[9px] text-[#64748B]">Desde (disponible mas barato)</div>
                            <div className="text-[9px] text-[#94A3B8] mt-0.5">Enganche: {fmtN(engDesde)} ({engPct}%)</div>
                            <div className="text-base font-extrabold font-mono" style={{ color: GREEN }}>{fmtN(mensuDesde)}</div>
                            <div className="text-[9px] text-[#64748B]">{d.proj === 'ÁTIKO' ? msiAtk : msiPtk} mensualidades</div>
                          </div>
                          {d.rrss && mensuRrss ? <div className="bg-[#0F172A] rounded-md p-2">
                            <div className="text-[9px] text-[#64748B]">Desde (precio RRSS)</div>
                            <div className="text-[9px] text-[#94A3B8] mt-0.5">Enganche: {fmtN(Math.round(d.rrss * engPct / 100))} ({engPct}%)</div>
                            <div className="text-base font-extrabold font-mono" style={{ color: GOLD }}>{fmtN(mensuRrss)}</div>
                            <div className="text-[9px] text-[#64748B]">{d.proj === 'ÁTIKO' ? msiAtk : msiPtk} mensualidades</div>
                          </div> : null}
                        </div>
                      </div>
                      {/* vs Competition */}
                      <div className="bg-[#1E293B] rounded-lg p-2.5 mb-2">
                        <div className="text-[10px] font-bold text-[#94A3B8] mb-1">YO vs COMPETENCIA</div>
                        <div className="text-[11px] leading-snug" style={{ color: vs.color }}>
                          Mi $/m2: {fmtPm2(d.capiPm2)}. Competencia: {fmtPm2(d.edmProm)}. Estoy {vs.tag}.
                          {vs.pct < -5 ? ` Espacio de ${fmtPm2(Math.abs(d.capiPm2 - d.edmProm)).replace('/m²', '')}/m2 para subir.` : ''}
                        </div>
                      </div>
                      {d.jalon > 0 && postJPm2 && vsPost && (
                        <div className="bg-[#1E293B] rounded-lg p-2.5">
                          <div className="text-[10px] font-bold text-[#94A3B8] mb-1">CON JALON DE {d.jalon}%</div>
                          <div className="text-[11px] leading-snug" style={{ color: vsPost.color }}>
                            Subo de {fmtPm2(d.capiPm2)} a {fmtPm2(postJPm2)}. Quedo {vsPost.tag} vs competencia.
                            Mensualidad sube a {fmtN(calcMensu(Math.round(d.dispMin * (1 + d.jalon / 100)), d.proj))}.
                          </div>
                        </div>
                      )}
                    </div>
                    {edmOn && <div>
                      <div className="text-xs font-bold text-[#F97316] mb-2.5">COMPETIDORES EDM ({d.edm.length} proyectos)</div>
                      <div className="max-h-[280px] overflow-y-auto">
                        {d.edm.map((c, ci) => {
                          const cheaper = d.capiPm2 < c.pm2;
                          return (
                            <div key={ci} className="flex justify-between items-center py-1.5 px-2.5 bg-[#1E293B] rounded-md mb-[3px] text-[11px]">
                              <div>
                                <span className="text-[#CBD5E1] font-semibold">{c.n}</span>
                                <span className="text-[#64748B] ml-1.5 text-[9px]">{c.m2}m2 · {c.zona} · Ent.{c.ent}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[#94A3B8] text-[10px]">{fmtP(c.p)}</span>
                                <span className="font-mono text-[#64748B] text-[10px]">{fmtPm2(c.pm2)}</span>
                                <span className="text-[8px] font-bold py-[1px] px-1.5 rounded-[3px]" style={{ color: cheaper ? GREEN : RED, background: (cheaper ? GREEN : RED) + '15' }}>
                                  {cheaper ? '↓' : '↑'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {/* Position chart */}
                      <div className="mt-3 bg-[#1E293B] rounded-lg p-3">
                        <div className="text-[10px] text-[#64748B] mb-2">POSICION $/m2</div>
                        {(() => {
                          const all = [{ n: 'POP', pm2: d.capiPm2, color: projColor, bold: true }, ...d.edm.map(c => ({ n: c.n, pm2: c.pm2, color: '#94A3B8', bold: false }))];
                          if (postJPm2 && d.jalon > 0) all.push({ n: `+${d.jalon}%`, pm2: postJPm2, color: GOLD, bold: true });
                          const mn = Math.min(...all.map(a => a.pm2)) * 0.88;
                          const mx = Math.max(...all.map(a => a.pm2)) * 1.12;
                          return all.sort((a, b) => a.pm2 - b.pm2).map((a, ai) => {
                            const pos = ((a.pm2 - mn) / (mx - mn)) * 100;
                            return (
                              <div key={ai} className="flex items-center gap-2 mb-[5px]">
                                <span className="text-[10px] w-[70px] text-right" style={{ color: a.color, fontWeight: a.bold ? 700 : 400 }}>{a.n}</span>
                                <div className="flex-1 h-1.5 bg-[#334155] rounded-[3px] relative">
                                  <div className="absolute rounded-full -translate-x-1/2" style={{ left: `${pos}%`, top: a.bold ? -4 : -1, width: a.bold ? 14 : 8, height: a.bold ? 14 : 8, background: a.color, border: a.bold ? '2px solid #fff' : 'none' }} />
                                </div>
                                <span className="text-[10px] font-mono w-[85px]" style={{ color: a.color, fontWeight: a.bold ? 700 : 400 }}>{fmtPm2(a.pm2)}</span>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});

export default NarrativaControl;
