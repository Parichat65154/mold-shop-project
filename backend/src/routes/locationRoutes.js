const express = require('express');
const router = express.Router();
const { getAllLocations, createLocation, createLocationsBulk, updateLocation, deleteLocation, deleteLocationsBulk } = require('../controllers/locationController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.get('/', requireAuth, getAllLocations);
router.post('/', requireAuth, requireAdmin, createLocation);
router.post('/bulk', requireAuth, requireAdmin, createLocationsBulk);
router.post('/bulk-delete', requireAuth, requireAdmin, deleteLocationsBulk);
router.put('/:id', requireAuth, requireAdmin, updateLocation);
router.delete('/:id', requireAuth, requireAdmin, deleteLocation);

module.exports = router;
