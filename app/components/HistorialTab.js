'use client';
import { useState } from 'react';

const GOLD = '#F59E0B';
const GREEN = '#10B981';
const RED = '#EF4444';
const ATK = '#DC2626';

function formatDate(ts) {
  const d = new Date(ts);
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${d.getDate()} ${months[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function diffSnapshots(prev, curr) {
  if (!prev || !curr) return [];
  const diffs = [];

  // Compare jalones
  if (prev.jalones && curr.jalones) {
    for (const key of Object.keys(curr.jalones)) {
      if (prev.jalones[key] !== curr.jalones[key]) {
        diffs.push({ field: `Jalon ${key}`, from: `${prev.jalones[key]}%`, to: `${curr.jalones[key]}%` });
      }
    }
  }

  // Compare incVtas
  if (prev.incVtas && curr.incVtas) {
    for (const key of Object.keys(curr.incVtas)) {
      if (prev.incVtas[key] !== curr.incVtas[key]) {
        diffs.push({ field: `Inc/Vta ${key}`, from: `${prev.incVtas[key]}%`, to: `${curr.incVtas[key]}%` });
      }
    }
  }

  // Compare plInputs
  if (prev.plInputs && curr.plInputs) {
    const labels = { comAsesor: 'Com Asesor', comBroker: 'Com Broker', pctBroker: '% Broker', promoAvg: 'Promo', mktMensual: 'Mkt Mensual', pctEnganche: 'Enganche', pctConst: 'Construccion', pctEscrit: 'Escrituracion', mesesConst: 'Meses Const' };
    for (const key of Object.keys(curr.plInputs)) {
      if (prev.plInputs[key] !== curr.plInputs[key]) {
        diffs.push({ field: labels[key] || key, from: String(prev.plInputs[key]), to: String(curr.plInputs[key]) });
      }
    }
  }

  // Compare mkt
  if (prev.mkt && curr.mkt) {
    const labels = { tasaCred: 'Tasa Credito', saldoAtk: 'Saldo ATK', saldoPtk: 'Saldo PTK', atkMeses: 'ATK Meses', ptkMeses: 'PTK Meses', tipoCambio: 'Tipo Cambio', tasaHipo: 'Tasa Hipo', inflacion: 'Inflacion', atkAbsMeta: 'ATK Abs Meta', ptkAbsMeta: 'PTK Abs Meta' };
    for (const key of Object.keys(labels)) {
      if (prev.mkt[key] !== curr.mkt[key]) {
        diffs.push({ field: labels[key], from: String(prev.mkt[key]), to: String(curr.mkt[key]) });
      }
    }
  }

  // Compare engPct, msiAtk, msiPtk
  if (prev.engPct !== curr.engPct) diffs.push({ field: 'Enganche Narrativa', from: `${prev.engPct}%`, to: `${curr.engPct}%` });
  if (prev.msiAtk !== curr.msiAtk) diffs.push({ field: 'MSI ATK', from: String(prev.msiAtk), to: String(curr.msiAtk) });
  if (prev.msiPtk !== curr.msiPtk) diffs.push({ field: 'MSI PTK', from: String(prev.msiPtk), to: String(curr.msiPtk) });
  if (prev.edmOn !== curr.edmOn) diffs.push({ field: 'EDM Toggle', from: prev.edmOn ? 'ON' : 'OFF', to: curr.edmOn ? 'ON' : 'OFF' });

  return diffs;
}

export default function HistorialTab({ saves, role, onRevert }) {
  const [expandedId, setExpandedId] = useState(null);
  const reversed = [...saves].reverse();

  if (saves.length === 0) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ background: '#1E293B', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📜</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#94A3B8' }}>Sin historial</div>
          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
            {role === 'admin' ? 'Usa el boton "Guardar version" para crear el primer save.' : 'El admin aun no ha guardado versiones.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ background: '#1E293B', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #334155' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: GOLD }}>HISTORIAL DE CAMBIOS</div>
          <div style={{ fontSize: 10, color: '#64748B' }}>{saves.length} versiones guardadas</div>
        </div>

        {/* Header row */}
        <div style={{
          display: 'grid', gridTemplateColumns: '140px 100px 1fr 180px',
          padding: '8px 16px', background: '#0F172A', fontSize: 9, fontWeight: 700, color: '#64748B',
          borderBottom: '1px solid #334155',
        }}>
          <div>FECHA/HORA</div>
          <div>AUTOR</div>
          <div>DESCRIPCION</div>
          <div style={{ textAlign: 'right' }}>ACCION</div>
        </div>

        {reversed.map((save, i) => {
          const isExpanded = expandedId === save.id;
          const prevSave = i < reversed.length - 1 ? reversed[i + 1] : null;
          const diffs = isExpanded && prevSave ? diffSnapshots(prevSave.snapshot, save.snapshot) : [];

          return (
            <div key={save.id}>
              <div style={{
                display: 'grid', gridTemplateColumns: '140px 100px 1fr 180px',
                padding: '10px 16px', borderBottom: '1px solid #1E293B',
                background: i % 2 === 0 ? '#1A2332' : '#1E293B',
                alignItems: 'center', fontSize: 11,
              }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", color: '#94A3B8', fontSize: 10 }}>
                  {formatDate(save.timestamp)}
                </div>
                <div style={{ fontWeight: 700, color: save.author === 'Enrique' ? ATK : '#7C3AED' }}>
                  {save.author}
                </div>
                <div style={{ color: '#CBD5E1', fontSize: 10 }}>
                  {save.description}
                </div>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : save.id)}
                    style={{
                      padding: '4px 10px', border: '1px solid #475569', borderRadius: 5,
                      background: isExpanded ? '#334155' : 'transparent', color: '#94A3B8',
                      fontSize: 10, cursor: 'pointer', fontWeight: 600,
                    }}
                  >
                    {isExpanded ? 'Cerrar' : 'Ver'}
                  </button>
                  {role === 'admin' && (
                    <button
                      onClick={() => onRevert(save)}
                      style={{
                        padding: '4px 10px', border: `1px solid ${GOLD}55`, borderRadius: 5,
                        background: `${GOLD}11`, color: GOLD,
                        fontSize: 10, cursor: 'pointer', fontWeight: 600,
                      }}
                    >
                      Revertir
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div style={{ padding: '12px 16px', background: '#0F172A', borderBottom: '1px solid #334155' }}>
                  {diffs.length > 0 ? (
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', marginBottom: 8 }}>
                        CAMBIOS vs VERSION ANTERIOR ({diffs.length})
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                        {diffs.map((d, di) => (
                          <div key={di} style={{
                            background: '#1E293B', borderRadius: 6, padding: '6px 10px',
                            borderLeft: '2px solid #F59E0B',
                          }}>
                            <div style={{ fontSize: 9, color: '#64748B', fontWeight: 600 }}>{d.field}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <span style={{ fontSize: 10, color: RED, fontFamily: "'JetBrains Mono', monospace" }}>{d.from}</span>
                              <span style={{ fontSize: 8, color: '#475569' }}>→</span>
                              <span style={{ fontSize: 10, color: GREEN, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{d.to}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : prevSave ? (
                    <div style={{ fontSize: 11, color: '#64748B', textAlign: 'center', padding: 8 }}>
                      Sin cambios detectados vs version anterior
                    </div>
                  ) : (
                    <div style={{ fontSize: 11, color: '#64748B', textAlign: 'center', padding: 8 }}>
                      Primera version guardada — sin version anterior para comparar
                    </div>
                  )}

                  {/* Snapshot summary */}
                  <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {save.snapshot?.jalones && Object.entries(save.snapshot.jalones).map(([k, v]) => (
                      v > 0 && <span key={k} style={{
                        fontSize: 9, background: '#1E293B', borderRadius: 4, padding: '2px 6px',
                        color: '#94A3B8', fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {k}: {v}%
                      </span>
                    ))}
                    {save.snapshot?.edmOn !== undefined && (
                      <span style={{
                        fontSize: 9, background: save.snapshot.edmOn ? `${GREEN}22` : `${RED}22`,
                        borderRadius: 4, padding: '2px 6px',
                        color: save.snapshot.edmOn ? GREEN : RED,
                      }}>
                        EDM: {save.snapshot.edmOn ? 'ON' : 'OFF'}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
