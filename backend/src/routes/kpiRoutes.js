const express = require('express');
const router = express.Router();
const kpiController = require('../controllers/kpiController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

// Get KPIs
router.get('/', requireAuth, kpiController.getKpis);

// Update KPIs (Bulk update array of KPIs)
// Restrict to admins only
router.put('/', requireAuth, requireAdmin, kpiController.updateKpis);

module.exports = router;
