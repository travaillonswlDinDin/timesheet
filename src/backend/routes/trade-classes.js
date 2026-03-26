const express = require('express');
const { body, validationResult } = require('express-validator');
const TradeClass = require('../../database/models/TradeClass-sqlserver');

const router = express.Router();

const validateTradeClass = [
  body('trade_class_name').trim().isLength({ min: 1, max: 200 }).withMessage('Trade class name is required'),
  body('code').trim().isLength({ min: 1, max: 50 }).withMessage('Code is required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters')
];

router.get('/', async (req, res) => {
  try {
    const { isActive, search } = req.query;
    const filters = {};

    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (search) filters.search = search;

    const tradeClasses = await TradeClass.findAll(filters);
    res.json(tradeClasses);
  } catch (error) {
    console.error('Error fetching trade classes:', error);
    res.status(500).json({ error: 'Failed to fetch trade classes' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const tradeClass = await TradeClass.findById(req.params.id);

    if (!tradeClass) {
      return res.status(404).json({ error: 'Trade class not found' });
    }

    res.json(tradeClass);
  } catch (error) {
    console.error('Error fetching trade class:', error);
    res.status(500).json({ error: 'Failed to fetch trade class' });
  }
});

router.post('/', validateTradeClass, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const created = await TradeClass.create(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error('Error creating trade class:', error);
    res.status(500).json({ error: 'Failed to create trade class' });
  }
});

router.put('/:id', validateTradeClass, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updated = await TradeClass.update(req.params.id, req.body);

    if (!updated) {
      return res.status(404).json({ error: 'Trade class not found' });
    }

    res.json(updated);
  } catch (error) {
    console.error('Error updating trade class:', error);
    res.status(500).json({ error: 'Failed to update trade class' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await TradeClass.delete(req.params.id);

    if (!result.found) {
      return res.status(404).json({ error: 'Trade class not found' });
    }

    res.json({ message: 'Trade class deleted successfully', deleted: true });
  } catch (error) {
    console.error('Error deleting trade class:', error);
    res.status(500).json({ error: error.message || 'Failed to delete trade class' });
  }
});

module.exports = router;
