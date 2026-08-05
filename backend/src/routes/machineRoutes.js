const express = require('express');
const router = express.Router();
const { getAllMachines, createMachine, updateMachine, deleteMachine } = require('../controllers/machineController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.get('/', requireAuth, getAllMachines);
router.post('/', requireAuth, requireAdmin, createMachine);
router.put('/:id', requireAuth, requireAdmin, updateMachine);
router.delete('/:id', requireAuth, requireAdmin, deleteMachine);

module.exports = router;
