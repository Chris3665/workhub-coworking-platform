import { useState, useMemo } from 'react';
import api from '../api/axios';

const formatLocalInput = (date) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const getDefaultRange = () => {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(9, 0, 0, 0);

  const end = new Date(start);
  end.setHours(12, 0, 0, 0);

  return {
    startLocal: formatLocalInput(start),
    endLocal: formatLocalInput(end),
  };
};

export default function SpaceDetailBooking({ space, user, onBack, onRequireLogin }) {
  const defaults = useMemo(() => getDefaultRange(), []);
  const [startLocal, setStartLocal] = useState(defaults.startLocal);
  const [endLocal, setEndLocal] = useState(defaults.endLocal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  const summary = useMemo(() => {
    if (!startLocal || !endLocal) return null;
    const start = new Date(startLocal);
    const end = new Date(endLocal);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return { valid: false };
    }

    const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    const hourlyRate = Number(space.hourlyRate);
    const dailyRate = Number(space.dailyRate);

    const fullDays = Math.floor(durationHours / 24);
    const remainingHours = Number((durationHours % 24).toFixed(2));
    const remainingCost = Math.min(remainingHours * hourlyRate, dailyRate);
    const totalPrice = Number((fullDays * dailyRate + remainingCost).toFixed(2));

    return {
      valid: true,
      startUTC: start.toISOString(),
      endUTC: end.toISOString(),
      durationHours: Number(durationHours.toFixed(2)),
      fullDays,
      remainingHours,
      totalPrice,
    };
  }, [startLocal, endLocal, space.hourlyRate, space.dailyRate]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmedReservation(null);

    if (!user) {
      onRequireLogin();
      return;
    }

    if (!summary?.valid) {
      setError('La fecha y hora de fin debe ser posterior a la de inicio.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/reservations', {
        spaceId: space.id,
        startTime: summary.startUTC,
        endTime: summary.endUTC,
      });
      setConfirmedReservation(data.reservation);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo completar la reserva.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        style={{
          marginBottom: '1.5rem',
          padding: '0.5rem 1rem',
          background: '#fff',
          color: '#0f172a',
          border: '1px solid #cbd5e1',
          borderRadius: '6px',
          cursor: 'pointer',
          fontWeight: 500,
        }}
      >
        ← Volver al catálogo
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', alignItems: 'start' }}>
        {/* Columna izquierda: Detalle del espacio */}
        <div style={{ background: '#fff', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
          <img
            src={space.images?.[0]?.url || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80'}
            alt={space.name}
            style={{ width: '100%', height: '260px', objectFit: 'cover' }}
          />
          <div style={{ padding: '1.5rem' }}>
            <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '1.5rem', color: '#0f172a' }}>{space.name}</h1>
            <p style={{ color: '#64748b', margin: '0 0 1rem 0' }}>📍 {space.address}</p>
            <p style={{ lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>{space.description}</p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '0.35rem 0.75rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 600 }}>
                👥 Capacidad: {space.capacity} personas
              </span>
              <span style={{ background: '#f1f5f9', color: '#0f172a', padding: '0.35rem 0.75rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 600 }}>
                💵 ${Number(space.hourlyRate).toFixed(2)}/hr · ${Number(space.dailyRate).toFixed(2)}/día
              </span>
            </div>
          </div>
        </div>

        {/* Columna derecha: Selector de fechas y resumen de reserva */}
        <form
          onSubmit={handleConfirm}
          style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0' }}
        >
          <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem', color: '#0f172a' }}>Reservar este espacio</h2>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#334155' }}>
              Fecha y hora de inicio (hora local)
            </label>
            <input
              type="datetime-local"
              required
              value={startLocal}
              onChange={(e) => {
                setStartLocal(e.target.value);
                setError('');
                setConfirmedReservation(null);
              }}
              style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#334155' }}>
              Fecha y hora de fin (hora local)
            </label>
            <input
              type="datetime-local"
              required
              value={endLocal}
              onChange={(e) => {
                setEndLocal(e.target.value);
                setError('');
                setConfirmedReservation(null);
              }}
              style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            />
          </div>

          {/* Resumen visual dinámico */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem', color: '#0f172a' }}>Resumen de la reserva</h3>
            {summary?.valid ? (
              <div style={{ fontSize: '0.9rem', display: 'grid', gap: '0.45rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Inicio (UTC):</span>
                  <code style={{ fontSize: '0.82rem' }}>{summary.startUTC}</code>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Fin (UTC):</span>
                  <code style={{ fontSize: '0.82rem' }}>{summary.endUTC}</code>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Duración total:</span>
                  <strong>
                    {summary.fullDays > 0 ? `${summary.fullDays} día(s) ` : ''}
                    {summary.remainingHours > 0 ? `${summary.remainingHours} hr(s)` : ''}
                    {` (${summary.durationHours} hrs)`}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #cbd5e1', marginTop: '0.4rem', paddingTop: '0.6rem', fontSize: '1.1rem' }}>
                  <span style={{ fontWeight: 700 }}>Precio final estimado:</span>
                  <strong style={{ color: '#059669' }}>${summary.totalPrice.toFixed(2)}</strong>
                </div>
              </div>
            ) : (
              <p style={{ margin: 0, color: '#ef4444', fontSize: '0.9rem' }}>
                Selecciona una hora de fin posterior a la hora de inicio para calcular el costo.
              </p>
            )}
          </div>

          {error && (
            <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.9rem' }}>
              ⚠️ {error}
            </div>
          )}

          {confirmedReservation && (
            <div style={{ background: '#dcfce7', color: '#166534', padding: '0.85rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.9rem' }}>
              <strong>✅ Reserva #{confirmedReservation.id} confirmada</strong>
              <div style={{ marginTop: '0.35rem', fontSize: '0.82rem' }}>
                UTC: {confirmedReservation.startTime} → {confirmedReservation.endTime}
              </div>
              <div style={{ marginTop: '0.2rem', fontWeight: 700 }}>
                Total cobrado: ${Number(confirmedReservation.totalPrice).toFixed(2)}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !summary?.valid}
            style={{
              width: '100%',
              padding: '0.85rem',
              background: !user ? '#0f172a' : loading || !summary?.valid ? '#94a3b8' : '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '1rem',
              cursor: loading || !summary?.valid ? 'not-allowed' : 'pointer',
            }}
          >
            {!user
              ? 'Inicia sesión para confirmar reserva'
              : loading
              ? 'Procesando reserva...'
              : 'Confirmar Reserva'}
          </button>
        </form>
      </div>
    </div>
  );
}