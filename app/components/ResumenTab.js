'use client';
import { useMemo } from 'react';

const ATK = '#DC2626';
const PTK = '#7C3AED';
const GOLD = '#F59E0B';
const GREEN = '#10B981';
const RED = '#EF4444';
const fmtM = n => n ? `$${(n / 1e6).toFixed(2)}M` : '—';
const fmtF = n => n ? `$${Math.round(n).toLocaleString()}` : '—';

export default function ResumenTab({ allTyps, meta, edmMeta }) {
  const projects = useMemo(() => {
    const result = {};
    ['ÁTIKO', 'PÓRTIKO'].forEach(proj => {
      const typs = allTyps.filter(t => t.proj === proj);
      const totalUnits = typs.reduce((a, t) => a + t.totOrig, 0);
      const soldCount = typs.reduce((a, t) => a + (t.soldCount || 0), 0);
      const dispCount = typs.reduce((a, t) => a + t.disp, 0);
      const bloqCount = typs.reduce((a, t) => a + t.bloq, 0);
      const remainCount = typs.reduce((a, t) => a + t.uds, 0);
      const soldTotal = typs.reduce((a, t) => a + (t.soldTotal || 0), 0);
      const dispTotal = typs.reduce((a, t) => a + ((t.baseMin + t.baseMax) / 2) * t.uds, 0);
      const dispJalonTotal = typs.reduce((a, t) => {
        const j = t.defJ / 100;
        const avg = ((t.baseMin * (1 + j)) + (t.baseMax * (1 + j))) / 2;
        return a + avg * t.uds;
      }, 0);
      const pctSold = totalUnits > 0 ? soldCount / totalUnits : 0;

      result[proj] = { typs, totalUnits, soldCount, dispCount, bloqCount, remainCount, soldTotal, dispTotal, dispJalonTotal, pctSold };
    });
    return result;
  }, [allTyps]);

  const now = new Date();
  const dateStr = now.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

  const capiAge = meta?.cacheAge ? `hace ${meta.cacheAge}s` : meta?.fromCache === false ? 'ahora' : '—';
  const edmDate = edmMeta?.lastUpdated
    ? new Date(edmMeta.lastUpdated).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'sin dato';

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ background: '#1E293B', borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: GOLD }}>RESUMEN EJECUTIVO</div>
            <div style={{ fontSize: 10, color: '#94A3B8' }}>{dateStr} · {timeStr}</div>
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 9, color: '#64748B' }}>
            <span>CAPI live: <span style={{ color: GREEN, fontWeight: 700 }}>{capiAge}</span></span>
            <span>Historico: <span style={{ color: '#94A3B8', fontWeight: 700 }}>{edmDate}</span></span>
          </div>
        </div>
      </div>

      {/* Two columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[
          { proj: 'ÁTIKO', color: ATK, data: projects['ÁTIKO'] },
          { proj: 'PÓRTIKO', color: PTK, data: projects['PÓRTIKO'] },
        ].map(({ proj, color, data }) => (
          <div key={proj} style={{ background: '#1E293B', borderRadius: 12, overflow: 'hidden' }}>
            {/* Project header */}
            <div style={{ background: color, padding: '10px 16px' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>{proj}</div>
            </div>

            {/* Summary stats */}
            <div style={{ padding: '12px 16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
                {[
                  { l: 'Total', v: data.totalUnits, c: '#CBD5E1' },
                  { l: 'Vendidas', v: data.soldCount, c: color },
                  { l: 'Disponibles', v: data.dispCount, c: GREEN },
                  { l: 'Bloqueadas', v: data.bloqCount, c: '#94A3B8' },
                ].map((k, i) => (
                  <div key={i} style={{ background: '#0F172A', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                    <div style={{ fontSize: 8, color: '#64748B', fontWeight: 600 }}>{k.l}</div>
                    <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: k.c }}>{k.v}</div>
                  </div>
                ))}
              </div>

              {/* $ totals */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                <div style={{ background: '#0F172A', borderRadius: 8, padding: '8px 12px', borderLeft: `3px solid ${color}` }}>
                  <div style={{ fontSize: 8, color: '#64748B', fontWeight: 600 }}>$ VENDIDO (CAPI)</div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color }}>{fmtM(data.soldTotal)}</div>
                </div>
                <div style={{ background: '#0F172A', borderRadius: 8, padding: '8px 12px', borderLeft: `3px solid ${GOLD}` }}>
                  <div style={{ fontSize: 8, color: '#64748B', fontWeight: 600 }}>$ DISPONIBLE (CON JALON)</div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: GOLD }}>{fmtM(data.dispJalonTotal)}</div>
                </div>
              </div>

              {/* Per-typology table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #334155' }}>
                    {['Tipologia', 'Disp/Total', 'Lista actual', 'Con Jalon', '$/m2'].map((h, i) => (
                      <th key={i} style={{ padding: '4px 6px', color: '#64748B', fontWeight: 600, fontSize: 9, textAlign: i === 0 ? 'left' : 'right' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.typs.map((t, i) => {
                    const j = t.defJ / 100;
                    const jMin = Math.round(t.baseMin * (1 + j));
                    const pm2 = t.m2 > 0 ? Math.round(jMin / t.m2) : 0;
                    return (
                      <tr key={t.id} style={{ borderBottom: '1px solid #1E293B', background: i % 2 === 0 ? '#0F172A' : 'transparent' }}>
                        <td style={{ padding: '6px', fontWeight: 700, color }}>{t.label}</td>
                        <td style={{ padding: '6px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace" }}>
                          <span style={{ color: GREEN }}>{t.disp}</span>
                          <span style={{ color: '#475569' }}>/</span>
                          <span style={{ color: '#94A3B8' }}>{t.totOrig}</span>
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8' }}>{fmtF(t.baseMin)}</td>
                        <td style={{ padding: '6px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", color: GOLD, fontWeight: 700 }}>{fmtF(jMin)}</td>
                        <td style={{ padding: '6px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", color: '#CBD5E1' }}>${pm2.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Progress bar */}
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600 }}>AVANCE DE VENTA</span>
                  <span style={{ fontSize: 11, fontWeight: 800, color }}>{(data.pctSold * 100).toFixed(0)}%</span>
                </div>
                <div style={{ height: 8, background: '#0F172A', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${data.pctSold * 100}%`, background: color, borderRadius: 4, transition: 'width 0.3s' }} />
                </div>
                <div style={{ fontSize: 8, color: '#475569', marginTop: 2 }}>
                  {data.soldCount} vendidas de {data.totalUnits} · {data.remainCount} restantes
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
