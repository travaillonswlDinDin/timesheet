const express = require('express');
const { body, validationResult } = require('express-validator');
const TimesheetEntry = require('../../database/models/TimesheetEntry-sqlserver');

const router = express.Router();

// Validation middleware
const validateTimesheetEntry = [
  body('employee_id').isUUID().withMessage('Valid employee ID is required'),
  body('project_id').isUUID().withMessage('Valid project ID is required'),
  body('work_date').isISO8601().withMessage('Valid work date is required'),
  body('start_time').matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid start time is required (HH:MM)'),
  body('end_time').matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid end time is required (HH:MM)'),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('task_type').isIn(['Development', 'Testing', 'Documentation', 'Meeting', 'Planning', 'Research', 'Administration', 'Other']).withMessage('Valid task type is required'),
  body('is_billable').optional().isBoolean().withMessage('Billable must be a boolean')
];

// GET /api/timesheets - List timesheet entries with optional filters
router.get('/', async (req, res) => {
  try {
    const filters = {
      employeeId: req.query.employee_id,
      projectId: req.query.project_id,
      status: req.query.status,
      startDate: req.query.start_date,
      endDate: req.query.end_date
    };

    // Remove undefined filters
    Object.keys(filters).forEach(key => filters[key] === undefined && delete filters[key]);

    const entries = await TimesheetEntry.findAll(filters);
    res.json(entries);
  } catch (error) {
    console.error('Error fetching timesheet entries:', error);
    res.status(500).json({ error: 'Failed to fetch timesheet entries' });
  }
});

// GET /api/timesheets/:id - Get timesheet entry by ID
router.get('/:id', async (req, res) => {
  try {
    const entry = await TimesheetEntry.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Timesheet entry not found' });
    }
    res.json(entry);
  } catch (error) {
    console.error('Error fetching timesheet entry:', error);
    res.status(500).json({ error: 'Failed to fetch timesheet entry' });
  }
});

// POST /api/timesheets - Create new timesheet entry
router.post('/', validateTimesheetEntry, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const entry = await TimesheetEntry.create(req.body);
    res.status(201).json(entry);
  } catch (error) {
    console.error('Error creating timesheet entry:', error);
    if (error.message.includes('Invalid time entry')) {
      res.status(400).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Failed to create timesheet entry' });
    }
  }
});

// PUT /api/timesheets/:id - Update timesheet entry
router.put('/:id', validateTimesheetEntry, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const entry = await TimesheetEntry.update(req.params.id, req.body);
    if (!entry) {
      return res.status(404).json({ error: 'Timesheet entry not found' });
    }

    res.json(entry);
  } catch (error) {
    console.error('Error updating timesheet entry:', error);
    res.status(500).json({ error: 'Failed to update timesheet entry' });
  }
});

// DELETE /api/timesheets/:id - Delete timesheet entry
router.delete('/:id', async (req, res) => {
  try {
    const entry = await TimesheetEntry.delete(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Timesheet entry not found' });
    }

    res.json({ message: 'Timesheet entry deleted successfully' });
  } catch (error) {
    console.error('Error deleting timesheet entry:', error);
    res.status(500).json({ error: 'Failed to delete timesheet entry' });
  }
});

// POST /api/timesheets/:id/submit - Submit timesheet entry for approval
router.post('/:id/submit', async (req, res) => {
  try {
    const entry = await TimesheetEntry.submitForApproval(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Timesheet entry not found or cannot be submitted' });
    }

    res.json(entry);
  } catch (error) {
    console.error('Error submitting timesheet entry:', error);
    res.status(500).json({ error: 'Failed to submit timesheet entry' });
  }
});

// POST /api/timesheets/:id/approve - Approve timesheet entry
router.post('/:id/approve', async (req, res) => {
  try {
    const { approverId } = req.body;
    if (!approverId) {
      return res.status(400).json({ error: 'Approver ID is required' });
    }

    const entry = await TimesheetEntry.approve(req.params.id, approverId);
    if (!entry) {
      return res.status(404).json({ error: 'Timesheet entry not found or cannot be approved' });
    }

    res.json(entry);
  } catch (error) {
    console.error('Error approving timesheet entry:', error);
    res.status(500).json({ error: 'Failed to approve timesheet entry' });
  }
});

// POST /api/timesheets/:id/reject - Reject timesheet entry
router.post('/:id/reject', async (req, res) => {
  try {
    const { approverId } = req.body;
    if (!approverId) {
      return res.status(400).json({ error: 'Approver ID is required' });
    }

    const entry = await TimesheetEntry.reject(req.params.id, approverId);
    if (!entry) {
      return res.status(404).json({ error: 'Timesheet entry not found or cannot be rejected' });
    }

    res.json(entry);
  } catch (error) {
    console.error('Error rejecting timesheet entry:', error);
    res.status(500).json({ error: 'Failed to reject timesheet entry' });
  }
});

// GET /api/timesheets/pending-approvals/:managerId - Get pending approvals for a manager
router.get('/pending-approvals/:managerId', async (req, res) => {
  try {
    const entries = await TimesheetEntry.getPendingApprovals(req.params.managerId);
    res.json(entries);
  } catch (error) {
    console.error('Error fetching pending approvals:', error);
    res.status(500).json({ error: 'Failed to fetch pending approvals' });
  }
});

// GET /api/timesheets/weekly-hours/:employeeId - Get weekly hours for an employee
router.get('/weekly-hours/:employeeId', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const totalHours = await TimesheetEntry.getWeeklyHours(req.params.employeeId, startDate, endDate);
    res.json({ employeeId: req.params.employeeId, startDate, endDate, totalHours });
  } catch (error) {
    console.error('Error calculating weekly hours:', error);
    res.status(500).json({ error: 'Failed to calculate weekly hours' });
  }
});

module.exports = router;
