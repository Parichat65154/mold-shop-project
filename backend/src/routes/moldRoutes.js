const express = require('express');
const router = express.Router();
const {
  getAllMolds,
  getMoldById,
  createMold,
  updateMold,
  deleteMold,
  getDashboardStats,
} = require('../controllers/moldController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.get('/', requireAuth, getAllMolds);
router.get('/dashboard', requireAuth, getDashboardStats);
router.get('/:id', requireAuth, getMoldById);
router.post('/', requireAuth, createMold);
router.put('/:id', requireAuth, updateMold);
router.delete('/:id', requireAuth, requireAdmin, deleteMold);

module.exports = router;
