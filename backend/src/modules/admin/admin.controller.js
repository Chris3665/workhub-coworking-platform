import prisma from '../../config/db.js';

// GET /api/admin/stats (Solo ADMIN)
export const getDashboardStats = async (req, res) => {
  try {
    const [spaces, reservations, totalUsers] = await Promise.all([
      prisma.space.findMany({
        select: { id: true, name: true, address: true, capacity: true, hourlyRate: true },
        orderBy: { id: 'asc' },
      }),
      prisma.reservation.findMany({
        include: {
          space: { select: { id: true, name: true } },
          user: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    const confirmed = reservations.filter((r) => r.status === 'CONFIRMED');
    const cancelled = reservations.filter((r) => r.status === 'CANCELLED');
    const pending = reservations.filter((r) => r.status === 'PENDING');

    const totalRevenue = Number(
      confirmed.reduce((acc, r) => acc + Number(r.totalPrice), 0).toFixed(2)
    );

    const calcHours = (r) =>
      (new Date(r.endTime).getTime() - new Date(r.startTime).getTime()) / (1000 * 60 * 60);

    const totalBookedHours = Number(
      confirmed.reduce((acc, r) => acc + calcHours(r), 0).toFixed(2)
    );

    // Referencia operativa: 8 hrs/día * 30 días = 240 hrs disponibles por espacio al mes
    const MONTHLY_OPERATING_HOURS_PER_SPACE = 240;

    const spaceStats = spaces.map((space) => {
      const spaceReservations = reservations.filter((r) => r.spaceId === space.id);
      const spaceConfirmed = spaceReservations.filter((r) => r.status === 'CONFIRMED');
      const spaceCancelled = spaceReservations.filter((r) => r.status === 'CANCELLED');
      const bookedHours = Number(
        spaceConfirmed.reduce((acc, r) => acc + calcHours(r), 0).toFixed(2)
      );
      const revenue = Number(
        spaceConfirmed.reduce((acc, r) => acc + Number(r.totalPrice), 0).toFixed(2)
      );
      const occupancyRate = Number(
        Math.min(100, (bookedHours / MONTHLY_OPERATING_HOURS_PER_SPACE) * 100).toFixed(1)
      );

      return {
        spaceId: space.id,
        name: space.name,
        address: space.address,
        capacity: space.capacity,
        confirmedCount: spaceConfirmed.length,
        cancelledCount: spaceCancelled.length,
        bookedHours,
        revenue,
        occupancyRate,
      };
    });

    const activeSpacesCount = spaceStats.filter((s) => s.confirmedCount > 0).length;
    const totalAvailableHours = spaces.length * MONTHLY_OPERATING_HOURS_PER_SPACE;
    const overallOccupancyRate =
      totalAvailableHours > 0
        ? Number(Math.min(100, (totalBookedHours / totalAvailableHours) * 100).toFixed(1))
        : 0;
    const activeSpacesRate =
      spaces.length > 0 ? Number(((activeSpacesCount / spaces.length) * 100).toFixed(1)) : 0;

    res.json({
      summary: {
        totalSpaces: spaces.length,
        activeSpacesCount,
        activeSpacesRate,
        totalUsers,
        totalReservations: reservations.length,
        confirmedReservations: confirmed.length,
        cancelledReservations: cancelled.length,
        pendingReservations: pending.length,
        totalBookedHours,
        totalRevenue,
        overallOccupancyRate,
      },
      spaceStats,
      recentReservations: reservations.slice(0, 10),
    });
  } catch (error) {
    console.error('Error generando estadísticas:', error);
    res.status(500).json({ error: 'Error al calcular las estadísticas de ocupación' });
  }
};