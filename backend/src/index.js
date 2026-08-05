require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/authRoutes');
const moldRoutes = require('./routes/moldRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const machineRoutes = require('./routes/machineRoutes');
const locationRoutes = require('./routes/locationRoutes');
const userRoutes = require('./routes/userRoutes');
const kpiRoutes = require('./routes/kpiRoutes');
const partRoutes = require('./routes/partRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // For local/production flexibility. Adjust in production as needed.
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Parse request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploaded files
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// Setup API Routes
app.use('/api/auth', authRoutes);
app.use('/api/molds', moldRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/machines', machineRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/kpis', kpiRoutes);
app.use('/api/parts', partRoutes);

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    error: err.message || 'Internal Server Error',
  });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Mold Shop Server running on http://localhost:${PORT}`);
});
