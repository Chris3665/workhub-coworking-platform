import { useState, useEffect } from 'react';
import api from './api/axios';
import SpaceDetailBooking from './components/SpaceDetailBooking';
import MyReservations from './components/MyReservations';
import AdminDashboard from './components/AdminDashboard';

const INITIAL_FILTERS = {
  minCapacity: '',
  minPrice: '',
  maxPrice: '',
  startLocal: '',
  endLocal: '',
  amenities: [],
};

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')) || null);
  const [view, setView] = useState('catalog'); // 'catalog' | 'login' | 'register' | 'detail' | 'my-reservations' | 'admin'
  const [selectedSpace, setSelectedSpace] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [allAmenities, setAllAmenities] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [filterError, setFilterError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [authForm, setAuthForm] = useState({ fullName: '', email: '', password: '', roleName: 'CLIENT' });
  const [error, setError] = useState('');

  const fetchSpaces = async (page = 1, activeFilters = filters) => {
    setFilterError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '6' });

      if (activeFilters.minCapacity) params.append('minCapacity', activeFilters.minCapacity);
      if (activeFilters.minPrice) params.append('minPrice', activeFilters.minPrice);
      if (activeFilters.maxPrice) params.append('maxPrice', activeFilters.maxPrice);
      if (activeFilters.amenities.length > 0) {
        params.append('amenities', activeFilters.amenities.join(','));
      }

      if (activeFilters.startLocal || activeFilters.endLocal) {
        if (!activeFilters.startLocal || !activeFilters.endLocal) {
          setFilterError('Selecciona fecha/hora de inicio y de fin para filtrar por disponibilidad.');
          return;
        }
        const start = new Date(activeFilters.startLocal);
        const end = new Date(activeFilters.endLocal);
        if (end <= start) {
          setFilterError('La fecha de fin debe ser posterior a la fecha de inicio.');
          return;
        }
        params.append('startTime', start.toISOString());
        params.append('endTime', end.toISOString());
      }

      const { data } = await api.get(`/spaces?${params.toString()}`);
      setSpaces(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setFilterError(err.response?.data?.message || 'Error cargando espacios');
    }
  };

  useEffect(() => {
    fetchSpaces(1, INITIAL_FILTERS);
    api
      .get('/spaces/amenities')
      .then(({ data }) => setAllAmenities(data))
      .catch((err) => console.error('Error cargando amenidades', err));
  }, []);

  const handleToggleAmenity = (amenityId) => {
    setFilters((prev) => {
      const exists = prev.amenities.includes(amenityId);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((id) => id !== amenityId)
          : [...prev.amenities, amenityId],
      };
    });
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    fetchSpaces(1, filters);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    fetchSpaces(1, INITIAL_FILTERS);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const endpoint = view === 'login' ? '/auth/login' : '/auth/register';
      const { data } = await api.post(endpoint, authForm);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      setView(selectedSpace ? 'detail' : 'catalog');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Error en autenticación');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setView('catalog');
  };

  const handleOpenDetail = (space) => {
    setSelectedSpace(space);
    setView('detail');
  };

  const handleGoCatalog = () => {
    setSelectedSpace(null);
    setView('catalog');
    fetchSpaces(1, filters);
  };

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#f8fafc', minHeight: '100vh', color: '#0f172a', colorScheme: 'light' }}>
      {/* Navbar */}
      <header style={{ background: '#0f172a', color: '#fff', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 style={{ margin: 0, cursor: 'pointer', color: '#fff' }} onClick={handleGoCatalog}>🏢 WorkHub Coworking</h2>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {user ? (
            <>
              <button
                onClick={() => setView('my-reservations')}
                style={{ padding: '0.5rem 0.9rem', background: view === 'my-reservations' ? '#2563eb' : '#1e293b', color: '#fff', border: '1px solid #334155', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
              >
                📅 Mis Reservas
              </button>
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => setView('admin')}
                  style={{ padding: '0.5rem 0.9rem', background: view === 'admin' ? '#7c3aed' : '#4c1d95', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
                >
                  📊 Panel Admin
                </button>
              )}
              <span style={{ fontSize: '0.9rem' }}>Hola, <strong>{user.fullName}</strong> ({user.role})</span>
              <button onClick={handleLogout} style={{ padding: '0.5rem 1rem', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Cerrar Sesión</button>
            </>
          ) : (
            <>
              <button onClick={() => setView('login')} style={{ padding: '0.5rem 1rem', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Iniciar Sesión</button>
              <button onClick={() => setView('register')} style={{ padding: '0.5rem 1rem', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Registrarse</button>
            </>
          )}
        </div>
      </header>

      <main style={{ maxWidth: '1150px', margin: '2rem auto', padding: '0 1rem' }}>
        {view === 'login' || view === 'register' ? (
          <form onSubmit={handleAuth} style={{ maxWidth: '400px', margin: '3rem auto', background: '#fff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
            <h3 style={{ marginTop: 0, color: '#0f172a' }}>{view === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}</h3>
            {error && <p style={{ color: '#ef4444', background: '#fee2e2', padding: '0.5rem', borderRadius: '6px' }}>{error}</p>}
            {view === 'register' && (
              <>
                <input
                  type="text"
                  placeholder="Nombre completo"
                  required
                  value={authForm.fullName}
                  onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', marginBottom: '1rem', boxSizing: 'border-box' }}
                />
                <select
                  value={authForm.roleName}
                  onChange={(e) => setAuthForm({ ...authForm, roleName: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', marginBottom: '1rem' }}
                >
                  <option value="CLIENT">Cliente (Reservar espacios)</option>
                  <option value="OWNER">Propietario (Publicar espacios)</option>
                 
                </select>
              </>
            )}
            <input
              type="email"
              placeholder="Correo electrónico"
              required
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              style={{ width: '100%', padding: '0.6rem', marginBottom: '1rem', boxSizing: 'border-box' }}
            />
            <input
              type="password"
              placeholder="Contraseña"
              required
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              style={{ width: '100%', padding: '0.6rem', marginBottom: '1rem', boxSizing: 'border-box' }}
            />
            <button type="submit" style={{ width: '100%', padding: '0.75rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
              {view === 'login' ? 'Entrar' : 'Registrarse'}
            </button>
            <button
              type="button"
              onClick={handleGoCatalog}
              style={{ width: '100%', padding: '0.6rem', marginTop: '0.75rem', background: 'transparent', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
            >
              ← Volver al catálogo
            </button>
          </form>
        ) : view === 'detail' && selectedSpace ? (
          <SpaceDetailBooking
            space={selectedSpace}
            user={user}
            onBack={handleGoCatalog}
            onRequireLogin={() => setView('login')}
          />
        ) : view === 'my-reservations' ? (
          <MyReservations onBack={handleGoCatalog} />
        ) : view === 'admin' && user?.role === 'ADMIN' ? (
          <AdminDashboard onBack={handleGoCatalog} />
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h1 style={{ margin: 0, color: '#0f172a' }}>Catálogo de Espacios Disponibles</h1>
              <span>Resultados: <strong>{pagination.total}</strong> espacios</span>
            </div>

            {/* Buscador Cruzado */}
            <form
              onSubmit={handleApplyFilters}
              style={{
                background: '#fff',
                padding: '1.25rem',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                marginBottom: '1.75rem',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    Capacidad mínima
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Ej. 4"
                    value={filters.minCapacity}
                    onChange={(e) => setFilters({ ...filters, minCapacity: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    Precio mín ($/hr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Ej. 10"
                    value={filters.minPrice}
                    onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    Precio máx ($/hr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Ej. 50"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    Disponible desde
                  </label>
                  <input
                    type="datetime-local"
                    value={filters.startLocal}
                    onChange={(e) => setFilters({ ...filters, startLocal: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    Disponible hasta
                  </label>
                  <input
                    type="datetime-local"
                    value={filters.endLocal}
                    onChange={(e) => setFilters({ ...filters, endLocal: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Amenidades */}
              {allAmenities.length > 0 && (
                <div style={{ marginBottom: '1rem' }}>
                  <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>
                    Amenidades requeridas:
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {allAmenities.map((am) => {
                      const active = filters.amenities.includes(am.id);
                      return (
                        <button
                          key={am.id}
                          type="button"
                          onClick={() => handleToggleAmenity(am.id)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            borderRadius: '999px',
                            border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
                            background: active ? '#dbeafe' : '#f8fafc',
                            color: active ? '#1d4ed8' : '#334155',
                            fontSize: '0.82rem',
                            fontWeight: active ? 700 : 500,
                            cursor: 'pointer',
                          }}
                        >
                          {active ? '✓ ' : '+ '}{am.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filterError && (
                <p style={{ color: '#b91c1c', background: '#fee2e2', padding: '0.5rem 0.75rem', borderRadius: '6px', margin: '0 0 0.85rem 0', fontSize: '0.85rem' }}>
                  ⚠️ {filterError}
                </p>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  style={{ padding: '0.55rem 1rem', background: '#fff', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
                >
                  Limpiar filtros
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.55rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
                >
                  🔍 Buscar Disponibilidad
                </button>
              </div>
            </form>

            {/* Grid de tarjetas */}
            {spaces.length === 0 ? (
              <div style={{ background: '#fff', padding: '2.5rem', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                <p style={{ margin: 0, color: '#64748b' }}>No hay espacios disponibles que coincidan con los filtros seleccionados.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1.5rem' }}>
                {spaces.map((space) => (
                  <div key={space.id} style={{ background: '#fff', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' }}>
                    <img
                      src={space.images?.[0]?.url || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80'}
                      alt={space.name}
                      style={{ width: '100%', height: '180px', objectFit: 'cover' }}
                    />
                    <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <h3 style={{ margin: '0 0 0.4rem 0', color: '#0f172a' }}>{space.name}</h3>
                      <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0 0 0.5rem 0' }}>📍 {space.address}</p>
                      <p style={{ fontSize: '0.88rem', margin: '0 0 0.75rem 0', flex: 1 }}>{space.description}</p>

                      {space.amenities?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.85rem' }}>
                          {space.amenities.map(({ amenity }) => (
                            <span
                              key={amenity.id}
                              style={{ background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 500 }}
                            >
                              {amenity.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', marginBottom: '0.85rem' }}>
                        <span style={{ fontWeight: 'bold', color: '#0f172a' }}>${space.hourlyRate}/hr · ${space.dailyRate}/día</span>
                        <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '0.25rem 0.6rem', borderRadius: '999px', fontSize: '0.8rem' }}>
                          👥 Cap: {space.capacity}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(space)}
                        style={{ width: '100%', padding: '0.6rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Ver detalle y reservar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Controles de Paginación */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2.5rem' }}>
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchSpaces(pagination.page - 1)}
                style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer' }}
              >
                ⬅ Anterior
              </button>
              <span>Página <strong>{pagination.page}</strong> de <strong>{pagination.totalPages || 1}</strong></span>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchSpaces(pagination.page + 1)}
                style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: pagination.page >= pagination.totalPages ? 'not-allowed' : 'pointer' }}
              >
                Siguiente ➡
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}