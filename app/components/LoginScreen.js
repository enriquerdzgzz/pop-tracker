'use client';
import { useState } from 'react';

const GOLD = '#F59E0B';
const ATK = '#DC2626';
const PTK = '#7C3AED';

export default function LoginScreen({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const resp = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await resp.json();
      if (data.error) {
        setError(data.message);
      } else {
        onLogin(data.role);
      }
    } catch {
      setError('Error de conexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'DM Sans', system-ui, sans-serif",
    }}>
      <div style={{
        background: '#1E293B', borderRadius: 16, padding: 48, width: 400, maxWidth: '90vw',
        border: '1px solid #334155', boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>
            <span style={{ color: GOLD }}>POP</span>
            <span style={{ color: '#E2E8F0' }}> Tracker</span>
          </h1>
          <p style={{ fontSize: 12, color: '#64748B', margin: '8px 0 0' }}>
            <span style={{ color: ATK }}>ATIKO</span> + <span style={{ color: PTK }}>PORTIKO</span> — Control de precios
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginBottom: 6, fontWeight: 600 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu password"
              autoFocus
              style={{
                width: '100%', boxSizing: 'border-box', padding: '12px 16px',
                background: '#0F172A', border: '1px solid #475569', borderRadius: 8,
                color: '#E2E8F0', fontSize: 14, fontFamily: "'JetBrains Mono', monospace",
                outline: 'none',
              }}
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 8, padding: '8px 12px', marginBottom: 16,
              color: '#F87171', fontSize: 12,
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            style={{
              width: '100%', padding: '12px', border: 'none', borderRadius: 8,
              background: GOLD, color: '#0F172A', fontSize: 14, fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer', opacity: loading || !password ? 0.6 : 1,
            }}
          >
            {loading ? 'Verificando...' : 'Entrar'}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <p style={{ fontSize: 10, color: '#475569' }}>POP Investments — Comercial / Marketing / Finanzas</p>
        </div>
      </div>
    </div>
  );
}
