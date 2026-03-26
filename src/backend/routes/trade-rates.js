const express = require('express');
const { body, validationResult } = require('express-validator');
const TradeRate = require('../../database/models/TradeRate-sqlserver');

const router = express.Router();

const validateTradeRate = [
  body('trade_rate_name').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Trade rate name must be less than 200 characters'),
  body('trade_class_id').isUUID().withMessage('Valid trade class ID is required'),
  body('pay_class_id').isUUID().withMessage('Valid pay class ID is required'),
  body('pay_code').trim().isLength({ min: 1, max: 50 }).withMessage('Pay code is required'),
  body('rate_cost').isFloat({ min: 0.01 }).withMessage('Rate cost must be greater than 0'),
  body('effective_date').isISO8601().withMessage('Valid effective date is required'),
  body('end_date').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('End date must be a valid date')
];

router.get('/', async (req, res) => {
  try {
    const { tradeClassId, payClassId, isActive } = req.query;
    const filters = {};

    if (tradeClassId) filters.tradeClassId = tradeClassId;
    if (payClassId) filters.payClassId = payClassId;
    if (isActive !== undefined) filters.isActive = isActive === 'true';

    const tradeRates = await TradeRate.findAll(filters);
    res.json(tradeRates);
  } catch (error) {
    console.error('Error fetching trade rates:', error);
    res.status(500).json({ error: 'Failed to fetch trade rates' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const tradeRate = await TradeRate.findById(req.params.id);

    if (!tradeRate) {
      return res.status(404).json({ error: 'Trade rate not found' });
    }

    res.json(tradeRate);
  } catch (error) {
    console.error('Error fetching trade rate:', error);
    res.status(500).json({ error: 'Failed to fetch trade rate' });
  }
});

router.post('/', validateTradeRate, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const created = await TradeRate.create(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error('Error creating trade rate:', error);
    res.status(500).json({ error: 'Failed to create trade rate' });
  }
});

router.put('/:id', validateTradeRate, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updated = await TradeRate.update(req.params.id, req.body);

    if (!updated) {
      return res.status(404).json({ error: 'Trade rate not found' });
    }

    res.json(updated);
  } catch (error) {
    console.error('Error updating trade rate:', error);
    res.status(500).json({ error: 'Failed to update trade rate' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await TradeRate.delete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Trade rate not found' });
    }

    res.json({ message: 'Trade rate deleted successfully' });
  } catch (error) {
    console.error('Error deleting trade rate:', error);
    res.status(500).json({ error: 'Failed to delete trade rate' });
  }
});

module.exports = router;
