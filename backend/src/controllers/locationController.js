const prisma = require('../prisma');

// Get all locations
const getAllLocations = async (req, res) => {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { name: 'asc' },
    });
    res.status(200).json(locations);
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({ error: 'Failed to retrieve locations.' });
  }
};

// Create a new location
const createLocation = async (req, res) => {
  const { name, description } = req.body;
  try {
    if (!name) {
      return res.status(400).json({ error: 'Name is required.' });
    }

    const existing = await prisma.location.findFirst({ where: { name } });
    if (existing) {
      return res.status(400).json({ error: 'Location name already exists.' });
    }

    const location = await prisma.location.create({
      data: { name, description },
    });
    res.status(201).json(location);
  } catch (error) {
    console.error('Create location error:', error);
    res.status(500).json({ error: 'Failed to create location.' });
  }
};

// Create multiple locations in bulk
const createLocationsBulk = async (req, res) => {
  const { rackName, levels, slots } = req.body;
  try {
    if (!rackName || !levels || !slots) {
      return res.status(400).json({ error: 'Rack Name, Levels, and Slots are required.' });
    }

    const levelCount = parseInt(levels, 10);
    const slotCount = parseInt(slots, 10);

    if (isNaN(levelCount) || isNaN(slotCount) || levelCount <= 0 || slotCount <= 0) {
      return res.status(400).json({ error: 'Levels and Slots must be positive numbers.' });
    }

    const locationsData = [];
    for (let l = 1; l <= levelCount; l++) {
      for (let s = 1; s <= slotCount; s++) {
        // Pad level and slot with zero (e.g. 01, 02)
        const levelStr = String(l).padStart(2, '0');
        const slotStr = String(s).padStart(2, '0');
        const locationName = `${rackName}-${levelStr}-${slotStr}`;
        
        locationsData.push({
          name: locationName,
          description: `สร้างอัตโนมัติ: Rack ${rackName}, ชั้น ${l}, ช่อง ${s}`
        });
      }
    }

    const result = await prisma.location.createMany({
      data: locationsData,
      skipDuplicates: true,
    });

    res.status(201).json({ message: `Successfully created ${result.count} locations.` });
  } catch (error) {
    console.error('Create bulk locations error:', error);
    res.status(500).json({ error: 'Failed to generate bulk locations.' });
  }
};

// Update location
const updateLocation = async (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;
  try {
    const locationId = parseInt(id);
    if (isNaN(locationId)) {
      return res.status(400).json({ error: 'Invalid location ID.' });
    }

    // Check code collision
    if (name) {
      const existing = await prisma.location.findFirst({
        where: { name, id: { not: locationId } },
      });
      if (existing) {
        return res.status(400).json({ error: 'Location name already in use.' });
      }
    }

    const updated = await prisma.location.update({
      where: { id: locationId },
      data: { name, description },
    });
    res.status(200).json(updated);
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ error: 'Failed to update location.' });
  }
};

// Delete location
const deleteLocation = async (req, res) => {
  const { id } = req.params;
  try {
    const locationId = parseInt(id);
    if (isNaN(locationId)) {
      return res.status(400).json({ error: 'Invalid location ID.' });
    }

    // Check if location contains any molds
    const linkedMolds = await prisma.mold.count({
      where: { locationId },
    });
    if (linkedMolds > 0) {
      return res.status(400).json({ error: 'Cannot delete location. It is linked to stored molds.' });
    }

    await prisma.location.delete({
      where: { id: locationId },
    });
    res.status(200).json({ message: 'Location deleted successfully.' });
  } catch (error) {
    console.error('Delete location error:', error);
    res.status(500).json({ error: 'Failed to delete location.' });
  }
};

// Bulk delete locations
const deleteLocationsBulk = async (req, res) => {
  const { ids } = req.body;
  try {
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'List of location IDs is required.' });
    }

    const locationIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));

    // Check if any location contains molds
    const linkedMolds = await prisma.mold.count({
      where: { locationId: { in: locationIds } },
    });

    if (linkedMolds > 0) {
      return res.status(400).json({ error: 'Cannot delete one or more locations because they are linked to stored molds.' });
    }

    const result = await prisma.location.deleteMany({
      where: { id: { in: locationIds } },
    });

    res.status(200).json({ message: `Successfully deleted ${result.count} locations.` });
  } catch (error) {
    console.error('Delete bulk locations error:', error);
    res.status(500).json({ error: 'Failed to delete bulk locations.' });
  }
};

module.exports = {
  getAllLocations,
  createLocation,
  createLocationsBulk,
  updateLocation,
  deleteLocation,
  deleteLocationsBulk,
};
