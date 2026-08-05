const prisma = require('../prisma');

// Get all machines
const getAllMachines = async (req, res) => {
  try {
    const machines = await prisma.machine.findMany({
      orderBy: { code: 'asc' },
    });
    res.status(200).json(machines);
  } catch (error) {
    console.error('Get machines error:', error);
    res.status(500).json({ error: 'Failed to retrieve machines.' });
  }
};

// Create a new machine
const createMachine = async (req, res) => {
  const { code, name, description } = req.body;
  try {
    if (!code || !name) {
      return res.status(400).json({ error: 'Code and Name are required.' });
    }

    const existing = await prisma.machine.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Machine code already exists.' });
    }

    const machine = await prisma.machine.create({
      data: { code, name, description },
    });
    res.status(201).json(machine);
  } catch (error) {
    console.error('Create machine error:', error);
    res.status(500).json({ error: 'Failed to create machine.' });
  }
};

// Update machine
const updateMachine = async (req, res) => {
  const { id } = req.params;
  const { code, name, description } = req.body;
  try {
    const machineId = parseInt(id);
    if (isNaN(machineId)) {
      return res.status(400).json({ error: 'Invalid machine ID.' });
    }

    // Check code collision
    if (code) {
      const existing = await prisma.machine.findFirst({
        where: { code, id: { not: machineId } },
      });
      if (existing) {
        return res.status(400).json({ error: 'Machine code already in use.' });
      }
    }

    const updated = await prisma.machine.update({
      where: { id: machineId },
      data: { code, name, description },
    });
    res.status(200).json(updated);
  } catch (error) {
    console.error('Update machine error:', error);
    res.status(500).json({ error: 'Failed to update machine.' });
  }
};

// Delete machine
const deleteMachine = async (req, res) => {
  const { id } = req.params;
  try {
    const machineId = parseInt(id);
    if (isNaN(machineId)) {
      return res.status(400).json({ error: 'Invalid machine ID.' });
    }

    // Check if machine is being used in any molds
    const linkedMolds = await prisma.mold.count({
      where: { machineId },
    });
    if (linkedMolds > 0) {
      return res.status(400).json({ error: 'Cannot delete machine. It is linked to active molds.' });
    }

    await prisma.machine.delete({
      where: { id: machineId },
    });
    res.status(200).json({ message: 'Machine deleted successfully.' });
  } catch (error) {
    console.error('Delete machine error:', error);
    res.status(500).json({ error: 'Failed to delete machine.' });
  }
};

module.exports = {
  getAllMachines,
  createMachine,
  updateMachine,
  deleteMachine,
};
