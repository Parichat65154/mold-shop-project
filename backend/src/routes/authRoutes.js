const express = require('express');
const router = express.Router();
const { login, verifyToken, register } = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/register', register);
router.get('/verify', requireAuth, verifyToken);

module.exports = router;
