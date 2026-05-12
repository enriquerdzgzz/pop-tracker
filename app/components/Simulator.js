'use client';
import { useState, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import { ATK, PTK, GOLD, GREEN, RED, fmtM, fmtK, fmtF, fmtPct, COMP_DATA, POOL_CFG, PTK_POOL, ATK_POOLS, PTK_POOLS, MONTHS } from '@/lib/static-data';

const Simulator = forwardRef(function Simulator({ allTyps, atkUnits, ptkUnits, forcedTab, edmOn = true, readOnly = false, initialState }, ref) {
  const [tab, setTab] = useState(forcedTab || 'jalon');
  useEffect(() => { if (forcedTab) setTab(forcedTab); }, [forcedTab]);
  const [capiTab, setCapiTab] = useState('atk');

  // ── State ─────────────────────────────────────────────────────────────────
  const [jalones, setJalones] = useState(() => initialState?.jalones || Object.fromEntries(allTyps.map(t => [t.id, t.defJ])));
  const [incVtas, setIncVtas] = useState(() => initialState?.incVtas || Object.fromEntries(allTyps.map(t => [t.id, t.incVta])));
  const setJ = (id, v) => { const n = parseFloat(v); if (!isNaN(n) && n >= 0 && n <= 25) setJalones(p => ({ ...p, [id]: n })); };
  const setIV = (id, v) => { const n = parseFloat(v); if (!isNaN(n) && n >= 0 && n <= 5) setIncVtas(p => ({ ...p, [id]: n })); };
  const resetJ = () => { setJalones(Object.fromEntries(allTyps.map(t => [t.id, t.defJ]))); setIncVtas(Object.fromEntries(allTyps.map(t => [t.id, t.incVta]))); };

  const [soldUnits, setSoldUnits] = useState(() => new Set(initialState?.soldUnitsAtk || []));
  const [capiIncs, setCapiIncs] = useState(() => initialState?.capiIncs || { A: 1, D: 1, C: 1.5, B: 2 });
  const toggleSold = (u) => setSoldUnits(p => { const n = new Set(p); n.has(u) ? n.delete(u) : n.add(u); return n; });
  const [soldPtk, setSoldPtk] = useState(() => new Set(initialState?.soldUnitsPtk || []));
  const [ptkIncs, setPtkIncs] = useState(() => initialState?.ptkIncs || { A: 0.5, B: 0.5, C: 0.5, D: 0.5 });
  const toggleSoldPtk = (u) => setSoldPtk(p => { const n = new Set(p); n.has(u) ? n.delete(u) : n.add(u); return n; });

  const [pubPricing, setPubPricing] = useState(() => {
    if (initialState?.pubPricing) return initialState.pubPricing;
    const m = {};
    ['atk', 'ptk'].forEach(p => {
      m[p] = {
        precioDesde: [p === 'atk' ? 4000000 : 4207678, ...Array(13).fill(null)],
        precioHasta: [p === 'atk' ? 5460170 : 5760000, ...Array(13).fill(null)],
        enganchePct: [10, ...Array(13).fill(null)],
        msi: [p === 'atk' ? 20 : 29, ...Array(13).fill(null)],
      };
    });
    return m;
  });
  const setPub = (proj, field, mi, val) => {
    const n = parseFloat(val);
    setPubPricing(p => { const c = { ...p, [proj]: { ...p[proj], [field]: [...p[proj][field]] } }; c[proj][field][mi] = isNaN(n) ? null : n; return c; });
  };

  const [mkt, setMktState] = useState(() => initialState?.mkt || {
    tasaCred: 14.5, saldoAtk: 188.3, saldoPtk: 419, atkMeses: 4, ptkMeses: 24,
    m2CentroAvg: 103000, m2SurAvg: 95000,
    tipoCambio: 17.2, tasaHipo: 11.5, inflacion: 4.2,
    atkAbsReal: [2, 3, 1, 0, 0, 0], ptkAbsReal: [4, 3, 2, 0, 0, 0], atkAbsMeta: 4.5, ptkAbsMeta: 3.7,
  });
  const setMkt = (f, v) => { const n = parseFloat(v); setMktState(p => ({ ...p, [f]: isNaN(n) ? v : n })); };
  const setMktArr = (f, i, v) => { const n = parseFloat(v); setMktState(p => { const a = [...p[f]]; a[i] = isNaN(n) ? 0 : n; return { ...p, [f]: a }; }); };

  const [plInputs, setPlInputs] = useState(() => initialState?.plInputs || {
    comAsesor: 4, comBroker: 6, pctBroker: 30, promoAvg: 2, mktMensual: 300000,
    pctEnganche: 10, pctConst: 15, pctEscrit: 75, mesesConst: 12,
  });

  useImperativeHandle(ref, () => ({
    getState: () => ({
      jalones, incVtas, capiIncs, ptkIncs, pubPricing, mkt, plInputs,
      soldUnitsAtk: [...soldUnits],
      soldUnitsPtk: [...soldPtk],
      priceSnapshot: Object.fromEntries(allTyps.map(t => {
        const j = jalones[t.id] / 100;
        const nMin = Math.round(t.baseMin * (1 + j));
        const nMax = Math.round(t.baseMax * (1 + j));
        return [t.id, Math.round(((nMin / t.m2) + (nMax / t.m2)) / 2)];
      })),
    }),
  }));
  const setPl = (f, v) => { const n = parseFloat(v); setPlInputs(p => ({ ...p, [f]: isNaN(n) ? v : n })); };

  // ── Computed ──────────────────────────────────────────────────────────────
  const typs = useMemo(() => allTyps.map(t => {
    const j = jalones[t.id] / 100, iv = incVtas[t.id] / 100;
    const nMin = Math.round(t.baseMin * (1 + j)), nMax = Math.round(t.baseMax * (1 + j));
    const bAvg = (t.baseMin + t.baseMax) / 2, nAvg = (nMin + nMax) / 2;
    const bRev = Math.round(bAvg * t.uds);
    const jRev = Math.round(nAvg * t.uds), jInc = jRev - bRev;
    let fRev = 0; for (let i = 0; i < t.uds; i++) fRev += nAvg * Math.pow(1 + iv, i); fRev = Math.round(fRev);
    const fInc = fRev - bRev, ivRev = fRev - jRev;
    const lastP = Math.round(nMax * Math.pow(1 + iv, t.uds - 1));
    return { ...t, j: jalones[t.id], iv: incVtas[t.id], nMin, nMax, bRev, jRev, jInc, fRev, fInc, ivRev, lastP, pm2Min: Math.round(nMin / t.m2), pm2Max: Math.round(nMax / t.m2) };
  }), [allTyps, jalones, incVtas]);

  const fin = useMemo(() => {
    const tm = mkt.tasaCred / 12 / 100;
    const cA = mkt.saldoAtk * tm, cP = mkt.saldoPtk * tm;
    const mD = mkt.atkAbsReal.filter(v => v > 0).length || 1;
    const aR = mkt.atkAbsReal.reduce((a, v) => a + v, 0) / mD;
    const pR = mkt.ptkAbsReal.reduce((a, v) => a + v, 0) / mD;
    const os = typs.find(t => t.id === 'atk-os'), lf = typs.find(t => t.id === 'ptk-a');
    const apm2 = os ? Math.round((os.pm2Min + os.pm2Max) / 2) : 0;
    const ppm2 = lf ? Math.round((lf.pm2Min + lf.pm2Max) / 2) : 0;
    return { cA, cP, cT: cA + cP, aR, pR, apm2, ppm2 };
  }, [mkt, typs]);

  const gapMatrix = useMemo(() => {
    const m = [];
    for (let i = 0; i < typs.length; i++) {
      const row = [];
      for (let j = 0; j < typs.length; j++) {
        if (i === j) { row.push(null); continue; }
        const a = typs[i], b = typs[j];
        const gapAvg = ((a.nMin + a.nMax) / 2) - ((b.nMin + b.nMax) / 2);
        const overlap = Math.max(0, Math.min(a.nMax, b.nMax) - Math.max(a.nMin, b.nMin));
        row.push({ gapAvg, overlap, cross: a.proj !== b.proj });
      }
      m.push(row);
    }
    return m;
  }, [typs]);

  // Diagnostics
  const dx = useMemo(() => {
    const C = [], F = [], M = [];
    const cross = [['atk-os', 'ptk-a', 'OS'], ['atk-1r', 'ptk-b', '1R'], ['atk-2r', 'ptk-c', '2R']];
    cross.forEach(([aId, pId, lbl]) => {
      const a = typs.find(t => t.id === aId), p = typs.find(t => t.id === pId); if (!a || !p) return;
      const gap = ((a.nMin + a.nMax) / 2) - ((p.nMin + p.nMax) / 2);
      const ol = Math.max(0, Math.min(a.nMax, p.nMax) - Math.max(a.nMin, p.nMin));
      if (gap > 0 && ol === 0) C.push({ ok: true, t: `${lbl}: ATK ${fmtK(gap)} arriba de PTK. Separacion limpia.` });
      else if (gap > 0) C.push({ ok: false, t: `${lbl}: ATK arriba pero traslape de ${fmtK(ol)}. El asesor tiene que justificar.` });
      else C.push({ ok: false, t: `${lbl}: PTK es ${fmtK(Math.abs(gap))} mas caro que ATK.` });
    });
    const aT = typs.filter(t => t.proj === 'ÁTIKO').sort((a, b) => a.nMin - b.nMin);
    for (let i = 0; i < aT.length - 1; i++) { const g = aT[i + 1].nMin - aT[i].nMax; if (g < 50000) C.push({ ok: false, t: `ATK ${aT[i].label} -> ${aT[i + 1].label}: solo ${fmtK(g)} de diferencia.` }); }
    if (fin.aR > 0) {
      if (fin.aR < mkt.atkAbsMeta) C.push({ ok: false, t: `ATK absorcion ${fin.aR.toFixed(1)} vs meta ${mkt.atkAbsMeta}. Vas ${((1 - fin.aR / mkt.atkAbsMeta) * 100).toFixed(0)}% abajo.` });
      else C.push({ ok: true, t: `ATK absorcion ${fin.aR.toFixed(1)} cumple meta ${mkt.atkAbsMeta}.` });
    }
    if (fin.pR > 0) {
      if (fin.pR < mkt.ptkAbsMeta) C.push({ ok: false, t: `PTK absorcion ${fin.pR.toFixed(1)} vs meta ${mkt.ptkAbsMeta}.` });
      else C.push({ ok: true, t: `PTK absorcion ${fin.pR.toFixed(1)} on track.` });
    }
    typs.forEach(t => { if (t.disp <= 1 && t.uds > 3) C.push({ ok: false, t: `${t.proj} ${t.label}: solo ${t.disp} disponible de ${t.uds}.` }); });

    const aRev = typs.filter(t => t.proj === 'ÁTIKO').reduce((a, t) => a + t.fRev, 0);
    const pRev = typs.filter(t => t.proj === 'PÓRTIKO').reduce((a, t) => a + t.fRev, 0);
    const aBase = typs.filter(t => t.proj === 'ÁTIKO').reduce((a, t) => a + t.bRev, 0);
    const aInc = aRev - aBase;
    F.push({ ok: aRev >= 208e6, t: `ATK revenue: ${fmtM(aRev)} (base ${fmtM(aBase)} + inc ${fmtM(aInc)}). ${aRev >= 208e6 ? 'Alcanza' : 'NO alcanza'} meta $208M.` });
    F.push({ ok: true, t: `PTK revenue: ${fmtM(pRev)}. Pendiente target formal.` });
    if (fin.cT > 0) {
      const mE = fin.aR > 0 ? Math.max(0, Math.ceil(17 / fin.aR) - mkt.atkMeses) : 0;
      const cE = fin.cA * mE;
      F.push({ ok: cE < aInc, t: `Credito puente: $${fin.cT.toFixed(1)}M/mes. ${mE > 0 ? `${mE} meses extra = $${cE.toFixed(1)}M.` : ''}` });
    }
    ['os', '1r', '2r'].forEach(cat => {
      const comps = COMP_DATA.filter(c => c.cat === cat); if (!comps.length) return;
      const avg = Math.round(comps.reduce((a, c) => a + c.pm2, 0) / comps.length);
      const my = typs.find(t => t.cat === cat && t.proj === 'ÁTIKO'); if (!my) return;
      const pm2 = Math.round((my.pm2Min + my.pm2Max) / 2), d = pm2 - avg;
      if (d < -5000) F.push({ ok: true, t: `ATK ${my.label}: $${pm2.toLocaleString()}/m2 vs comp $${avg.toLocaleString()}/m2. Espacio de ${fmtK(Math.abs(d))}/m2.` });
      else if (d > 5000) F.push({ ok: false, t: `ATK ${my.label}: $${pm2.toLocaleString()}/m2 ya ${fmtK(d)}/m2 arriba. Cuidado.` });
      else F.push({ ok: true, t: `ATK ${my.label}: $${pm2.toLocaleString()}/m2 en linea con comp.` });
    });

    const aOs = typs.find(t => t.id === 'atk-os'), pL = typs.find(t => t.id === 'ptk-a');
    if (aOs) {
      const pub = pubPricing.atk.precioDesde[0];
      if (pub && pub < aOs.nMin) M.push({ ok: false, t: `ATK publica desde ${fmtF(pub)} pero post-jalon arranca en ${fmtF(aOs.nMin)}.` });
      else if (pub) M.push({ ok: true, t: `ATK desde ${fmtF(pub)} consistente con inventario (${fmtF(aOs.nMin)}).` });
    }
    if (pL) {
      const pub = pubPricing.ptk.precioDesde[0];
      if (pub && pub < pL.nMin) M.push({ ok: false, t: `PTK publica desde ${fmtF(pub)} pero real arranca en ${fmtF(pL.nMin)}.` });
      else if (pub) M.push({ ok: true, t: `PTK desde ${fmtF(pub)} cuadra con inventario.` });
    }
    typs.forEach(t => { if (t.disp === 0 && t.uds > 0) M.push({ ok: false, t: `${t.proj} ${t.label}: 0 disponibles. Pausa o abre.` }); });
    const aMn = Math.min(...typs.filter(t => t.proj === 'ÁTIKO').map(t => t.nMin));
    const pMn = Math.min(...typs.filter(t => t.proj === 'PÓRTIKO').map(t => t.nMin));
    if (aMn > pMn) M.push({ ok: true, t: `ATK mas caro (${fmtF(aMn)}) que PTK (${fmtF(pMn)}). Narrativa clara.` });
    else M.push({ ok: false, t: `PTK mas caro (${fmtF(pMn)}) que ATK (${fmtF(aMn)}). Narrativa no cuadra.` });
    return { C, F, M };
  }, [typs, fin, mkt, pubPricing]);

  // CAPI model
  const capi = useMemo(() => {
    const pools = { A: [], D: [], C: [], B: [] }; atkUnits.forEach(u => pools[u.t]?.push(u));
    let tL = 0, tI = 0; const pr = {};
    Object.entries(pools).forEach(([type, units]) => {
      const r = capiIncs[type] / 100; let sc = 0;
      const proc = units.map(u => { const isSold = soldUnits.has(u.u); const p = Math.round(u.l * Math.pow(1 + r, sc)); if (isSold) sc++; return { ...u, pi: p, isSold }; });
      const l = units.reduce((a, u) => a + u.l, 0), wi = proc.reduce((a, u) => a + u.pi, 0);
      tL += l; tI += wi;
      pr[type] = { units: proc, lista: l, withInc: wi, inc: wi - l, soldN: proc.filter(u => u.isSold).length, total: units.length };
    });
    return { pools: pr, tL, tI, tInc: tI - tL, tSold: soldUnits.size };
  }, [atkUnits, soldUnits, capiIncs]);

  const capiPtk = useMemo(() => {
    const pools = { A: [], B: [], C: [], D: [] }; ptkUnits.forEach(u => pools[u.t]?.push(u));
    let tL = 0, tI = 0; const pr = {};
    Object.entries(pools).forEach(([type, units]) => {
      const r = (ptkIncs[type] || 0.5) / 100; let sc = 0;
      const proc = units.map(u => { const isSold = soldPtk.has(u.u); const p = Math.round(u.l * Math.pow(1 + r, sc)); if (isSold) sc++; return { ...u, pi: p, isSold }; });
      const l = units.reduce((a, u) => a + u.l, 0), wi = proc.reduce((a, u) => a + u.pi, 0);
      tL += l; tI += wi;
      pr[type] = { units: proc, lista: l, withInc: wi, inc: wi - l, soldN: proc.filter(u => u.isSold).length, total: units.length };
    });
    return { pools: pr, tL, tI, tInc: tI - tL, tSold: soldPtk.size };
  }, [ptkUnits, soldPtk, ptkIncs]);

  // P&L
  const pl = useMemo(() => {
    const atkBruto = typs.filter(t => t.proj === 'ÁTIKO').reduce((a, t) => a + t.fRev, 0);
    const ptkBruto = typs.filter(t => t.proj === 'PÓRTIKO').reduce((a, t) => a + t.fRev, 0);
    const totalBruto = atkBruto + ptkBruto;
    const comInt = (1 - plInputs.pctBroker / 100) * plInputs.comAsesor / 100;
    const comBrk = (plInputs.pctBroker / 100) * plInputs.comBroker / 100;
    const totalCom = totalBruto * (comInt + comBrk);
    const totalPromo = totalBruto * plInputs.promoAvg / 100;
    const totalMkt = plInputs.mktMensual * 24;
    const neto = totalBruto - totalCom - totalPromo - totalMkt;
    const atkNeto = atkBruto * (1 - comInt - comBrk - plInputs.promoAvg / 100);
    const ptkNeto = ptkBruto * (1 - comInt - comBrk - plInputs.promoAvg / 100);
    return { atkBruto, ptkBruto, totalBruto, totalCom, totalPromo, totalMkt, neto, atkNeto, ptkNeto, comPct: (comInt + comBrk) * 100 };
  }, [typs, plInputs]);

  // Cobranza
  const cobranza = useMemo(() => {
    const months = {};
    const addM = (key, amt) => { months[key] = (months[key] || 0) + amt; };
    const hoy = '2026-03';
    const allU = [...ptkUnits, ...atkUnits];
    allU.forEach(u => {
      const eng = u.l * plInputs.pctEnganche / 100;
      const cst = u.l * plInputs.pctConst / 100;
      const esc = u.l * plInputs.pctEscrit / 100;
      addM(hoy, eng);
      const mesesToEsc = u.e ? Math.max(1, Math.round((new Date(u.e + '-15') - new Date(2026, 2, 15)) / (1000 * 60 * 60 * 24 * 30))) : 6;
      const cstPerM = cst / Math.max(mesesToEsc - 1, 1);
      for (let i = 1; i < mesesToEsc; i++) {
        const d = new Date(2026, 2 + i, 1); const k = d.toISOString().slice(0, 7);
        addM(k, cstPerM);
      }
      if (u.e) addM(u.e, esc);
    });
    const sorted = Object.entries(months).sort((a, b) => a[0].localeCompare(b[0]));
    let accum = 0;
    return sorted.map(([m, v]) => { accum += v; return { m, v: Math.round(v), a: Math.round(accum) }; });
  }, [atkUnits, ptkUnits, plInputs]);

  // Gantt scale
  const allV = typs.flatMap(t => [t.nMin, t.nMax, t.lastP]);
  const gMin = Math.min(...allV) - 300000, gMax = Math.max(...allV) + 300000;
  const sc = v => ((v - gMin) / (gMax - gMin)) * 100;
  const ticks = []; for (let t = Math.ceil(gMin / 500000) * 500000; t <= gMax; t += 500000) ticks.push(t);
  const compByCat = (cat) => COMP_DATA.filter(c => c.cat === cat);

  const TABS = [
    { id: 'jalon', label: 'Jalon + Gantt', color: GOLD, dk: true },
    { id: 'capi', label: 'CAPI Modelo', color: ATK },
    { id: 'pnl', label: 'P&L + Cobranza', color: GREEN },
    { id: 'mercado', label: 'Inputs Mercado', color: '#3B82F6' },
    { id: 'historico', label: 'Historico', color: '#64748B' },
  ];

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-[1200px] mx-auto">
      {!forcedTab && <div className="mb-3">
        <h1 className="text-lg font-bold m-0" style={{ color: GOLD }}>PRECIOS DESDE — TRACKER INTERACTIVO</h1>
        <p className="text-[11px] text-[#94A3B8] mt-0.5">POP Investments · Comercial - Marketing - Finanzas · Datos CAPI en vivo</p>
      </div>}

      {/* Tab bar — hidden when controlled externally */}
      {!forcedTab && <div className="flex gap-0.5 bg-[#1E293B] rounded-lg p-[3px] flex-wrap mb-4">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="flex-1 py-2 px-2.5 border-none rounded-md cursor-pointer text-[11px] font-bold min-w-[80px]"
            style={{ background: tab === t.id ? (t.color || GOLD) : 'transparent', color: tab === t.id ? (t.dk ? '#0F172A' : '#fff') : '#94A3B8' }}>
            {t.label}
          </button>
        ))}
      </div>}

      {/* ═══ JALON + GANTT ═══ */}
      {tab === 'jalon' && <>
        {/* Inventory cards */}
        <div className="bg-[#1E293B] rounded-[10px] p-3.5 mb-3.5">
          <div className="text-[13px] font-bold text-[#CBD5E1] mb-2.5">INVENTARIO POR TIPOLOGIA</div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${typs.length},1fr)` }}>
            {typs.map(t => {
              const color = t.proj === 'ÁTIKO' ? ATK : PTK;
              const sold = t.totOrig - t.uds; const pctSold = t.totOrig ? sold / t.totOrig : 0;
              return <div key={t.id} className="bg-[#0F172A] rounded-lg p-2.5 text-center" style={{ borderTop: `3px solid ${color}` }}>
                <div className="text-[10px] font-bold" style={{ color }}>{t.label}</div>
                <div className="text-[8px] text-[#64748B]">{t.proj} · {t.m2}m2</div>
                <div className="my-1.5">
                  <div className="h-1.5 bg-[#334155] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pctSold * 100}%`, background: color }} />
                  </div>
                  <div className="text-[9px] font-bold mt-0.5" style={{ color }}>{sold}/{t.totOrig} vendidas ({(pctSold * 100).toFixed(0)}%)</div>
                </div>
                <div className="flex justify-center gap-1.5 my-1">
                  <div><div className="text-sm font-bold font-mono" style={{ color: GREEN }}>{t.disp}</div><div className="text-[7px] text-[#64748B]">disp</div></div>
                  <div><div className="text-sm font-bold font-mono text-[#94A3B8]">{t.bloq}</div><div className="text-[7px] text-[#64748B]">bloq</div></div>
                  <div><div className="text-sm font-bold font-mono text-[#CBD5E1]">{t.uds}</div><div className="text-[7px] text-[#64748B]">rem</div></div>
                </div>
                <div className="text-[9px] font-mono mt-1">
                  <div className="text-[#64748B]">Base: {fmtF(t.baseMin)}</div>
                  <div style={{ color: GOLD }}>Jalon: {fmtF(t.nMin)}</div>
                  <div className="text-[#60A5FA]">Ultima: {fmtF(t.lastP)}</div>
                </div>
                <div className="mt-1 text-[11px] font-bold font-mono" style={{ color: GREEN }}>{fmtM(t.fRev)}</div>
              </div>;
            })}
          </div>
        </div>

        {/* Jalon controls */}
        <div className="bg-[#1E293B] rounded-xl p-4 mb-3.5">
          <div className="flex justify-between items-center mb-3">
            <div>
              <div className="text-sm font-bold" style={{ color: GOLD }}>JALON + INC/VTA</div>
              <div className="text-[10px] text-[#64748B]">Rojo=jalon · Azul=inc por venta · El Gantt se actualiza en vivo</div>
            </div>
            <button onClick={resetJ} className="bg-[#334155] border-none rounded-[5px] py-1 px-3 text-[10px] text-[#94A3B8] cursor-pointer">Reset</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {['ÁTIKO', 'PÓRTIKO'].map(proj => {
              const pts = typs.filter(t => t.proj === proj); const color = proj === 'ÁTIKO' ? ATK : PTK;
              const pFull = pts.reduce((a, t) => a + t.fRev, 0), pBase = pts.reduce((a, t) => a + t.bRev, 0);
              return <div key={proj} className="bg-[#0F172A] rounded-[10px] p-3" style={{ border: `1px solid ${color}33` }}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[13px] font-bold" style={{ color }}>{proj}</span>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono" style={{ color: GOLD }}>{fmtM(pFull)}</div>
                    <div className="text-[9px]" style={{ color: GREEN }}>+{fmtM(pFull - pBase)} incremental</div>
                  </div>
                </div>
                {pts.map(t => <div key={t.id} className="mb-2 pb-2 border-b border-[#1E293B]">
                  <div className="text-[11px] font-bold mb-1" style={{ color }}>{t.label} <span className="font-normal text-[#64748B] text-[9px]">{t.disp}d/{t.bloq}b · {t.uds}u</span></div>
                  <div className="grid grid-cols-2 gap-2 mb-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[8px] w-[35px]" style={{ color }}>Jalon</span>
                      <input type="range" min="0" max="20" step="0.5" value={jalones[t.id]} onChange={e => setJ(t.id, e.target.value)} className="flex-1" style={{ accentColor: color }} />
                      <input type="number" min="0" max="20" step="0.5" value={jalones[t.id]} onChange={e => setJ(t.id, e.target.value)}
                        className="w-12 bg-[#1E293B] rounded text-xs font-bold font-mono p-0.5 text-center" style={{ border: `1px solid ${color}55`, color }} />
                      <span className="text-[8px] text-[#64748B]">%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[8px] text-[#60A5FA] w-[35px]">Inc/V</span>
                      <input type="range" min="0" max="3" step="0.1" value={incVtas[t.id]} onChange={e => setIV(t.id, e.target.value)} className="flex-1" style={{ accentColor: '#60A5FA' }} />
                      <input type="number" min="0" max="5" step="0.1" value={incVtas[t.id]} onChange={e => setIV(t.id, e.target.value)}
                        className="w-12 bg-[#1E293B] rounded text-xs font-bold font-mono p-0.5 text-center border-[#60A5FA55] text-[#60A5FA]" style={{ border: '1px solid #60A5FA55' }} />
                      <span className="text-[8px] text-[#64748B]">%</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 text-[9px] font-mono flex-wrap">
                    <span className="text-[#64748B]">Base:{fmtF(t.baseMin)}</span>
                    <span style={{ color: GOLD }}>Jalon:{fmtF(t.nMin)}</span>
                    <span className="text-[#60A5FA]">Ultima:{fmtF(t.lastP)}</span>
                    <span className="font-bold" style={{ color: GREEN }}>Rev:{fmtM(t.fRev)}</span>
                  </div>
                </div>)}
              </div>;
            })}
          </div>
          {/* Totals */}
          <div className="mt-2.5 bg-[#0F172A] rounded-lg py-2 px-3 flex justify-between items-center flex-wrap gap-2">
            {[{ l: 'ATK', v: fmtM(typs.filter(t => t.proj === 'ÁTIKO').reduce((a, t) => a + t.fRev, 0)), c: ATK },
            { l: 'PTK', v: fmtM(typs.filter(t => t.proj === 'PÓRTIKO').reduce((a, t) => a + t.fRev, 0)), c: PTK },
            { l: 'Total', v: fmtM(typs.reduce((a, t) => a + t.fRev, 0)), c: GOLD },
            { l: '+Incremental', v: `+${fmtM(typs.reduce((a, t) => a + t.fInc, 0))}`, c: GREEN },
            { l: 'Costo/mes', v: `$${fin.cT.toFixed(1)}M`, c: RED },
            ].map((k, i) => <div key={i} className="text-center"><div className="text-[8px] text-[#64748B]">{k.l}</div><div className="text-sm font-bold font-mono" style={{ color: k.c }}>{k.v}</div></div>)}
          </div>
        </div>

        {/* GANTT */}
        <div className="bg-[#1E293B] rounded-xl relative overflow-hidden mb-3.5" style={{ padding: '14px 14px 40px 150px' }}>
          <div className="text-xs font-bold mb-2.5" style={{ marginLeft: -136 }}>ESCALERA DE PRECIOS</div>
          {ticks.map(t => <div key={t} className="absolute" style={{ left: `calc(150px + ${sc(t) * 0.82}%)`, top: 36, bottom: 0, width: 1, background: '#334155', zIndex: 0 }} />)}
          <div className="absolute bottom-2 left-[150px] right-3.5">
            {ticks.map(t => <div key={t} className="absolute text-[9px] text-[#64748B] font-mono -translate-x-1/2" style={{ left: `${sc(t) * 0.82}%` }}>{fmtM(t)}</div>)}
          </div>
          {typs.map(d => {
            const isA = d.proj === 'ÁTIKO', bc = isA ? ATK : PTK;
            const bL = sc(d.baseMin) * 0.82, bW = Math.max((sc(d.baseMax) - sc(d.baseMin)) * 0.82, 0.5);
            const nL = sc(d.nMin) * 0.82, nW = Math.max((sc(d.nMax) - sc(d.nMin)) * 0.82, 0.5);
            const hasJ = d.j > 0, hasIV = d.iv > 0 && d.lastP > d.nMax;
            const ivL = sc(d.nMax) * 0.82, ivW = hasIV ? Math.max((sc(d.lastP) - sc(d.nMax)) * 0.82, 0.3) : 0;
            return <div key={d.id} className="relative mb-0.5" style={{ height: 52, zIndex: 1 }}>
              <div className="absolute text-right" style={{ left: -142, top: 6, width: 134 }}>
                <div className="text-[11px] font-bold" style={{ color: bc }}>{d.label}</div>
                <div className="text-[8px] text-[#64748B]">
                  <span className="px-1 rounded-[3px] font-semibold" style={{ background: isA ? '#FEE2E2' : '#EDE9FE', color: bc }}>{d.proj}</span>
                  {' '}<span style={{ color: GREEN }}>{d.disp}d</span>/{d.bloq}b
                </div>
              </div>
              {hasJ && <div className="absolute rounded-[3px]" style={{ left: `${bL}%`, top: 8, width: `${bW}%`, height: 8, background: `${bc}33`, border: `1px dashed ${bc}44` }} />}
              <div className="absolute flex items-center pl-1.5" style={{ left: `${nL}%`, top: hasJ ? 20 : 8, width: `${nW}%`, height: hasJ ? 24 : 32, background: bc, borderRadius: hasIV ? '5px 0 0 5px' : 5 }}>
                <span className="text-[8px] font-semibold text-white font-mono whitespace-nowrap">{fmtM(d.nMin)}</span>
              </div>
              {hasIV && <div className="absolute flex items-center justify-end pr-1" style={{ left: `${ivL}%`, top: hasJ ? 20 : 8, width: `${ivW}%`, height: hasJ ? 24 : 32, background: `repeating-linear-gradient(135deg,${bc}BB,${bc}BB 3px,${bc}55 3px,${bc}55 6px)`, borderRadius: '0 5px 5px 0' }}>
                <span className="text-[8px] font-bold text-white font-mono whitespace-nowrap" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.7)' }}>{fmtM(d.lastP)}</span>
              </div>}
              {(hasJ || d.iv > 0) && <div className="absolute text-[8px] font-bold font-mono whitespace-nowrap" style={{ left: `${nL + nW + ivW + 0.3}%`, top: hasJ ? 22 : 12, color: '#FCD34D' }}>
                {hasJ ? `+${d.j}%` : ''}{d.iv > 0 ? ` ${d.iv}%/v` : ''}
              </div>}
            </div>;
          })}
        </div>

        {/* Diagnostics */}
        <div className="bg-[#1E293B] rounded-[10px] p-3.5 mb-3.5">
          <div className="text-[13px] font-bold mb-3" style={{ color: GOLD }}>DIAGNOSTICO EN VIVO — Se actualiza con cada slider</div>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { title: 'COMERCIAL', sub: '¿Mis precios venden?', items: dx.C, accent: ATK },
              { title: 'FINANZAS', sub: '¿El incremental justifica?', items: dx.F, accent: GOLD },
              { title: 'MARKETING', sub: '¿La narrativa cuadra?', items: dx.M, accent: '#A78BFA' },
            ].map(({ title, sub, items, accent }) =>
              <div key={title} className="bg-[#0F172A] rounded-[10px] p-3" style={{ borderTop: `3px solid ${accent}` }}>
                <div className="flex items-center gap-1.5 mb-1">
                  <div><div className="text-xs font-bold" style={{ color: accent }}>{title}</div><div className="text-[9px] text-[#64748B]">{sub}</div></div>
                  <div className="ml-auto flex gap-1">
                    <span className="text-[10px] font-bold" style={{ color: GREEN }}>{items.filter(i => i.ok).length}ok</span>
                    <span className="text-[10px] font-bold" style={{ color: RED }}>{items.filter(i => !i.ok).length}!</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 mt-2">
                  {items.map((c, i) =>
                    <div key={i} className="flex gap-1.5 rounded-[5px] py-1.5 px-2" style={{ background: c.ok ? '#10B98108' : '#EF444408', borderLeft: `2px solid ${c.ok ? GREEN : RED}` }}>
                      <span className="text-[11px] shrink-0">{c.ok ? '✓' : '⚠'}</span>
                      <span className="text-[10px] leading-snug" style={{ color: c.ok ? '#CBD5E1' : '#FCA5A5' }}>{c.t}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Gap Matrix */}
        <div className="bg-[#1E293B] rounded-[10px] p-3.5">
          <div className="text-xs font-bold text-[#A78BFA] mb-1">MATRIZ DE GAPS</div>
          <div className="text-[9px] text-[#64748B] mb-2.5">Fila menos columna. Verde = fila mas cara. Rojo = traslape.</div>
          <div className="overflow-x-auto">
            <table className="border-collapse text-[9px] w-full">
              <thead><tr>
                <th className="p-1 min-w-[90px]"></th>
                {typs.map(t => <th key={t.id} className="p-1 text-center font-bold text-[9px] min-w-[75px] whitespace-nowrap" style={{ color: t.proj === 'ÁTIKO' ? ATK : PTK }}>{t.label}<div className="text-[7px] font-normal text-[#64748B]">{t.proj}</div></th>)}
              </tr></thead>
              <tbody>
                {typs.map((t, i) => <tr key={t.id}>
                  <td className="p-1 font-bold text-[9px] whitespace-nowrap" style={{ color: t.proj === 'ÁTIKO' ? ATK : PTK }}>{t.label}<div className="text-[7px] font-normal text-[#64748B]">{t.proj}</div></td>
                  {gapMatrix[i].map((cell, j) => {
                    if (!cell) return <td key={j} className="p-0.5 text-center bg-[#1E293B]"><div className="w-4 h-4 rounded-[3px] bg-[#334155] mx-auto" /></td>;
                    const absGap = Math.abs(cell.gapAvg);
                    const intensity = Math.min(absGap / 1500000, 1);
                    const isPos = cell.gapAvg > 0;
                    const bg = isPos ? `rgba(16,185,129,${0.1 + intensity * 0.5})` : `rgba(239,68,68,${0.1 + intensity * 0.5})`;
                    return <td key={j} className="p-0.5 text-center">
                      <div className="rounded p-1" style={{ background: bg, border: cell.overlap > 0 ? '1px solid #EF4444' : '1px solid transparent' }}>
                        <div className="text-[10px] font-bold font-mono" style={{ color: isPos ? GREEN : RED }}>{cell.gapAvg > 0 ? '+' : ''}{fmtK(cell.gapAvg)}</div>
                        {cell.overlap > 0 && <div className="text-[7px] text-[#FCA5A5]">traslape</div>}
                      </div>
                    </td>;
                  })}
                </tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </>}

      {/* ═══ CAPI MODELO ═══ */}
      {tab === 'capi' && <>
        <div className="flex gap-1 mb-3.5">
          {[{ id: 'atk', label: `ATIKO — ${atkUnits.length} unidades`, color: ATK, data: capi }, { id: 'ptk', label: `PORTIKO — ${ptkUnits.length} unidades`, color: PTK, data: capiPtk }].map(t =>
            <button key={t.id} onClick={() => setCapiTab(t.id)}
              className="flex-1 py-2.5 px-3.5 border-none rounded-lg cursor-pointer text-xs font-bold flex justify-between items-center"
              style={{ background: capiTab === t.id ? t.color : '#1E293B', color: capiTab === t.id ? '#fff' : '#94A3B8' }}>
              <span>{t.label}</span>
              <span className="font-mono text-[11px] opacity-80">Lista {fmtM(t.data.tL)} → Inc {fmtM(t.data.tI)}</span>
            </button>
          )}
        </div>

        {capiTab === 'atk' && <>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[{ l: 'Lista', v: fmtM(capi.tL), c: '#94A3B8' }, { l: 'Con Inc', v: fmtM(capi.tI), c: GOLD }, { l: 'Delta', v: `+${fmtM(capi.tInc)}`, c: GREEN }, { l: 'Vendidas', v: `${capi.tSold}/${atkUnits.length}`, c: ATK }].map((k, i) =>
              <div key={i} className="bg-[#1E293B] rounded-lg p-2 text-center"><div className="text-[8px] text-[#64748B]">{k.l}</div><div className="text-[15px] font-bold font-mono" style={{ color: k.c }}>{k.v}</div></div>
            )}
          </div>
          <div className="bg-[#1E293B] rounded-lg p-2.5 mb-2.5">
            <div className="flex gap-3 flex-wrap items-center">
              {Object.entries(POOL_CFG).map(([t, cfg]) =>
                <div key={t} className="flex items-center gap-1 text-[10px]">
                  <div className="w-2 h-2 rounded-sm" style={{ background: cfg.c }} /><span className="text-[#CBD5E1]">{cfg.l}</span>
                  <input type="number" min="0" max="5" step="0.1" value={capiIncs[t]} onChange={e => setCapiIncs(p => ({ ...p, [t]: parseFloat(e.target.value) || 0 }))}
                    className="w-12 bg-[#0F172A] rounded-[3px] text-[11px] font-bold font-mono p-0.5 text-center" style={{ border: `1px solid ${cfg.c}55`, color: cfg.c }} />%
                </div>)}
              <button onClick={() => setSoldUnits(new Set())} className="bg-[#334155] border-none rounded py-1 px-2.5 text-[9px] text-[#94A3B8] cursor-pointer ml-auto">Reset</button>
            </div>
          </div>
          {ATK_POOLS.map((pool, pi) => {
            const units = pool.types.flatMap(t => capi.pools[t]?.units || []); const cfg = POOL_CFG[pool.types[0]];
            const lista = pool.types.reduce((a, t) => a + (capi.pools[t]?.lista || 0), 0);
            const wi = pool.types.reduce((a, t) => a + (capi.pools[t]?.withInc || 0), 0);
            return <div key={pi} className="bg-[#1E293B] rounded-[10px] mb-2 overflow-hidden">
              <div className="py-1.5 px-3 flex justify-between" style={{ background: cfg.c + '22', borderLeft: `4px solid ${cfg.c}` }}>
                <span className="text-[11px] font-bold" style={{ color: cfg.c }}>{pool.label} <span className="text-[#64748B] font-normal text-[9px]">{units.length}u</span></span>
                <div className="flex gap-2 text-[9px] font-mono"><span className="text-[#94A3B8]">{fmtM(lista)}</span><span style={{ color: GOLD }}>{fmtM(wi)}</span><span style={{ color: GREEN }}>+{fmtM(wi - lista)}</span></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[9px]">
                  <thead><tr className="bg-[#0F172A]">
                    {['', 'Ud', 'T', 'P', 'm2', '', 'Lista', 'Con Inc', 'Delta'].map((h, i) => <th key={i} className="p-[3px] text-[#64748B] font-semibold" style={{ textAlign: i < 5 ? 'left' : 'center' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>{units.map((u, ui) => {
                    const d = u.pi - u.l;
                    return <tr key={u.u} onClick={() => toggleSold(u.u)} className="cursor-pointer" style={{ borderBottom: '1px solid #1E293B', background: u.isSold ? '#10B98112' : ui % 2 === 0 ? '#1A2332' : 'transparent', opacity: u.isSold ? 0.5 : 1 }}>
                      <td className="py-1 px-1.5"><div className="w-3.5 h-3.5 rounded-[3px] flex items-center justify-center text-[8px] text-white" style={{ border: `2px solid ${u.isSold ? GREEN : '#475569'}`, background: u.isSold ? GREEN : 'transparent' }}>{u.isSold ? '✓' : ''}</div></td>
                      <td className="p-[3px] font-bold" style={{ color: cfg.c }}>{u.u}</td>
                      <td className="p-[3px]"><span className="px-[3px] rounded-sm text-[8px] font-semibold" style={{ background: cfg.c + '33', color: cfg.c }}>{u.t}</span></td>
                      <td className="p-[3px] text-[#94A3B8] text-[8px]">P{u.p}</td>
                      <td className="p-[3px] font-mono text-[8px]">{u.m2}</td>
                      <td className="p-[3px] text-center"><span className="text-[7px] font-semibold px-1 rounded-[3px]" style={{ color: u.isSold ? '#10B981' : u.s === 'D' ? '#F8FAFC' : '#3B82F6', background: u.isSold ? '#10B98122' : u.s === 'D' ? '#F8FAFC22' : '#3B82F622' }}>{u.isSold ? 'VEND' : u.s === 'D' ? 'DISP' : 'BLOQ'}</span></td>
                      <td className="p-[3px] text-center font-mono text-[#94A3B8]" style={{ textDecoration: u.isSold ? 'line-through' : 'none' }}>{fmtF(u.l)}</td>
                      <td className="p-[3px] text-center font-mono font-bold" style={{ color: GOLD }}>{fmtF(u.pi)}</td>
                      <td className="p-[3px] text-center font-mono font-semibold" style={{ color: d > 0 ? GREEN : '#64748B' }}>{d > 0 ? `+${fmtK(d)}` : '—'}</td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            </div>;
          })}
        </>}

        {capiTab === 'ptk' && <>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[{ l: 'Lista PTK', v: fmtM(capiPtk.tL), c: '#94A3B8' }, { l: 'Con Inc', v: fmtM(capiPtk.tI), c: GOLD }, { l: 'Delta', v: `+${fmtM(capiPtk.tInc)}`, c: GREEN }, { l: 'Vendidas', v: `${capiPtk.tSold}/${ptkUnits.length}`, c: PTK }].map((k, i) =>
              <div key={i} className="bg-[#1E293B] rounded-lg p-2 text-center"><div className="text-[8px] text-[#64748B]">{k.l}</div><div className="text-[15px] font-bold font-mono" style={{ color: k.c }}>{k.v}</div></div>
            )}
          </div>
          <div className="bg-[#1E293B] rounded-lg p-2.5 mb-2.5">
            <div className="flex gap-3 flex-wrap items-center">
              {Object.entries(PTK_POOL).map(([t, cfg]) =>
                <div key={t} className="flex items-center gap-1 text-[10px]">
                  <div className="w-2 h-2 rounded-sm" style={{ background: cfg.c }} /><span className="text-[#CBD5E1]">{cfg.l}</span>
                  <input type="number" min="0" max="5" step="0.1" value={ptkIncs[t]} onChange={e => setPtkIncs(p => ({ ...p, [t]: parseFloat(e.target.value) || 0 }))}
                    className="w-12 bg-[#0F172A] rounded-[3px] text-[11px] font-bold font-mono p-0.5 text-center" style={{ border: `1px solid ${cfg.c}55`, color: cfg.c }} />%
                </div>)}
              <button onClick={() => setSoldPtk(new Set())} className="bg-[#334155] border-none rounded py-1 px-2.5 text-[9px] text-[#94A3B8] cursor-pointer ml-auto">Reset</button>
            </div>
          </div>
          {PTK_POOLS.map((pool, pi) => {
            const units = pool.types.flatMap(t => capiPtk.pools[t]?.units || []);
            const lista = pool.types.reduce((a, t) => a + (capiPtk.pools[t]?.lista || 0), 0);
            const wi = pool.types.reduce((a, t) => a + (capiPtk.pools[t]?.withInc || 0), 0);
            return <div key={pi} className="bg-[#1E293B] rounded-[10px] mb-2 overflow-hidden">
              <div className="py-1.5 px-3 flex justify-between" style={{ background: pool.cfg.c + '22', borderLeft: `4px solid ${pool.cfg.c}` }}>
                <span className="text-[11px] font-bold" style={{ color: pool.cfg.c }}>{pool.label} <span className="text-[#64748B] font-normal text-[9px]">{units.length}u</span></span>
                <div className="flex gap-2 text-[9px] font-mono"><span className="text-[#94A3B8]">{fmtM(lista)}</span><span style={{ color: GOLD }}>{fmtM(wi)}</span><span style={{ color: GREEN }}>+{fmtM(wi - lista)}</span></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[9px]">
                  <thead><tr className="bg-[#0F172A]">
                    {['', 'Ud', 'T', 'P', 'm2', 'Esc', '', 'Lista', 'Con Inc', 'Delta'].map((h, i) => <th key={i} className="p-[3px] text-[#64748B] font-semibold" style={{ textAlign: i < 6 ? 'left' : 'center' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>{units.map((u, ui) => {
                    const d = u.pi - u.l;
                    return <tr key={u.u} onClick={() => toggleSoldPtk(u.u)} className="cursor-pointer" style={{ borderBottom: '1px solid #1E293B', background: u.isSold ? '#10B98112' : ui % 2 === 0 ? '#1A2332' : 'transparent', opacity: u.isSold ? 0.5 : 1 }}>
                      <td className="py-1 px-1.5"><div className="w-3.5 h-3.5 rounded-[3px] flex items-center justify-center text-[8px] text-white" style={{ border: `2px solid ${u.isSold ? GREEN : '#475569'}`, background: u.isSold ? GREEN : 'transparent' }}>{u.isSold ? '✓' : ''}</div></td>
                      <td className="p-[3px] font-bold" style={{ color: pool.cfg.c }}>{u.u}</td>
                      <td className="p-[3px]"><span className="px-[3px] rounded-sm text-[8px] font-semibold" style={{ background: pool.cfg.c + '33', color: pool.cfg.c }}>{u.t}</span></td>
                      <td className="p-[3px] text-[#94A3B8] text-[8px]">P{u.p}</td>
                      <td className="p-[3px] font-mono text-[8px]">{u.m2}</td>
                      <td className="p-[3px] text-[#475569] text-[7px]">{u.e}</td>
                      <td className="p-[3px] text-center"><span className="text-[7px] font-semibold px-1 rounded-[3px]" style={{ color: u.isSold ? '#10B981' : u.s === 'D' ? '#F8FAFC' : '#3B82F6', background: u.isSold ? '#10B98122' : u.s === 'D' ? '#F8FAFC22' : '#3B82F622' }}>{u.isSold ? 'VEND' : u.s === 'D' ? 'DISP' : 'BLOQ'}</span></td>
                      <td className="p-[3px] text-center font-mono text-[#94A3B8]" style={{ textDecoration: u.isSold ? 'line-through' : 'none' }}>{fmtF(u.l)}</td>
                      <td className="p-[3px] text-center font-mono font-bold" style={{ color: GOLD }}>{fmtF(u.pi)}</td>
                      <td className="p-[3px] text-center font-mono font-semibold" style={{ color: d > 0 ? GREEN : '#64748B' }}>{d > 0 ? `+${fmtK(d)}` : '—'}</td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            </div>;
          })}
        </>}
      </>}

      {/* ═══ P&L + COBRANZA ═══ */}
      {tab === 'pnl' && <>
        <div className="grid grid-cols-2 gap-3.5 mb-4">
          <div className="bg-[#1E293B] rounded-xl p-4">
            <div className="text-sm font-bold mb-3" style={{ color: GREEN }}>ESTRUCTURA DE COSTOS</div>
            {[
              { l: 'Comision asesor interno (%)', f: 'comAsesor', s: '%' },
              { l: 'Comision broker (%)', f: 'comBroker', s: '%' },
              { l: '% ventas por broker', f: 'pctBroker', s: '%' },
              { l: 'Descuento/promo promedio (%)', f: 'promoAvg', s: '%' },
              { l: 'Gasto marketing mensual', f: 'mktMensual', s: 'MDP' },
            ].map(({ l, f, s }) =>
              <div key={f} className="flex justify-between items-center mb-2">
                <span className="text-[11px] text-[#CBD5E1]">{l}</span>
                <div className="flex items-center gap-1">
                  <input type="number" step={f === 'mktMensual' ? 50000 : 0.5} value={plInputs[f]} onChange={e => setPl(f, e.target.value)}
                    className="w-20 bg-[#0F172A] border border-[#475569] rounded text-[13px] font-bold font-mono py-1 px-1.5 text-right" style={{ color: GOLD }} />
                  <span className="text-[9px] text-[#64748B] w-[30px]">{s}</span>
                </div>
              </div>
            )}
            <div className="border-t border-[#334155] mt-3 pt-3">
              <div className="text-[11px] font-bold text-[#94A3B8] mb-2">ESQUEMA DE PAGO</div>
              {[{ l: 'Enganche', f: 'pctEnganche', s: '%' }, { l: 'Construccion', f: 'pctConst', s: '%' }, { l: 'Escrituracion', f: 'pctEscrit', s: '%' }, { l: 'Meses construccion', f: 'mesesConst', s: 'm' }].map(({ l, f, s }) =>
                <div key={f} className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] text-[#94A3B8]">{l}</span>
                  <div className="flex items-center gap-1">
                    <input type="number" step="1" value={plInputs[f]} onChange={e => setPl(f, e.target.value)}
                      className="w-[60px] bg-[#0F172A] border border-[#475569] rounded text-xs font-bold font-mono py-[3px] px-1.5 text-right text-[#60A5FA]" />
                    <span className="text-[9px] text-[#64748B] w-5">{s}</span>
                  </div>
                </div>
              )}
              <div className="text-[9px] mt-1" style={{ color: plInputs.pctEnganche + plInputs.pctConst + plInputs.pctEscrit === 100 ? GREEN : RED }}>
                Total: {plInputs.pctEnganche + plInputs.pctConst + plInputs.pctEscrit}% {plInputs.pctEnganche + plInputs.pctConst + plInputs.pctEscrit === 100 ? '✓' : '⚠ debe sumar 100%'}
              </div>
            </div>
          </div>

          <div className="bg-[#1E293B] rounded-xl p-4">
            <div className="text-sm font-bold mb-3" style={{ color: GOLD }}>P&L COMERCIAL — Waterfall</div>
            {[
              { l: 'Revenue Bruto', v: pl.totalBruto, c: GOLD, bold: true },
              { l: '  ATIKO bruto', v: pl.atkBruto, c: ATK, indent: true },
              { l: '  PORTIKO bruto', v: pl.ptkBruto, c: PTK, indent: true },
              { l: `- Comisiones (${pl.comPct.toFixed(1)}%)`, v: -pl.totalCom, c: RED },
              { l: `- Promos (${plInputs.promoAvg}%)`, v: -pl.totalPromo, c: RED },
              { l: '- Marketing (24m)', v: -pl.totalMkt, c: RED },
              { l: '= Revenue Neto', v: pl.neto, c: GREEN, bold: true },
            ].map((r, i) =>
              <div key={i} className="flex justify-between items-center py-1.5 px-2" style={{ background: r.bold ? '#0F172A' : 'transparent', borderRadius: r.bold ? 6 : 0, marginLeft: r.indent ? 16 : 0, marginBottom: r.bold ? 4 : 0 }}>
                <span style={{ fontSize: r.bold ? 12 : 10, fontWeight: r.bold ? 700 : 400, color: r.indent ? '#64748B' : '#CBD5E1' }}>{r.l}</span>
                <span className="font-bold font-mono" style={{ fontSize: r.bold ? 16 : 12, color: r.c }}>{r.v < 0 ? '-' : ''}${(Math.abs(r.v) / 1e6).toFixed(1)}M</span>
              </div>
            )}
            <div className="mt-3 h-6 flex rounded-md overflow-hidden">
              <div className="flex items-center justify-center text-[9px] text-white font-bold" style={{ width: `${(pl.neto / pl.totalBruto) * 100}%`, background: GREEN }}>Neto {((pl.neto / pl.totalBruto) * 100).toFixed(0)}%</div>
              <div className="flex items-center justify-center text-[8px] text-white" style={{ width: `${(pl.totalCom / pl.totalBruto) * 100}%`, background: '#DC2626' }}>Com</div>
              <div className="flex items-center justify-center text-[8px] text-[#0F172A]" style={{ width: `${(pl.totalPromo / pl.totalBruto) * 100}%`, background: GOLD }}>Promo</div>
              <div className="flex items-center justify-center text-[8px] text-white" style={{ width: `${(pl.totalMkt / pl.totalBruto) * 100}%`, background: '#64748B' }}>Mkt</div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[{ l: 'ATK Neto', v: fmtM(pl.atkNeto), c: ATK }, { l: 'PTK Neto', v: fmtM(pl.ptkNeto), c: PTK }].map((k, i) =>
                <div key={i} className="bg-[#0F172A] rounded-lg p-2.5 text-center" style={{ borderTop: `3px solid ${k.c}` }}>
                  <div className="text-[9px] text-[#64748B]">{k.l}</div>
                  <div className="text-lg font-bold font-mono" style={{ color: k.c }}>{k.v}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cobranza */}
        <div className="bg-[#1E293B] rounded-xl p-4">
          <div className="text-sm font-bold text-[#60A5FA] mb-1">FLUJO DE COBRANZA</div>
          <div className="text-[10px] text-[#64748B] mb-3">Esquema {plInputs.pctEnganche}-{plInputs.pctConst}-{plInputs.pctEscrit} y fechas de escrituracion estimadas.</div>
          <div className="overflow-x-auto">
            <div className="flex items-end gap-0.5" style={{ height: 180, minWidth: Math.max(cobranza.length * 40, 600), padding: '0 0 24px' }}>
              {cobranza.map((d, i) => {
                const maxV = Math.max(...cobranza.map(x => x.v));
                const h = maxV > 0 ? (d.v / maxV) * 140 : 0;
                const isEsc = d.m >= '2027-06';
                return <div key={i} className="flex flex-col items-center flex-1" style={{ minWidth: 36 }}>
                  <div className="text-[8px] font-bold font-mono mb-0.5" style={{ color: GOLD }}>{d.v > 1e6 ? fmtM(d.v) : d.v > 0 ? fmtK(d.v) : ''}</div>
                  <div className="w-4/5 rounded-t-[3px]" style={{ height: Math.max(h, 1), background: isEsc ? GOLD : '#60A5FA', opacity: d.v > 0 ? 1 : 0.2 }} />
                  <div className="text-[7px] text-[#64748B] mt-1 whitespace-nowrap" style={{ transform: 'rotate(-45deg)', transformOrigin: 'top left' }}>{d.m}</div>
                </div>;
              })}
            </div>
          </div>
          <div className="mt-4 bg-[#0F172A] rounded-lg p-3">
            <div className="text-[11px] font-bold text-[#94A3B8] mb-2">ACUMULADO POR ANO</div>
            <div className="flex gap-3">
              {['2026', '2027', '2028', '2029'].map(yr => {
                const total = cobranza.filter(d => d.m.startsWith(yr)).reduce((a, d) => a + d.v, 0);
                if (total === 0) return null;
                return <div key={yr} className="flex-1 bg-[#1E293B] rounded-md p-2 text-center">
                  <div className="text-[10px] text-[#64748B]">{yr}</div>
                  <div className="text-base font-bold font-mono" style={{ color: yr === '2026' ? '#60A5FA' : yr === '2027' ? GREEN : GOLD }}>{fmtM(total)}</div>
                </div>;
              })}
            </div>
          </div>
        </div>
      </>}

      {/* ═══ INPUTS MERCADO ═══ */}
      {tab === 'mercado' && <>
        <p className="text-[11px] text-[#64748B] mb-3">Datos del Estudio de Mercado + costo financiero.{!edmOn && ' (EDM desactivado — solo se muestran inputs financieros)'}</p>
        <div className="grid grid-cols-2 gap-3.5 mb-3.5">
          {edmOn && <div className="bg-[#1E293B] rounded-[10px] p-3.5">
            <div className="text-[13px] font-bold text-[#3B82F6] mb-2.5">COMPETENCIA $/m2 (del EDM)</div>
            {['os', '1r', '2r'].map(cat => {
              const comps = compByCat(cat); const catLabel = cat === 'os' ? 'Open Space / Loft' : cat === '1r' ? '1 Recamara' : '2 Recamaras';
              const myA = typs.find(t => t.cat === cat && t.proj === 'ÁTIKO');
              const myP = typs.find(t => t.cat === cat && t.proj === 'PÓRTIKO');
              const avgPm2 = comps.length ? Math.round(comps.reduce((a, c) => a + c.pm2, 0) / comps.length) : 0;
              return <div key={cat} className="mb-3.5">
                <div className="text-[11px] font-bold text-[#A78BFA] mb-1.5">{catLabel} — Prom: <span style={{ color: GOLD }}>${avgPm2.toLocaleString()}/m2</span></div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[9px]">
                    <thead><tr className="border-b border-[#334155]">
                      {['Proyecto', 'm2', 'Precio', '$/m2', 'Entrega'].map((h, i) => <th key={i} className="py-[3px] px-1 text-[#64748B] font-semibold" style={{ textAlign: i > 1 ? 'right' : 'left' }}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {myA && <tr style={{ background: ATK + '11' }}><td className="py-[3px] px-1 font-bold" style={{ color: ATK }}>{myA.label}</td><td className="p-[3px] text-[#94A3B8]">{myA.m2}</td><td className="p-[3px] text-right font-mono" style={{ color: ATK }}>{fmtF(myA.nMin)}</td><td className="p-[3px] text-right font-mono font-bold" style={{ color: ATK }}>${myA.pm2Min.toLocaleString()}</td><td className="p-[3px] text-right text-[#64748B]">—</td></tr>}
                      {myP && <tr style={{ background: PTK + '11' }}><td className="py-[3px] px-1 font-bold" style={{ color: PTK }}>{myP.label}</td><td className="p-[3px] text-[#94A3B8]">{myP.m2}</td><td className="p-[3px] text-right font-mono" style={{ color: PTK }}>{fmtF(myP.nMin)}</td><td className="p-[3px] text-right font-mono font-bold" style={{ color: PTK }}>${myP.pm2Min.toLocaleString()}</td><td className="p-[3px] text-right text-[#64748B]">—</td></tr>}
                      {comps.map((c, i) => <tr key={i} className="border-t border-[#1E293B]"><td className="py-[3px] px-1 text-[#CBD5E1]">{c.name}</td><td className="p-[3px] text-[#94A3B8]">{c.m2}</td><td className="p-[3px] text-right font-mono">{fmtF(c.price)}</td><td className="p-[3px] text-right font-mono">${c.pm2.toLocaleString()}</td><td className="p-[3px] text-right text-[#64748B]">{c.entrega}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>;
            })}
          </div>}
          <div>
            <div className="bg-[#1E293B] rounded-[10px] p-3.5 mb-3.5">
              <div className="text-[13px] font-bold mb-2.5" style={{ color: RED }}>COSTO FINANCIERO</div>
              {[{ l: 'Tasa credito puente (% anual)', f: 'tasaCred', s: '%' }, { l: 'Saldo ATK pendiente (MDP)', f: 'saldoAtk', s: 'MDP' }, { l: 'Saldo PTK pendiente (MDP)', f: 'saldoPtk', s: 'MDP' }].map(({ l, f, s }) =>
                <div key={f} className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] text-[#CBD5E1]">{l}</span>
                  <div className="flex items-center gap-1">
                    <input type="number" step="0.1" value={mkt[f]} onChange={e => setMkt(f, e.target.value)}
                      className="w-20 bg-[#0F172A] border border-[#475569] rounded text-xs font-bold font-mono py-[3px] px-1.5 text-right" style={{ color: GOLD }} />
                    <span className="text-[9px] text-[#64748B] w-[35px]">{s}</span>
                  </div>
                </div>)}
              <div className="bg-[#0F172A] rounded-lg p-2.5 mt-2">
                <div className="text-[9px] text-[#64748B] mb-1.5">COSTO MENSUAL SIN VENDER:</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[{ l: 'ATK', v: `$${fin.cA.toFixed(1)}M`, c: ATK }, { l: 'PTK', v: `$${fin.cP.toFixed(1)}M`, c: PTK }, { l: 'Total', v: `$${fin.cT.toFixed(1)}M`, c: RED }].map((k, i) =>
                    <div key={i} className="text-center bg-[#1E293B] rounded-md p-1.5">
                      <div className="text-[7px] text-[#64748B]">{k.l}</div>
                      <div className="text-sm font-bold font-mono" style={{ color: k.c }}>{k.v}</div>
                    </div>)}
                </div>
              </div>
            </div>
            <div className="bg-[#1E293B] rounded-[10px] p-3.5 mb-3.5">
              <div className="text-[13px] font-bold mb-2.5" style={{ color: GREEN }}>ABSORCION</div>
              {[{ p: 'ATIKO', c: ATK, f: 'atkAbsMeta', rf: 'atkAbsReal', r: fin.aR }, { p: 'PORTIKO', c: PTK, f: 'ptkAbsMeta', rf: 'ptkAbsReal', r: fin.pR }].map(({ p, c, f, rf, r }) =>
                <div key={p} className="mb-2.5">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[11px] font-bold" style={{ color: c }}>{p}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] text-[#64748B]">Meta:</span>
                      <input type="number" step="0.1" value={mkt[f]} onChange={e => setMkt(f, e.target.value)}
                        className="w-14 bg-[#0F172A] rounded text-xs font-bold font-mono p-0.5 text-center" style={{ border: `1px solid ${c}55`, color: c }} />
                      <span className="text-[8px] text-[#64748B]">u/m</span>
                      <span className="text-[10px] font-bold ml-1.5" style={{ color: r >= mkt[f] ? GREEN : RED }}>Real: {r.toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="flex gap-[3px]">
                    {['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'].map((m, i) =>
                      <div key={i} className="flex-1 text-center">
                        <div className="text-[7px] text-[#475569]">{m}</div>
                        <input type="number" min="0" value={mkt[rf][i]} onChange={e => setMktArr(rf, i, e.target.value)}
                          className="w-full bg-[#0F172A] border border-[#475569] rounded-[3px] text-[11px] font-bold font-mono py-[3px] px-[1px] text-center" style={{ color: GOLD, boxSizing: 'border-box' }} />
                      </div>)}
                  </div>
                </div>)}
            </div>
            <div className="bg-[#1E293B] rounded-[10px] p-3.5">
              <div className="text-[13px] font-bold text-[#94A3B8] mb-2.5">MACRO</div>
              {[{ l: 'Tipo de cambio', f: 'tipoCambio', s: 'MXN' }, { l: 'Tasa hipotecaria', f: 'tasaHipo', s: '%' }, { l: 'Inflacion anual', f: 'inflacion', s: '%' }].map(({ l, f, s }) =>
                <div key={f} className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] text-[#CBD5E1]">{l}</span>
                  <div className="flex items-center gap-1">
                    <input type="number" step="0.1" value={mkt[f]} onChange={e => setMkt(f, e.target.value)}
                      className="w-[72px] bg-[#0F172A] border border-[#475569] rounded text-xs font-bold font-mono py-[3px] px-1.5 text-right text-[#60A5FA]" />
                    <span className="text-[8px] text-[#64748B]">{s}</span>
                  </div>
                </div>)}
            </div>
          </div>
        </div>
      </>}

      {/* ═══ HISTORICO ═══ */}
      {tab === 'historico' && <>
        <div className="bg-[#1E293B] rounded-xl p-4 mb-4">
          <div className="text-sm font-bold mb-1" style={{ color: GOLD }}>NARRATIVA PUBLICADA</div>
          <div className="text-[10px] text-[#64748B] mb-3">Precio Desde, Enganche % y MSI son inputs. Enganche $ y Mensualidad se calculan.</div>
          {[{ proj: 'atk', label: 'ATIKO', color: ATK }, { proj: 'ptk', label: 'PORTIKO', color: PTK }].map(({ proj, label, color }) => {
            const d = pubPricing[proj];
            return <div key={proj} className="mb-4">
              <div className="rounded-t-lg py-1.5 px-3 flex justify-between items-center" style={{ background: color }}>
                <span className="text-white font-bold text-[13px]">{label}</span>
                <span className="text-white/60 text-[10px]">Amarillo = input · Gris = calculado</span>
              </div>
              <div className="bg-[#0F172A] rounded-b-lg p-2.5 overflow-x-auto">
                <table className="w-full border-collapse text-[9px]" style={{ minWidth: 1100 }}>
                  <thead><tr>
                    <th className="text-left py-1 px-1.5 text-[#64748B] min-w-[140px] font-semibold">Metrica</th>
                    {MONTHS.map((m, i) => <th key={i} className="text-center py-[3px] px-0.5 text-[#64748B] font-semibold min-w-[86px]">{m}</th>)}
                  </tr></thead>
                  <tbody>
                    {/* Precio Desde */}
                    <tr style={{ background: '#1E293B22' }}>
                      <td className="py-1 px-1.5 font-bold text-[10px]" style={{ color: GOLD }}>Precio Desde</td>
                      {MONTHS.map((_, mi) => {
                        const v = d.precioDesde[mi];
                        return <td key={mi} className="p-0.5">
                          <input type="number" value={v || ''} placeholder="—" onChange={e => setPub(proj, 'precioDesde', mi, e.target.value)}
                            className="w-full bg-[#0F172A] rounded text-xs font-bold font-mono py-1.5 px-1 text-right" style={{ border: `1px solid ${v ? GOLD + '55' : '#33415566'}`, color: v ? GOLD : '#475569', boxSizing: 'border-box' }} />
                          {v != null && <div className="text-[8px] text-center text-[#94A3B8] mt-0.5">{fmtF(v)}</div>}
                        </td>;
                      })}
                    </tr>
                    {/* Enganche % */}
                    <tr>
                      <td className="py-1 px-1.5 font-semibold text-[10px] text-[#60A5FA]">Enganche %</td>
                      {MONTHS.map((_, mi) => {
                        const v = d.enganchePct[mi];
                        return <td key={mi} className="p-0.5">
                          <input type="number" min="5" max="50" step="1" value={v || ''} placeholder="—" onChange={e => setPub(proj, 'enganchePct', mi, e.target.value)}
                            className="w-full bg-[#0F172A] rounded text-xs font-bold font-mono py-1.5 px-1 text-right" style={{ border: `1px solid ${v ? '#60A5FA55' : '#33415566'}`, color: v ? '#60A5FA' : '#475569', boxSizing: 'border-box' }} />
                        </td>;
                      })}
                    </tr>
                    {/* Enganche $ calc */}
                    <tr style={{ background: '#1E293B22' }}>
                      <td className="py-1 px-1.5 font-semibold text-[10px] text-[#94A3B8]">Enganche $</td>
                      {MONTHS.map((_, mi) => {
                        const precio = d.precioDesde[mi], pct = d.enganchePct[mi];
                        const eng = precio && pct ? Math.round(precio * pct / 100) : null;
                        return <td key={mi} className="py-1.5 px-1 text-center font-mono text-[11px] font-semibold" style={{ color: eng ? '#CBD5E1' : '#475569' }}>{eng ? fmtF(eng) : '—'}</td>;
                      })}
                    </tr>
                    {/* MSI */}
                    <tr>
                      <td className="py-1 px-1.5 font-semibold text-[10px] text-[#A78BFA]">MSI</td>
                      {MONTHS.map((_, mi) => {
                        const v = d.msi[mi];
                        return <td key={mi} className="p-0.5">
                          <input type="number" min="1" max="120" step="1" value={v || ''} placeholder="—" onChange={e => setPub(proj, 'msi', mi, e.target.value)}
                            className="w-full bg-[#0F172A] rounded text-xs font-bold font-mono py-1.5 px-1 text-right" style={{ border: `1px solid ${v ? '#A78BFA55' : '#33415566'}`, color: v ? '#A78BFA' : '#475569', boxSizing: 'border-box' }} />
                        </td>;
                      })}
                    </tr>
                    {/* Mensualidad calc */}
                    <tr style={{ background: '#1E293B22' }}>
                      <td className="py-1 px-1.5 font-semibold text-[10px] text-[#94A3B8]">Mensualidad Desde</td>
                      {MONTHS.map((_, mi) => {
                        const precio = d.precioDesde[mi], pct = d.enganchePct[mi], msi = d.msi[mi];
                        const eng = precio && pct ? precio * pct / 100 : null;
                        const mensu = eng != null && msi && msi > 0 ? Math.round((precio - eng) / msi) : null;
                        return <td key={mi} className="py-1.5 px-1 text-center font-mono text-[11px] font-semibold" style={{ color: mensu ? GREEN : '#475569' }}>{mensu ? fmtF(mensu) : '—'}</td>;
                      })}
                    </tr>
                    {/* Precio Hasta */}
                    <tr>
                      <td className="py-1 px-1.5 font-semibold text-[10px] text-[#64748B]">Precio Hasta</td>
                      {MONTHS.map((_, mi) => {
                        const v = d.precioHasta[mi];
                        return <td key={mi} className="p-0.5">
                          <input type="number" value={v || ''} placeholder="—" onChange={e => setPub(proj, 'precioHasta', mi, e.target.value)}
                            className="w-full bg-[#0F172A] rounded text-xs font-semibold font-mono py-1.5 px-1 text-right" style={{ border: `1px solid ${v ? '#47556966' : '#33415566'}`, color: v ? '#94A3B8' : '#475569', boxSizing: 'border-box' }} />
                        </td>;
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>;
          })}
        </div>

        {/* Detail tables */}
        <div className="text-[13px] font-bold text-[#CBD5E1] mb-2.5">DETALLE POR TIPOLOGIA — Calculado desde Jalon + Gantt</div>
        {['ÁTIKO', 'PÓRTIKO'].map(proj => {
          const prods = typs.filter(p => p.proj === proj); const color = proj === 'ÁTIKO' ? ATK : PTK;
          return <div key={proj} className="mb-3.5">
            <div className="rounded-t-lg py-1.5 px-3" style={{ background: color }}><span className="text-white font-bold text-[13px]">{proj}</span></div>
            <div className="bg-[#1E293B] p-2.5 rounded-b-lg overflow-x-auto">
              <table className="w-full border-collapse text-[10px]">
                <thead><tr className="border-b border-[#334155]">
                  {['Tipologia', 'm2', 'Uds', 'Disp/Bloq', 'Base Desde', 'Post-Jalon', 'Ultima', '$/m2', 'Jalon', 'Inc/Vta', 'Revenue'].map((h, i) =>
                    <th key={i} className="py-1.5 px-[5px] text-[#64748B] font-semibold whitespace-nowrap" style={{ textAlign: i < 4 ? 'left' : 'right' }}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {prods.map((t, i) => <tr key={t.id} style={{ borderBottom: '1px solid #1E293B', background: i % 2 === 0 ? '#0F172A' : 'transparent' }}>
                    <td className="py-1.5 px-[5px] font-bold" style={{ color }}>{t.label}</td>
                    <td className="py-1.5 px-[5px] text-[#94A3B8]">{t.m2}</td>
                    <td className="py-1.5 px-[5px] text-[#CBD5E1] font-semibold">{t.uds}</td>
                    <td className="py-1.5 px-[5px]"><span style={{ color: GREEN }}>{t.disp}</span><span className="text-[#475569]">/</span><span className="text-[#94A3B8]">{t.bloq}</span></td>
                    <td className="py-1.5 px-[5px] text-right font-mono text-[#64748B]">{fmtF(t.baseMin)}</td>
                    <td className="py-1.5 px-[5px] text-right font-mono font-bold" style={{ color: GOLD }}>{fmtF(t.nMin)}</td>
                    <td className="py-1.5 px-[5px] text-right font-mono font-semibold text-[#60A5FA]">{fmtF(t.lastP)}</td>
                    <td className="py-1.5 px-[5px] text-right font-mono text-[#CBD5E1]">${t.pm2Min.toLocaleString()}</td>
                    <td className="py-1.5 px-[5px] text-right font-mono" style={{ color: t.j > 0 ? color : '#475569' }}>{t.j > 0 ? `+${t.j}%` : '—'}</td>
                    <td className="py-1.5 px-[5px] text-right font-mono" style={{ color: t.iv > 0 ? '#60A5FA' : '#475569' }}>{t.iv > 0 ? `${t.iv}%` : '—'}</td>
                    <td className="py-1.5 px-[5px] text-right font-mono font-bold" style={{ color: GREEN }}>{fmtM(t.fRev)}</td>
                  </tr>)}
                  <tr className="border-t-2 border-[#334155] bg-[#1E293B]">
                    <td className="py-1.5 px-[5px] font-bold text-[#CBD5E1]">TOTAL</td>
                    <td colSpan={2} className="py-1.5 px-[5px] font-semibold text-[#94A3B8]">{prods.reduce((a, t) => a + t.uds, 0)} uds</td>
                    <td className="py-1.5 px-[5px]"><span style={{ color: GREEN }}>{prods.reduce((a, t) => a + t.disp, 0)}</span>/<span className="text-[#94A3B8]">{prods.reduce((a, t) => a + t.bloq, 0)}</span></td>
                    <td colSpan={6}></td>
                    <td className="py-1.5 px-[5px] text-right font-mono font-bold text-[13px]" style={{ color: GOLD }}>{fmtM(prods.reduce((a, t) => a + t.fRev, 0))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>;
        })}
      </>}
    </div>
  );
});

export default Simulator;
