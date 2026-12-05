import prisma from '../../config/db.js';

// Valida que la fecha venga estrictamente en formato ISO 8601 UTC (terminada en 'Z' o '+00:00')
const isStrictUTC = (dateStr) => {
  if (typeof dateStr !== 'string') return false;
  const utcRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|\+00:00)$/;
  return utcRegex.test(dateStr) && !isNaN(Date.parse(dateStr));
};

// Cálculo dinámico del costo basado en horas y tarifa diaria
const calculateTotalPrice = (start, end, hourlyRate, dailyRate) => {
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  const fullDays = Math.floor(durationHours / 24);
  const remainingHours = durationHours % 24;
  const remainingCost = Math.min(remainingHours * Number(hourlyRate), Number(dailyRate));
  return Number((fullDays * Number(dailyRate) + remainingCost).toFixed(2));
};

export const createReservation = async (req, res) => {
  try {
    const { spaceId, startTime, endTime } = req.body;
    const userId = req.user.id;

    if (!spaceId || !startTime || !endTime) {
      return res.status(400).json({ error: 'spaceId, startTime y endTime son obligatorios' });
    }

    if (!isStrictUTC(startTime) || !isStrictUTC(endTime)) {
      return res.status(400).json({
        error: 'Las fechas deben enviarse estrictamente en formato ISO 8601 UTC (ej. 2026-12-01T14:00:00Z)'
      });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (end <= start) {
      return res.status(400).json({ error: 'endTime debe ser posterior a startTime' });
    }

    // Transacción SQL con bloqueo pesimista (FOR UPDATE) para prevenir double-booking
    const reservation = await prisma.$transaction(async (tx) => {
      // 1. Bloquear la fila del espacio en PostgreSQL mientras dura la transacción
      const lockedSpaces = await tx.$queryRaw`
        SELECT id, hourly_rate, daily_rate
        FROM spaces
        WHERE id = ${Number(spaceId)}
        FOR UPDATE
      `;

      if (lockedSpaces.length === 0) {
        const err = new Error('Espacio no encontrado');
        err.statusCode = 404;
        throw err;
      }

      const space = lockedSpaces[0];

      // 2. Verificar si existe alguna reserva activa que se solape en la misma franja horaria
      const overlapping = await tx.reservation.findFirst({
        where: {
          spaceId: Number(spaceId),
          status: { not: 'CANCELLED' },
          AND: [
            { startTime: { lt: end } },
            { endTime: { gt: start } }
          ]
        }
      });

      if (overlapping) {
        const err = new Error('El espacio ya está reservado en ese horario (double-booking detectado)');
        err.statusCode = 409;
        throw err;
      }

      // 3. Calcular precio dinámico
      const totalPrice = calculateTotalPrice(start, end, space.hourly_rate, space.daily_rate);

      // 4. Crear la reserva en UTC
      return tx.reservation.create({
        data: {
          spaceId: Number(spaceId),
          userId,
          startTime: start,
          endTime: end,
          totalPrice,
          status: 'CONFIRMED'
        },
        include: {
          space: { select: { id: true, name: true, address: true } }
        }
      });
    });

    return res.status(201).json({
      message: 'Reserva confirmada exitosamente',
      reservation
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Error creando reserva:', error);
    return res.status(500).json({ error: 'Error interno al procesar la reserva' });
  }
};

export const getMyReservations = async (req, res) => {
  try {
    const reservations = await prisma.reservation.findMany({
      where: { userId: req.user.id },
      include: { space: { select: { id: true, name: true, address: true } } },
      orderBy: { startTime: 'desc' }
    });
    return res.json(reservations);
  } catch (error) {
    console.error('Error listando reservas:', error);
    return res.status(500).json({ error: 'Error al obtener tus reservas' });
  }
};

export const cancelReservation = async (req, res) => {
  try {
    const reservationId = parseInt(req.params.id);
    if (isNaN(reservationId)) {
      return res.status(400).json({ error: 'ID de reserva inválido' });
    }

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }

    if (reservation.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'No tienes permiso para cancelar esta reserva' });
    }

    if (reservation.status === 'CANCELLED') {
      return res.status(400).json({ error: 'La reserva ya se encuentra cancelada' });
    }

    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: { status: 'CANCELLED' },
      include: {
        space: { select: { id: true, name: true, address: true } },
      },
    });

    return res.json({
      message: 'Reserva cancelada y horario liberado exitosamente',
      reservation: updated,
    });
  } catch (error) {
    console.error('Error cancelando reserva:', error);
    return res.status(500).json({ error: 'Error interno al cancelar la reserva' });
  }
};