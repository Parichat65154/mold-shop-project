const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get all parts
const getAllParts = async (req, res) => {
  try {
    const parts = await prisma.part.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(parts);
  } catch (error) {
    console.error('Error fetching parts:', error);
    res.status(500).json({ error: 'Failed to fetch parts' });
  }
};

// Create a new part (Admin only)
const createPart = async (req, res) => {
  const { partCode, name, description, unit, minStock, initialQuantity } = req.body;
  const userId = req.user.id;

  try {
    const existingPart = await prisma.part.findUnique({
      where: { partCode }
    });
    if (existingPart) {
      return res.status(400).json({ error: 'Part code already exists' });
    }

    const startQty = initialQuantity ? parseInt(initialQuantity) : 0;

    const result = await prisma.$transaction(async (tx) => {
      const part = await tx.part.create({
        data: {
          partCode,
          name,
          description,
          unit: unit || 'pcs',
          minStock: minStock ? parseInt(minStock) : 5,
          quantity: startQty
        }
      });

      if (startQty > 0) {
        await tx.partTransaction.create({
          data: {
            partId: part.id,
            type: 'IN',
            quantity: startQty,
            userId: userId,
            remark: 'ยอดยกมาเริ่มต้น (Initial Stock)'
          }
        });
      }

      return part;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating part:', error);
    res.status(500).json({ error: 'Failed to create part' });
  }
};

// Process transaction (IN/OUT)
const processTransaction = async (req, res) => {
  const { partId, type, quantity, remark } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    if (!partId || !type || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const parsedQuantity = parseInt(quantity);
    if (parsedQuantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than zero' });
    }

    // Role checks
    if (type === 'IN' && userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can restock parts' });
    }

    if (type !== 'IN' && type !== 'OUT') {
      return res.status(400).json({ error: 'Invalid transaction type' });
    }

    const part = await prisma.part.findUnique({ where: { id: parseInt(partId) } });
    if (!part) {
      return res.status(404).json({ error: 'Part not found' });
    }

    if (type === 'OUT' && part.quantity < parsedQuantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }

    const newQuantity = type === 'IN' 
      ? part.quantity + parsedQuantity 
      : part.quantity - parsedQuantity;

    // Use transaction to ensure both records are created/updated
    const result = await prisma.$transaction(async (tx) => {
      const updatedPart = await tx.part.update({
        where: { id: parseInt(partId) },
        data: { quantity: newQuantity }
      });

      const transaction = await tx.partTransaction.create({
        data: {
          partId: parseInt(partId),
          type,
          quantity: parsedQuantity,
          userId,
          remark
        }
      });

      return { updatedPart, transaction };
    });

    res.json(result);
  } catch (error) {
    console.error('Error processing transaction:', error);
    res.status(500).json({ error: 'Failed to process transaction' });
  }
};

// Get transaction history
const getTransactions = async (req, res) => {
  try {
    const transactions = await prisma.partTransaction.findMany({
      include: {
        part: true,
        user: { select: { id: true, name: true, role: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 100 // Limit to last 100 for performance
    });
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

// Update a part (Admin only)
const updatePart = async (req, res) => {
  const { id } = req.params;
  const { partCode, name, description, unit, minStock } = req.body;
  const userRole = req.user.role;

  try {
    if (userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can update parts' });
    }

    // Check if partCode already exists for a different part
    const existingPart = await prisma.part.findFirst({
      where: {
        partCode,
        NOT: { id: parseInt(id) }
      }
    });

    if (existingPart) {
      return res.status(400).json({ error: 'Part code already exists' });
    }

    const updatedPart = await prisma.part.update({
      where: { id: parseInt(id) },
      data: {
        partCode,
        name,
        description,
        unit: unit || 'pcs',
        minStock: minStock ? parseInt(minStock) : 5
      }
    });

    res.json(updatedPart);
  } catch (error) {
    console.error('Error updating part:', error);
    res.status(500).json({ error: 'Failed to update part' });
  }
};

// Delete a part (Admin only)
const deletePart = async (req, res) => {
  const { id } = req.params;
  const userRole = req.user.role;

  try {
    if (userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can delete parts' });
    }

    await prisma.part.delete({
      where: { id: parseInt(id) }
    });

    res.json({ message: 'Part deleted successfully' });
  } catch (error) {
    console.error('Error deleting part:', error);
    res.status(500).json({ error: 'Failed to delete part' });
  }
};

module.exports = {
  getAllParts,
  createPart,
  processTransaction,
  getTransactions,
  updatePart,
  deletePart
};
