import { useState, useEffect } from 'react';
import api from '../api/axios';

export default function AdminDashboard({ onBack }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Error cargando estadísticas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) return <p style={{ color: '#64748b' }}>Cargando métricas de ocupación...</p>;

  if (error) {
    return (
      <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '8px' }}>
        ⚠️ {error}
      </div>
    );
  }

  const { summary, spaceStats, recentReservations } = stats;

  const kpis = [
    {
      label: 'Tasa de Ocupación Global',
      value: `${summary.overallOccupancyRate}%`,
      sub: `${summary.totalBookedHours} hrs reservadas (base mensual)`,
      accent: '#2563eb',
    },
    {
      label: 'Espacios con Reservas',
      value: `${summary.activeSpacesCount} / ${summary.totalSpaces}`,
      sub: `${summary.activeSpacesRate}% del catálogo activo`,
      accent: '#0891b2',
    },
    {
      label: 'Reservas Confirmadas',
      value: summary.confirmedReservations,
      sub: `${summary.cancelledReservations} canceladas · ${summary.totalReservations} totales`,
      accent: '#059669',
    },
    {
      label: 'Ingresos Confirmados',
      value: `$${Number(summary.totalRevenue).toFixed(2)}`,
      sub: `${summary.totalUsers} usuarios registrados`,
      accent: '#7c3aed',
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, color: '#0f172a' }}>Panel Administrativo · Métricas de Ocupación</h1>
          <p style={{ margin: '0.25rem 0 0 0', color: '#64748b' }}>
            Resumen en tiempo real de ocupación, ingresos y estado de reservas
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={fetchStats}
            style={{ padding: '0.5rem 1rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
          >
            ↻ Actualizar
          </button>
          <button
            type="button"
            onClick={onBack}
            style={{ padding: '0.5rem 1rem', background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
          >
            ← Catálogo
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              borderTop: `4px solid ${kpi.accent}`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>{kpi.label}</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0.35rem 0' }}>{kpi.value}</div>
            <div style={{ fontSize: '0.8rem', color: '#475569' }}>{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Ocupación por espacio */}
      <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
        <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.15rem', color: '#0f172a' }}>Ocupación por Espacio</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '0.65rem' }}>Espacio</th>
                <th style={{ padding: '0.65rem' }}>Confirmadas</th>
                <th style={{ padding: '0.65rem' }}>Canceladas</th>
                <th style={{ padding: '0.65rem' }}>Horas</th>
                <th style={{ padding: '0.65rem' }}>Ingresos</th>
                <th style={{ padding: '0.65rem', minWidth: '180px' }}>Ocupación</th>
              </tr>
            </thead>
            <tbody>
              {spaceStats.map((s) => (
                <tr key={s.spaceId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.75rem 0.65rem' }}>
                    <strong style={{ color: '#0f172a' }}>{s.name}</strong>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Cap: {s.capacity} · {s.address}</div>
                  </td>
                  <td style={{ padding: '0.65rem', fontWeight: 600, color: '#059669' }}>{s.confirmedCount}</td>
                  <td style={{ padding: '0.65rem', color: '#dc2626' }}>{s.cancelledCount}</td>
                  <td style={{ padding: '0.65rem' }}>{s.bookedHours} hrs</td>
                  <td style={{ padding: '0.65rem', fontWeight: 600 }}>${Number(s.revenue).toFixed(2)}</td>
                  <td style={{ padding: '0.65rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ flex: 1, height: '10px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.max(s.occupancyRate, s.bookedHours > 0 ? 4 : 0)}%`,
                            height: '100%',
                            background: '#2563eb',
                            borderRadius: '999px',
                          }}
                        />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.82rem', minWidth: '42px' }}>{s.occupancyRate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Últimas reservas */}
      <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.15rem', color: '#0f172a' }}>Actividad Reciente de Reservas</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '0.6rem' }}>ID</th>
                <th style={{ padding: '0.6rem' }}>Espacio</th>
                <th style={{ padding: '0.6rem' }}>Cliente</th>
                <th style={{ padding: '0.6rem' }}>Inicio (UTC)</th>
                <th style={{ padding: '0.6rem' }}>Total</th>
                <th style={{ padding: '0.6rem' }}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {recentReservations.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.6rem', fontWeight: 600 }}>#{r.id}</td>
                  <td style={{ padding: '0.6rem' }}>{r.space?.name}</td>
                  <td style={{ padding: '0.6rem' }}>{r.user?.fullName}</td>
                  <td style={{ padding: '0.6rem' }}><code>{r.startTime}</code></td>
                  <td style={{ padding: '0.6rem', fontWeight: 600 }}>${Number(r.totalPrice).toFixed(2)}</td>
                  <td style={{ padding: '0.6rem' }}>
                    <span
                      style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: r.status === 'CONFIRMED' ? '#dcfce7' : r.status === 'CANCELLED' ? '#fee2e2' : '#fef3c7',
                        color: r.status === 'CONFIRMED' ? '#166534' : r.status === 'CANCELLED' ? '#991b1b' : '#92400e',
                      }}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}