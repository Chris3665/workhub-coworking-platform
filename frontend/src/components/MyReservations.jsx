import { useState, useEffect } from 'react';
import api from '../api/axios';

const statusStyles = {
  CONFIRMED: { bg: '#dcfce7', color: '#166534', label: 'CONFIRMED' },
  CANCELLED: { bg: '#fee2e2', color: '#991b1b', label: 'CANCELLED' },
  PENDING: { bg: '#fef3c7', color: '#92400e', label: 'PENDING' },
};

export default function MyReservations({ onBack }) {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchReservations = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reservations/me');
      setReservations(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar tus reservas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleCancel = async (id) => {
    setError('');
    setSuccessMsg('');
    setCancellingId(id);
    try {
      const { data } = await api.patch(`/reservations/${id}/cancel`);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: data.reservation.status } : r))
      );
      setSuccessMsg(`Reserva #${id} cambiada a CANCELLED y horario liberado.`);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo cancelar la reserva');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0, color: '#0f172a' }}>Mis Reservas</h1>
          <p style={{ margin: '0.25rem 0 0 0', color: '#64748b' }}>
            Gestiona tus reservas activas o cancela para liberar disponibilidad
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          style={{ padding: '0.5rem 1rem', background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
        >
          ← Volver al catálogo
        </button>
      </div>

      {error && (
        <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '0.85rem', borderRadius: '8px', marginBottom: '1rem' }}>
          ⚠️ {error}
        </div>
      )}

      {successMsg && (
        <div style={{ background: '#dcfce7', color: '#166534', padding: '0.85rem', borderRadius: '8px', marginBottom: '1rem', fontWeight: 600 }}>
          ✅ {successMsg}
        </div>
      )}

      {loading ? (
        <p style={{ color: '#64748b' }}>Cargando reservas...</p>
      ) : reservations.length === 0 ? (
        <div style={{ background: '#fff', padding: '2rem', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
          <p style={{ margin: 0, color: '#64748b' }}>Aún no tienes reservas registradas.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {reservations.map((res) => {
            const badge = statusStyles[res.status] || statusStyles.PENDING;
            return (
              <div
                key={res.id}
                style={{
                  background: '#fff',
                  padding: '1.25rem',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                    <h3 style={{ margin: 0, color: '#0f172a' }}>
                      #{res.id} · {res.space?.name || `Espacio #${res.spaceId}`}
                    </h3>
                    <span
                      style={{
                        background: badge.bg,
                        color: badge.color,
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p style={{ margin: '0 0 0.35rem 0', color: '#64748b', fontSize: '0.9rem' }}>
                    📍 {res.space?.address}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#334155' }}>
                    🕒 UTC: <code>{res.startTime}</code> → <code>{res.endTime}</code>
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                      ${Number(res.totalPrice).toFixed(2)}
                    </div>
                  </div>

                  {res.status !== 'CANCELLED' ? (
                    <button
                      type="button"
                      disabled={cancellingId === res.id}
                      onClick={() => handleCancel(res.id)}
                      style={{
                        padding: '0.6rem 1rem',
                        background: cancellingId === res.id ? '#94a3b8' : '#ef4444',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontWeight: 600,
                        cursor: cancellingId === res.id ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {cancellingId === res.id ? 'Cancelando...' : 'Cancelar Reserva'}
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontStyle: 'italic' }}>
                      Espacio liberado
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}