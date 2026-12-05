# WorkHub - Coworking & Meeting Room Booking Platform
# WorkHub Coworking Platform

Plataforma web full-stack para la gestión y reserva de espacios de coworking y salas de reuniones. Desarrollada con **Node.js, Express, Prisma ORM, PostgreSQL** en el backend y **React + Vite** en el frontend.

## Funcionalidades Principales

- **Autenticación y Autorización por Roles (`JWT` + `bcryptjs`):**
  - Roles soportados: `CLIENT`, `OWNER` y `ADMIN`.
  - Registro público restringido únicamente a `CLIENT` y `OWNER` (bloqueo de escalada de privilegios en backend y frontend).
  - Rutas protegidas mediante middlewares `authenticate` y `authorize`.
- **Catálogo de Espacios y Búsqueda Avanzada:**
  - Listado paginado de espacios con soporte para carga y visualización de imágenes (`/uploads`).
  - Filtrado cruzado por **disponibilidad en rango de fechas/horas** (en formato **UTC**) y **amenidades** (`space_amenities`).
- **Gestión de Reservas:**
  - Creación de reservas con validación de disponibilidad en UTC.
  - Panel **Mis Reservas** para consultar reservas activas/pasadas y cancelar turnos (cambio de estado a `CANCELLED`, liberando el horario automáticamente).
- **Panel Administrativo (`ADMIN`):**
  - Dashboard en tiempo real con métricas clave (tasa de ocupación global, espacios activos, reservas confirmadas/canceladas e ingresos).
  - Desglose de ocupación por espacio y tabla de actividad reciente.

## Stack Tecnológico

- **Backend:** Node.js, Express, Prisma ORM, PostgreSQL, JWT, bcryptjs, Helmet, CORS, Multer.
- **Frontend:** React, Vite, Axios.
- **Base de Datos:** PostgreSQL.

## Estructura del Proyecto

```text
workhub-coworking-platform/
├── backend/
│   ├── prisma/              # Esquema de Prisma y migraciones
│   ├── src/
│   │   ├── config/          # Conexión a base de datos (Prisma)
│   │   ├── middlewares/     # Autenticación (JWT) y autorización por rol
│   │   ├── modules/         # Módulos: auth, spaces, reservations, admin
│   │   ├── app.js           # Configuración de Express, CORS, Helmet y rutas
│   │   └── server.js        # Punto de entrada del servidor
│   └── uploads/             # Imágenes subidas para los espacios
└── frontend/
    └── src/
        ├── api/             # Configuración de instancia Axios
        ├── components/      # SpaceDetailBooking, MyReservations, AdminDashboard
        └── App.jsx          # Catálogo, filtros, autenticación y navegación
```

## Requisitos Previos

- Node.js (v18 o superior)
- PostgreSQL (v14 o superior)
- npm

## Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd workhub-coworking-platform
```

### 2. Configurar el Backend

```bash
cd backend
npm install
```

Crea un archivo `.env` dentro de `backend/` con las siguientes variables:

```env
PORT=3000
DATABASE_URL="postgresql://USUARIO:CONTRASENA@localhost:5432/workhub_db?schema=public"
JWT_SECRET="tu_clave_secreta_segura"
```

Ejecuta las migraciones de Prisma y levanta el servidor:

```bash
npx prisma migrate dev
npx nodemon src/server.js
```

### 3. Configurar el Frontend

En otra terminal, desde la raíz del proyecto:

```bash
cd frontend
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

## Endpoints Principales de la API

| Método | Ruta | Descripción | Acceso |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Verificación de estado del servidor (UTC) | Público |
| `POST` | `/api/auth/register` | Registro de usuarios (`CLIENT` / `OWNER`) | Público |
| `POST` | `/api/auth/login` | Inicio de sesión y emisión de JWT | Público |
| `GET` | `/api/spaces` | Listado paginado con filtro por fechas y amenidades | Público |
| `GET` | `/api/spaces/amenities` | Catálogo de amenidades disponibles | Público |
| `POST` | `/api/reservations` | Crear una nueva reserva | Autenticado |
| `GET` | `/api/reservations/my` | Listar reservas del usuario autenticado | Autenticado |
| `PATCH` | `/api/reservations/:id/cancel` | Cancelar una reserva (`CANCELLED`) | Autenticado |
| `GET` | `/api/admin/stats` | Métricas de ocupación, ingresos y actividad | `ADMIN` |

## Nota de Seguridad (Usuario Administrador)

Por seguridad, el endpoint público `/api/auth/register` rechaza el registro con rol `ADMIN` (`403 Forbidden`). El primer usuario administrador debe aprovisionarse directamente en PostgreSQL con un hash único generado con `bcryptjs`.