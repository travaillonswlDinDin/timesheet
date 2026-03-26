const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const employeeRoutes = require('./routes/employees');
const projectRoutes = require('./routes/projects');
const timesheetRoutes = require('./routes/timesheets');
const reportRoutes = require('./routes/reports');
const companyRoutes = require('./routes/companies');
const assetRoutes = require('./routes/assets');
const assetTimesheetRoutes = require('./routes/asset-timesheets');
const userRoutes = require('./routes/users');
const tradeClassRoutes = require('./routes/trade-classes');
const payClassRoutes = require('./routes/pay-classes');
const tradeRateRoutes = require('./routes/trade-rates');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/employees', employeeRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/timesheets', timesheetRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/asset-timesheets', assetTimesheetRoutes);
app.use('/api/users', userRoutes);
app.use('/api/trade-classes', tradeClassRoutes);
app.use('/api/pay-classes', payClassRoutes);
app.use('/api/trade-rates', tradeRateRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'ANCHours Backend API'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check available at http://localhost:${PORT}/health`);
});

module.exports = app;
