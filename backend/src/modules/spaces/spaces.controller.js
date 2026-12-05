import prisma from '../../config/db.js';

// GET /api/spaces/amenities
export const getAmenities = async (req, res) => {
  try {
    const amenities = await prisma.amenity.findMany({
      orderBy: { name: 'asc' },
    });
    res.json(amenities);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener amenidades', error: error.message });
  }
};

// GET /api/spaces?page=1&limit=6&minCapacity=4&minPrice=10&maxPrice=50&amenities=1,2&startTime=...&endTime=...
export const getSpaces = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 6);
    const skip = (page - 1) * limit;

    const { minCapacity, minPrice, maxPrice, amenities, startTime, endTime } = req.query;
    const where = {};

    // Filtro por capacidad mínima
    if (minCapacity && !isNaN(Number(minCapacity))) {
      where.capacity = { gte: parseInt(minCapacity) };
    }

    // Filtro por rango de precio por hora
    if (minPrice || maxPrice) {
      where.hourlyRate = {};
      if (minPrice && !isNaN(Number(minPrice))) {
        where.hourlyRate.gte = parseFloat(minPrice);
      }
      if (maxPrice && !isNaN(Number(maxPrice))) {
        where.hourlyRate.lte = parseFloat(maxPrice);
      }
    }

    // Filtro cruzado por amenidades (el espacio debe contar con TODAS las seleccionadas)
    if (amenities) {
      const amenityIds = String(amenities)
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));

      if (amenityIds.length > 0) {
        where.AND = [
          ...(where.AND || []),
          ...amenityIds.map((amenityId) => ({
            amenities: { some: { amenityId } },
          })),
        ];
      }
    }

    // Filtro por disponibilidad en rango de fechas/horarios UTC
    if (startTime || endTime) {
      if (!startTime || !endTime) {
        return res.status(400).json({
          message: 'Debes enviar tanto startTime como endTime para filtrar disponibilidad',
        });
      }

      const start = new Date(startTime);
      const end = new Date(endTime);

      if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
        return res.status(400).json({
          message: 'Rango de fechas inválido: endTime debe ser posterior a startTime',
        });
      }

      where.reservations = {
        none: {
          status: { not: 'CANCELLED' },
          AND: [
            { startTime: { lt: end } },
            { endTime: { gt: start } },
          ],
        },
      };
    }

    const [total, spaces] = await Promise.all([
      prisma.space.count({ where }),
      prisma.space.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          images: true,
          owner: { select: { id: true, fullName: true, email: true } },
          amenities: { include: { amenity: true } },
        },
      }),
    ]);

    res.json({
      data: spaces,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener espacios', error: error.message });
  }
};

// POST /api/spaces (Protegido: Solo OWNER y ADMIN, multipart/form-data)
export const createSpace = async (req, res) => {
  try {
    const { name, description, address, capacity, hourlyRate, dailyRate } = req.body;
    const files = req.files || [];

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imagesData = files.map((file, index) => ({
      url: `${baseUrl}/uploads/${file.filename}`,
      isPrimary: index === 0,
    }));

    const newSpace = await prisma.space.create({
      data: {
        ownerId: req.user.id,
        name,
        description,
        address,
        capacity: parseInt(capacity),
        hourlyRate: parseFloat(hourlyRate),
        dailyRate: parseFloat(dailyRate),
        status: 'APPROVED',
        images: {
          create: imagesData,
        },
      },
      include: { images: true },
    });

    res.status(201).json({
      message: 'Espacio creado exitosamente',
      data: newSpace,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al crear el espacio', error: error.message });
  }
};