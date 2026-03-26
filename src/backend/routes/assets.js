const express = require('express');
const { body, validationResult } = require('express-validator');
const Asset = require('../../database/models/Asset-sqlserver');

const router = express.Router();

// Validation middleware
const validateAsset = [
  body('name').trim().isLength({ min: 1, max: 200 }).withMessage('Asset name is required'),
  body('resource').optional({ values: 'falsy' }).isLength({ max: 200 }).withMessage('Resource must be less than 200 characters'),
  body('rate').isFloat({ min: 0 }).withMessage('Rate must be a positive number'),
  body('rate_code').optional({ values: 'falsy' }).isLength({ max: 50 }).withMessage('Rate code must be less than 50 characters'),
  body('company_id').isUUID().withMessage('Valid company ID is required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters')
];

// GET /api/assets - Get all assets
router.get('/', async (req, res) => {
  try {
    const { companyId, rateCode, isActive, search } = req.query;
    const filters = {};
    
    if (companyId) filters.companyId = companyId;
    if (rateCode) filters.rateCode = rateCode;
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (search) filters.search = search;
    
    const assets = await Asset.findAll(filters);
    res.json(assets);
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({ error: 'Failed to fetch assets' });
  }
});

// GET /api/assets/summary - Get assets with summary data
router.get('/summary', async (req, res) => {
  try {
    const assets = await Asset.getSummary();
    res.json(assets);
  } catch (error) {
    console.error('Error fetching asset summary:', error);
    res.status(500).json({ error: 'Failed to fetch asset summary' });
  }
});

// GET /api/assets/active - Get only active assets
router.get('/active', async (req, res) => {
  try {
    const assets = await Asset.getActiveAssets();
    res.json(assets);
  } catch (error) {
    console.error('Error fetching active assets:', error);
    res.status(500).json({ error: 'Failed to fetch active assets' });
  }
});

// GET /api/assets/stats - Get asset statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await Asset.getAssetStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching asset stats:', error);
    res.status(500).json({ error: 'Failed to fetch asset stats' });
  }
});

// GET /api/assets/rate-codes - Get rate codes with counts
router.get('/rate-codes', async (req, res) => {
  try {
    const rateCodes = await Asset.getRateCodes();
    res.json(rateCodes);
  } catch (error) {
    console.error('Error fetching rate codes:', error);
    res.status(500).json({ error: 'Failed to fetch rate codes' });
  }
});

// GET /api/assets/search/:term - Search assets
router.get('/search/:term', async (req, res) => {
  try {
    const assets = await Asset.searchAssets(req.params.term);
    res.json(assets);
  } catch (error) {
    console.error('Error searching assets:', error);
    res.status(500).json({ error: 'Failed to search assets' });
  }
});

// GET /api/assets/company/:companyId - Get assets by company
router.get('/company/:companyId', async (req, res) => {
  try {
    const assets = await Asset.getAssetsByCompany(req.params.companyId);
    res.json(assets);
  } catch (error) {
    console.error('Error fetching assets by company:', error);
    res.status(500).json({ error: 'Failed to fetch assets by company' });
  }
});

// GET /api/assets/rate-code/:rateCode - Get assets by rate code
router.get('/rate-code/:rateCode', async (req, res) => {
  try {
    const assets = await Asset.getAssetsByRateCode(req.params.rateCode);
    res.json(assets);
  } catch (error) {
    console.error('Error fetching assets by rate code:', error);
    res.status(500).json({ error: 'Failed to fetch assets by rate code' });
  }
});

// GET /api/assets/:id - Get asset by ID
router.get('/:id', async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    res.json(asset);
  } catch (error) {
    console.error('Error fetching asset:', error);
    res.status(500).json({ error: 'Failed to fetch asset' });
  }
});

// POST /api/assets - Create new asset
router.post('/', validateAsset, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const asset = await Asset.create(req.body);
    res.status(201).json(asset);
  } catch (error) {
    console.error('Error creating asset:', error);
    if (error.message.includes('FOREIGN KEY constraint')) {
      return res.status(400).json({ error: 'Invalid company ID' });
    }
    res.status(500).json({ error: 'Failed to create asset' });
  }
});

// PUT /api/assets/:id - Update asset
router.put('/:id', validateAsset, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const asset = await Asset.update(req.params.id, req.body);
    
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    res.json(asset);
  } catch (error) {
    console.error('Error updating asset:', error);
    if (error.message.includes('FOREIGN KEY constraint')) {
      return res.status(400).json({ error: 'Invalid company ID' });
    }
    res.status(500).json({ error: 'Failed to update asset' });
  }
});

// DELETE /api/assets/:id - Delete asset
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Asset.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    console.error('Error deleting asset:', error);
    res.status(500).json({ error: 'Failed to delete asset' });
  }
});

module.exports = router;
