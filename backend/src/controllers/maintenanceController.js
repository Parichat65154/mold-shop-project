const prisma = require('../prisma');

// Get all maintenance logs
const getAllMaintenance = async (req, res) => {
  const { moldId } = req.query;

  try {
    const where = {};
    if (moldId) {
      where.moldId = parseInt(moldId);
    }

    const logs = await prisma.maintenance.findMany({
      where,
      include: {
        mold: {
          include: {
            machine: true,
            location: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    res.status(200).json(logs);
  } catch (error) {
    console.error('Get all maintenance error:', error);
    res.status(500).json({ error: 'Failed to retrieve maintenance records.' });
  }
};

// Create a new maintenance record
const createMaintenance = async (req, res) => {
  const { moldId, date, handler, details, cost, updateMoldStatus, nextMaintenanceDate } = req.body;
  const file = req.file;

  try {
    if (!moldId || !handler || !details) {
      return res.status(400).json({ error: 'Required fields missing: Mold, Handler, and Details are mandatory.' });
    }

    const parsedMoldId = parseInt(moldId);
    const parsedCost = parseFloat(cost || 0);

    // Save image path if uploaded
    let imageUrl = null;
    if (file) {
      imageUrl = `/uploads/${file.filename}`;
    }

    // Create log inside transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create maintenance entry
      const log = await tx.maintenance.create({
        data: {
          moldId: parsedMoldId,
          date: date ? new Date(date) : new Date(),
          handler,
          details,
          cost: parsedCost,
          imageUrl,
        },
      });

      // 2. Update Mold dates and status
      const moldUpdateData = {
        lastMaintenance: date ? new Date(date) : new Date(),
      };

      if (updateMoldStatus) {
        moldUpdateData.status = updateMoldStatus;
      }

      if (nextMaintenanceDate) {
        moldUpdateData.nextMaintenance = new Date(nextMaintenanceDate);
      }

      await tx.mold.update({
        where: { id: parsedMoldId },
        data: moldUpdateData,
      });

      return log;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Create maintenance error:', error);
    res.status(500).json({ error: 'Failed to record maintenance event.' });
  }
};

// Update maintenance record
const updateMaintenance = async (req, res) => {
  const { id } = req.params;
  const { date, handler, details, cost, nextMaintenanceDate } = req.body;
  const file = req.file;

  try {
    const logId = parseInt(id);
    if (isNaN(logId)) {
      return res.status(400).json({ error: 'Invalid maintenance ID.' });
    }

    const log = await prisma.maintenance.findUnique({ where: { id: logId } });
    if (!log) {
      return res.status(404).json({ error: 'Maintenance record not found.' });
    }

    const updateData = {};
    if (date) updateData.date = new Date(date);
    if (handler) updateData.handler = handler;
    if (details) updateData.details = details;
    if (cost !== undefined) updateData.cost = parseFloat(cost || 0);
    
    if (file) {
      updateData.imageUrl = `/uploads/${file.filename}`;
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.maintenance.update({
        where: { id: logId },
        data: updateData,
      });

      // Update mold's next maintenance date if provided
      if (nextMaintenanceDate) {
        await tx.mold.update({
          where: { id: log.moldId },
          data: { nextMaintenance: new Date(nextMaintenanceDate) },
        });
      }

      return updated;
    });

    res.status(200).json(result);
  } catch (error) {
    console.error('Update maintenance error:', error);
    res.status(500).json({ error: 'Failed to update maintenance record.' });
  }
};

// Delete maintenance record
const deleteMaintenance = async (req, res) => {
  const { id } = req.params;

  try {
    const logId = parseInt(id);
    if (isNaN(logId)) {
      return res.status(400).json({ error: 'Invalid maintenance ID.' });
    }

    await prisma.maintenance.delete({
      where: { id: logId },
    });

    res.status(200).json({ message: 'Maintenance record deleted successfully.' });
  } catch (error) {
    console.error('Delete maintenance error:', error);
    res.status(500).json({ error: 'Failed to delete maintenance record.' });
  }
};

module.exports = {
  getAllMaintenance,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
};
