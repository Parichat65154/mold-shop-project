const express = require('express');
const router = express.Router();
const loginLimiter = require('../middleware/loginLimiter');
const { login, verifyToken, register } = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/login', loginLimiter, login);
router.post('/register', loginLimiter, register);
router.get('/verify', requireAuth, verifyToken);

module.exports = router;
