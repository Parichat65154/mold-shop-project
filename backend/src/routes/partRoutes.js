const express = require('express');
const router = express.Router();
const partController = require('../controllers/partController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

// Custom middleware to allow both Admin and Technician
const requireAdminOrTechnician = (req, res, next) => {
  if (req.user && (req.user.role === 'ADMIN' || req.user.role === 'TECHNICIAN')) {
    next();
  } else {
    res.status(403).json({ error: 'Access denied. Requires Admin or Technician role.' });
  }
};

// All part routes require at least authentication
router.use(requireAuth);

// Get all parts (Admin & Technician can view)
router.get('/', requireAdminOrTechnician, partController.getAllParts);

// Get transactions (Admin & Technician can view history)
router.get('/transactions', requireAdminOrTechnician, partController.getTransactions);

// Create a part (Admin only)
router.post('/', requireAdmin, partController.createPart);

// Update a part (Admin only)
router.put('/:id', requireAdmin, partController.updatePart);

// Delete a part (Admin only)
router.delete('/:id', requireAdmin, partController.deletePart);

// Process a transaction IN/OUT
// Role checks for IN/OUT are handled inside the controller
router.post('/transaction', requireAdminOrTechnician, partController.processTransaction);

module.exports = router;
