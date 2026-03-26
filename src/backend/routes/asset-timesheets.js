const express = require('express');
const { body, validationResult } = require('express-validator');
const AssetTimesheet = require('../../database/models/AssetTimesheet-sqlserver');

const router = express.Router();

const validateAssetTimesheet = [
  body('asset_id').isUUID().withMessage('Valid asset ID is required'),
  body('project_id').isUUID().withMessage('Valid project ID is required'),
  body('week_start_date').isISO8601().withMessage('Valid week start date is required'),
  body('lines').isArray({ min: 1 }).withMessage('At least one line entry is required'),
  body('lines.*.work_order_number').trim().isLength({ min: 1 }).withMessage('Work Order Number is required'),
  body('lines.*.monday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.tuesday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.wednesday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.thursday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.friday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.saturday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.sunday_hours').optional().isFloat({ min: 0, max: 24 }),
];

// GET /api/asset-timesheets
router.get('/', async (req, res) => {
  try {
    const filters = {};
    if (req.query.asset_id) filters.assetId = req.query.asset_id;
    if (req.query.project_id) filters.projectId = req.query.project_id;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.week_start_date) filters.weekStartDate = req.query.week_start_date;

    const timesheets = await AssetTimesheet.findAll(filters);
    res.json(timesheets);
  } catch (error) {
    console.error('Error fetching asset timesheets:', error);
    res.status(500).json({ error: 'Failed to fetch asset timesheets' });
  }
});

// GET /api/asset-timesheets/asset/:assetId/weeks - Get weeks that already have timesheets for an asset
router.get('/asset/:assetId/weeks', async (req, res) => {
  try {
    const weeks = await AssetTimesheet.getOccupiedWeeks(req.params.assetId);
    res.json(weeks);
  } catch (error) {
    console.error('Error fetching occupied weeks:', error);
    res.status(500).json({ error: 'Failed to fetch occupied weeks' });
  }
});

// GET /api/asset-timesheets/:id
router.get('/:id', async (req, res) => {
  try {
    const timesheet = await AssetTimesheet.findById(req.params.id);
    if (!timesheet) {
      return res.status(404).json({ error: 'Asset timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error fetching asset timesheet:', error);
    res.status(500).json({ error: 'Failed to fetch asset timesheet' });
  }
});

// POST /api/asset-timesheets
router.post('/', validateAssetTimesheet, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const timesheet = await AssetTimesheet.create(req.body);
    res.status(201).json(timesheet);
  } catch (error) {
    console.error('Error creating asset timesheet:', error);
    res.status(500).json({ error: error.message || 'Failed to create asset timesheet' });
  }
});

// PUT /api/asset-timesheets/:id
router.put('/:id', async (req, res) => {
  try {
    const timesheet = await AssetTimesheet.update(req.params.id, req.body);
    if (!timesheet) {
      return res.status(404).json({ error: 'Asset timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error updating asset timesheet:', error);
    if (error.message.includes('Draft')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update asset timesheet' });
  }
});

// DELETE /api/asset-timesheets/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await AssetTimesheet.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Asset timesheet not found or not in Draft status' });
    }
    res.json({ message: 'Asset timesheet deleted successfully' });
  } catch (error) {
    console.error('Error deleting asset timesheet:', error);
    res.status(500).json({ error: 'Failed to delete asset timesheet' });
  }
});

// POST /api/asset-timesheets/:id/submit
router.post('/:id/submit', async (req, res) => {
  try {
    const timesheet = await AssetTimesheet.submit(req.params.id);
    if (!timesheet) {
      return res.status(404).json({ error: 'Asset timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error submitting asset timesheet:', error);
    res.status(500).json({ error: 'Failed to submit asset timesheet' });
  }
});

// POST /api/asset-timesheets/:id/approve
router.post('/:id/approve', async (req, res) => {
  try {
    const { approverId } = req.body;
    if (!approverId) {
      return res.status(400).json({ error: 'Approver ID is required' });
    }
    const timesheet = await AssetTimesheet.approve(req.params.id, approverId);
    if (!timesheet) {
      return res.status(404).json({ error: 'Asset timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error approving asset timesheet:', error);
    res.status(500).json({ error: 'Failed to approve asset timesheet' });
  }
});

// POST /api/asset-timesheets/:id/reject
router.post('/:id/reject', async (req, res) => {
  try {
    const { approverId } = req.body;
    if (!approverId) {
      return res.status(400).json({ error: 'Approver ID is required' });
    }
    const timesheet = await AssetTimesheet.reject(req.params.id, approverId);
    if (!timesheet) {
      return res.status(404).json({ error: 'Asset timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error rejecting asset timesheet:', error);
    res.status(500).json({ error: 'Failed to reject asset timesheet' });
  }
});

// POST /api/asset-timesheets/:id/duplicate
router.post('/:id/duplicate', async (req, res) => {
  try {
    const { week_start_date } = req.body;
    if (!week_start_date) {
      return res.status(400).json({ error: 'Target week start date is required' });
    }
    const timesheet = await AssetTimesheet.duplicate(req.params.id, week_start_date);
    if (!timesheet) {
      return res.status(404).json({ error: 'Asset timesheet not found' });
    }
    res.status(201).json(timesheet);
  } catch (error) {
    console.error('Error duplicating asset timesheet:', error);
    res.status(400).json({ error: error.message || 'Failed to duplicate asset timesheet' });
  }
});

module.exports = router;
