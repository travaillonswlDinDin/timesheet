const express = require('express');
const { body, validationResult } = require('express-validator');
const Timesheet = require('../../database/models/Timesheet-sqlserver');

const router = express.Router();

// Validation for creating/updating a timesheet
const validateTimesheet = [
  body('employee_id').isUUID().withMessage('Valid employee ID is required'),
  body('project_id').isUUID().withMessage('Valid project ID is required'),
  body('week_start_date').isISO8601().withMessage('Valid week start date is required'),
  body('lines').isArray({ min: 1 }).withMessage('At least one line entry is required'),
  body('lines.*.work_order_number').trim().isLength({ min: 1 }).withMessage('Work Order Number is required'),
  body('lines.*.pay_class_id').isUUID().withMessage('Valid Pay Class is required'),
  body('lines.*.monday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.tuesday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.wednesday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.thursday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.friday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.saturday_hours').optional().isFloat({ min: 0, max: 24 }),
  body('lines.*.sunday_hours').optional().isFloat({ min: 0, max: 24 }),
];

// GET /api/timesheets - List timesheets with optional filters
router.get('/', async (req, res) => {
  try {
    const filters = {};
    if (req.query.employee_id) filters.employeeId = req.query.employee_id;
    if (req.query.project_id) filters.projectId = req.query.project_id;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.week_start_date) filters.weekStartDate = req.query.week_start_date;

    const timesheets = await Timesheet.findAll(filters);
    res.json(timesheets);
  } catch (error) {
    console.error('Error fetching timesheets:', error);
    res.status(500).json({ error: 'Failed to fetch timesheets' });
  }
});

// GET /api/timesheets/employee/:employeeId/weeks - Get weeks that already have timesheets for an employee
router.get('/employee/:employeeId/weeks', async (req, res) => {
  try {
    const weeks = await Timesheet.getOccupiedWeeks(req.params.employeeId);
    res.json(weeks);
  } catch (error) {
    console.error('Error fetching occupied weeks:', error);
    res.status(500).json({ error: 'Failed to fetch occupied weeks' });
  }
});

// POST /api/timesheets/:id/duplicate
router.post('/:id/duplicate', async (req, res) => {
  try {
    const { week_start_date, employee_id } = req.body;
    if (!week_start_date) {
      return res.status(400).json({ error: 'Target week start date is required' });
    }
    const timesheet = await Timesheet.duplicate(req.params.id, week_start_date, employee_id || null);
    if (!timesheet) {
      return res.status(404).json({ error: 'Timesheet not found' });
    }
    res.status(201).json(timesheet);
  } catch (error) {
    console.error('Error duplicating timesheet:', error);
    res.status(400).json({ error: error.message || 'Failed to duplicate timesheet' });
  }
});

// GET /api/timesheets/:id - Get timesheet by ID (includes lines)
router.get('/:id', async (req, res) => {
  try {
    const timesheet = await Timesheet.findById(req.params.id);
    if (!timesheet) {
      return res.status(404).json({ error: 'Timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error fetching timesheet:', error);
    res.status(500).json({ error: 'Failed to fetch timesheet' });
  }
});

// POST /api/timesheets - Create new weekly timesheet with lines
router.post('/', validateTimesheet, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const timesheet = await Timesheet.create(req.body);
    res.status(201).json(timesheet);
  } catch (error) {
    console.error('Error creating timesheet:', error);
    res.status(500).json({ error: error.message || 'Failed to create timesheet' });
  }
});

// PUT /api/timesheets/:id - Update timesheet (Draft only)
router.put('/:id', async (req, res) => {
  try {
    const timesheet = await Timesheet.update(req.params.id, req.body);
    if (!timesheet) {
      return res.status(404).json({ error: 'Timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error updating timesheet:', error);
    if (error.message.includes('Draft')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update timesheet' });
  }
});

// DELETE /api/timesheets/:id - Delete timesheet (Draft only)
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Timesheet.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Timesheet not found or not in Draft status' });
    }
    res.json({ message: 'Timesheet deleted successfully' });
  } catch (error) {
    console.error('Error deleting timesheet:', error);
    res.status(500).json({ error: 'Failed to delete timesheet' });
  }
});

// POST /api/timesheets/:id/submit - Submit for approval
router.post('/:id/submit', async (req, res) => {
  try {
    const timesheet = await Timesheet.submit(req.params.id);
    if (!timesheet) {
      return res.status(404).json({ error: 'Timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error submitting timesheet:', error);
    res.status(500).json({ error: 'Failed to submit timesheet' });
  }
});

// POST /api/timesheets/:id/approve
router.post('/:id/approve', async (req, res) => {
  try {
    const { approverId } = req.body;
    if (!approverId) {
      return res.status(400).json({ error: 'Approver ID is required' });
    }
    const timesheet = await Timesheet.approve(req.params.id, approverId);
    if (!timesheet) {
      return res.status(404).json({ error: 'Timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error approving timesheet:', error);
    res.status(500).json({ error: 'Failed to approve timesheet' });
  }
});

// POST /api/timesheets/:id/reject
router.post('/:id/reject', async (req, res) => {
  try {
    const { approverId } = req.body;
    if (!approverId) {
      return res.status(400).json({ error: 'Approver ID is required' });
    }
    const timesheet = await Timesheet.reject(req.params.id, approverId);
    if (!timesheet) {
      return res.status(404).json({ error: 'Timesheet not found' });
    }
    res.json(timesheet);
  } catch (error) {
    console.error('Error rejecting timesheet:', error);
    res.status(500).json({ error: 'Failed to reject timesheet' });
  }
});

module.exports = router;
