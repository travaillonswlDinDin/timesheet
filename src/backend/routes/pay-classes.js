const express = require('express');
const { body, validationResult } = require('express-validator');
const PayClass = require('../../database/models/PayClass-sqlserver');

const router = express.Router();

const validatePayClass = [
  body('pay_class_name').trim().isLength({ min: 1, max: 200 }).withMessage('Pay class name is required'),
  body('code').trim().isLength({ min: 1, max: 50 }).withMessage('Code is required'),
  body('company_ids').isArray({ min: 1 }).withMessage('At least one company is required'),
  body('company_ids.*').isUUID().withMessage('Valid company IDs are required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters')
];

router.get('/', async (req, res) => {
  try {
    const { companyId, isActive } = req.query;
    const filters = {};

    if (companyId) filters.companyId = companyId;
    if (isActive !== undefined) filters.isActive = isActive === 'true';

    const payClasses = await PayClass.findAll(filters);
    res.json(payClasses);
  } catch (error) {
    console.error('Error fetching pay classes:', error);
    res.status(500).json({ error: 'Failed to fetch pay classes' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const payClass = await PayClass.findById(req.params.id);

    if (!payClass) {
      return res.status(404).json({ error: 'Pay class not found' });
    }

    res.json(payClass);
  } catch (error) {
    console.error('Error fetching pay class:', error);
    res.status(500).json({ error: 'Failed to fetch pay class' });
  }
});

router.post('/', validatePayClass, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const created = await PayClass.create(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error('Error creating pay class:', error);
    res.status(500).json({ error: 'Failed to create pay class' });
  }
});

router.put('/:id', validatePayClass, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updated = await PayClass.update(req.params.id, req.body);

    if (!updated) {
      return res.status(404).json({ error: 'Pay class not found' });
    }

    res.json(updated);
  } catch (error) {
    console.error('Error updating pay class:', error);
    res.status(500).json({ error: 'Failed to update pay class' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await PayClass.delete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Pay class not found' });
    }

    res.json({ message: 'Pay class deleted successfully' });
  } catch (error) {
    console.error('Error deleting pay class:', error);
    res.status(500).json({ error: error.message || 'Failed to delete pay class' });
  }
});

module.exports = router;
