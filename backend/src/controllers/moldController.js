const prisma = require('../prisma');

// Get all molds with optional search and filters
const getAllMolds = async (req, res) => {
  const { search, status, machineId, locationId, customer } = req.query;

  try {
    const where = {};

    // Filter by status
    if (status) {
      where.status = status;
    }

    // Filter by machineId
    if (machineId) {
      where.machineId = parseInt(machineId);
    }

    // Filter by locationId
    if (locationId) {
      where.locationId = parseInt(locationId);
    }

    // Filter by customer
    if (customer) {
      where.customer = {
        contains: customer,
        mode: 'insensitive',
      };
    }

    // Search query matches Mold Code, Mold Name, Customer
    if (search) {
      where.OR = [
        { moldCode: { contains: search, mode: 'insensitive' } },
        { moldName: { contains: search, mode: 'insensitive' } },
        { customer: { contains: search, mode: 'insensitive' } },
      ];
    }

    const molds = await prisma.mold.findMany({
      where,
      include: {
        machine: true,
        location: true,
      },
      orderBy: { moldCode: 'asc' },
    });

    res.status(200).json(molds);
  } catch (error) {
    console.error('Get all molds error:', error);
    res.status(500).json({ error: 'Failed to retrieve molds.' });
  }
};

// Get single mold details by ID
const getMoldById = async (req, res) => {
  const { id } = req.params;

  try {
    const moldId = parseInt(id);
    if (isNaN(moldId)) {
      return res.status(400).json({ error: 'Invalid mold ID.' });
    }

    const mold = await prisma.mold.findUnique({
      where: { id: moldId },
      include: {
        machine: true,
        location: true,
        maintenanceLogs: {
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!mold) {
      return res.status(404).json({ error: 'Mold not found.' });
    }

    res.status(200).json(mold);
  } catch (error) {
    console.error('Get mold details error:', error);
    res.status(500).json({ error: 'Failed to retrieve mold details.' });
  }
};

// Create a new mold
const createMold = async (req, res) => {
  const {
    moldCode,
    moldName,
    customer,
    machineId,
    locationId,
    status,
    lastMaintenance,
    nextMaintenance,
    repairCompletedAt,
    remark,
  } = req.body;

  try {
    if (!moldCode || !moldName || !customer || !machineId || !locationId) {
      return res.status(400).json({ error: 'Required fields missing: Mold Code, Name, Customer, Machine, and Location are mandatory.' });
    }

    // Check unique Mold Code
    const existing = await prisma.mold.findUnique({
      where: { moldCode },
    });
    if (existing) {
      return res.status(400).json({ error: 'Mold code already exists.' });
    }

    const mold = await prisma.mold.create({
      data: {
        moldCode,
        moldName,
        customer,
        machineId: parseInt(machineId),
        locationId: parseInt(locationId),
        status: status || 'ACTIVE',
        lastMaintenance: lastMaintenance ? new Date(lastMaintenance) : null,
        nextMaintenance: nextMaintenance ? new Date(nextMaintenance) : null,
        repairCompletedAt: repairCompletedAt ? new Date(repairCompletedAt) : null,
        remark,
      },
      include: {
        machine: true,
        location: true,
      },
    });

    res.status(201).json(mold);
  } catch (error) {
    console.error('Create mold error:', error);
    res.status(500).json({ error: 'Failed to create mold.' });
  }
};

// Update mold information
const updateMold = async (req, res) => {
  const { id } = req.params;
  const {
    moldCode,
    moldName,
    customer,
    machineId,
    locationId,
    status,
    lastMaintenance,
    nextMaintenance,
    repairCompletedAt,
    remark,
  } = req.body;

  try {
    const moldId = parseInt(id);
    if (isNaN(moldId)) {
      return res.status(400).json({ error: 'Invalid mold ID.' });
    }

    // Check Mold Code uniqueness
    if (moldCode) {
      const existing = await prisma.mold.findFirst({
        where: {
          moldCode,
          id: { not: moldId },
        },
      });
      if (existing) {
        return res.status(400).json({ error: 'Mold code already in use.' });
      }
    }

    const updateData = {};
    if (moldCode) updateData.moldCode = moldCode;
    if (moldName) updateData.moldName = moldName;
    if (customer) updateData.customer = customer;
    if (machineId) updateData.machineId = parseInt(machineId);
    if (locationId) updateData.locationId = parseInt(locationId);
    if (status) updateData.status = status;
    if (lastMaintenance !== undefined) updateData.lastMaintenance = lastMaintenance ? new Date(lastMaintenance) : null;
    if (nextMaintenance !== undefined) updateData.nextMaintenance = nextMaintenance ? new Date(nextMaintenance) : null;
    if (repairCompletedAt !== undefined) updateData.repairCompletedAt = repairCompletedAt ? new Date(repairCompletedAt) : null;
    if (remark !== undefined) updateData.remark = remark;

    const updatedMold = await prisma.mold.update({
      where: { id: moldId },
      data: updateData,
      include: {
        machine: true,
        location: true,
      },
    });

    res.status(200).json(updatedMold);
  } catch (error) {
    console.error('Update mold error:', error);
    res.status(500).json({ error: 'Failed to update mold.' });
  }
};

// Delete mold
const deleteMold = async (req, res) => {
  const { id } = req.params;

  try {
    const moldId = parseInt(id);
    if (isNaN(moldId)) {
      return res.status(400).json({ error: 'Invalid mold ID.' });
    }

    await prisma.mold.delete({
      where: { id: moldId },
    });

    res.status(200).json({ message: 'Mold deleted successfully.' });
  } catch (error) {
    console.error('Delete mold error:', error);
    res.status(500).json({ error: 'Failed to delete mold.' });
  }
};

// Get Dashboard summary stats
const getDashboardStats = async (req, res) => {
  const trendRange = parseInt(req.query.trendRange) || 6;
  try {
    const totalMolds = await prisma.mold.count();
    const activeMolds = await prisma.mold.count({ where: { status: 'ACTIVE' } });
    const repairMolds = await prisma.mold.count({ where: { status: 'REPAIR' } });
    const pendingPMMolds = await prisma.mold.count({ where: { status: 'PENDING_PM' } });
    const readyMolds = await prisma.mold.count({ where: { status: 'INACTIVE' } }); // Displayed as READY

    // Mock trend data for the requested months based on current values
    const monthsThai = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const currentMonth = new Date().getMonth();
    const trendData = [];
    
    for (let i = trendRange - 1; i >= 0; i--) {
      let mIndex = currentMonth - i;
      if (mIndex < 0) mIndex += 12;
      
      // Add some random variance (-2 to +2, constrained by zero) for mocking history
      const vary = (base) => Math.max(0, base + Math.floor(Math.random() * 5) - 2);
      
      if (i === 0) {
        // Current month matches exact current values
        trendData.push({
          name: monthsThai[mIndex],
          ACTIVE: activeMolds,
          REPAIR: repairMolds,
          PENDING_PM: pendingPMMolds,
          READY: readyMolds
        });
      } else {
        trendData.push({
          name: monthsThai[mIndex],
          ACTIVE: vary(activeMolds),
          REPAIR: vary(repairMolds),
          PENDING_PM: vary(pendingPMMolds),
          READY: vary(readyMolds)
        });
      }
    }

    // Top 5 Customers
    const customerAgg = await prisma.mold.groupBy({
      by: ['customer'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5,
    });

    const customerStats = customerAgg.map(c => ({
      customer: c.customer,
      count: c._count.id
    }));

    res.status(200).json({
      summary: {
        total: totalMolds,
        active: activeMolds,
        repair: repairMolds,
        pendingPM: pendingPMMolds,
        ready: readyMolds,
      },
      trendData,
      customerStats
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to retrieve dashboard stats.' });
  }
};

module.exports = {
  getAllMolds,
  getMoldById,
  createMold,
  updateMold,
  deleteMold,
  getDashboardStats,
};
