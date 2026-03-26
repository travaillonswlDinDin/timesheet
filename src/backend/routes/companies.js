const express = require('express');
const { body, validationResult } = require('express-validator');
const Company = require('../../database/models/Company-sqlserver');

const router = express.Router();

// Validation middleware
const validateCompany = [
  body('company_name').trim().isLength({ min: 1, max: 200 }).withMessage('Company name is required'),
  body('contact_email').isEmail().withMessage('Valid contact email is required'),
  body('contact_phone').optional().isLength({ max: 50 }).withMessage('Contact phone must be less than 50 characters'),
  body('address').optional().isLength({ max: 1000 }).withMessage('Address must be less than 1000 characters'),
  body('reporting_department').optional({ nullable: true }).isLength({ max: 100 }).withMessage('Reporting department must be less than 100 characters')
];

// GET /api/companies/with-contractor-stats - Get all companies with contractor statistics
router.get('/with-contractor-stats', async (req, res) => {
  try {
    const companies = await Company.getAllCompaniesWithContractorStats();
    res.json(companies);
  } catch (error) {
    console.error('Error fetching companies with contractor stats:', error);
    res.status(500).json({ error: 'Failed to fetch companies with contractor stats' });
  }
});

// GET /api/companies/active - Get active companies
router.get('/active', async (req, res) => {
  try {
    const companies = await Company.getActiveCompanies();
    res.json(companies);
  } catch (error) {
    console.error('Error fetching active companies:', error);
    res.status(500).json({ error: 'Failed to fetch active companies' });
  }
});

// GET /api/companies - Get all companies
router.get('/', async (req, res) => {
  try {
    const { active } = req.query;
    const filters = {};
    
    if (active !== undefined) {
      filters.isActive = active === 'true';
    }
    
    const companies = active !== undefined ? 
      await Company.getActiveCompanies() : 
      await Company.findAll();
    
    res.json(companies);
  } catch (error) {
    console.error('Error fetching companies:', error);
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

// GET /api/companies/summary - Get companies with summary data
router.get('/summary', async (req, res) => {
  try {
    const companies = await Company.getSummary();
    res.json(companies);
  } catch (error) {
    console.error('Error fetching company summary:', error);
    res.status(500).json({ error: 'Failed to fetch company summary' });
  }
});

// GET /api/companies/:id - Get company by ID
router.get('/:id', async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }
    
    res.json(company);
  } catch (error) {
    console.error('Error fetching company:', error);
    res.status(500).json({ error: 'Failed to fetch company' });
  }
});

// GET /api/companies/:id/contractors - Get contractors for a company
router.get('/:id/contractors', async (req, res) => {
  try {
    const contractors = await Company.getContractors(req.params.id);
    res.json(contractors);
  } catch (error) {
    console.error('Error fetching contractors:', error);
    res.status(500).json({ error: 'Failed to fetch contractors' });
  }
});

// POST /api/companies - Create new company
router.post('/', validateCompany, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const company = await Company.create(req.body);
    res.status(201).json(company);
  } catch (error) {
    console.error('Error creating company:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Company name already exists' });
    }
    res.status(500).json({ error: 'Failed to create company' });
  }
});

// PUT /api/companies/:id - Update company
router.put('/:id', validateCompany, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const company = await Company.update(req.params.id, req.body);
    
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }
    
    res.json(company);
  } catch (error) {
    console.error('Error updating company:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Company name already exists' });
    }
    res.status(500).json({ error: 'Failed to update company' });
  }
});

// DELETE /api/companies/:id - Delete company
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Company.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Company not found' });
    }
    
    res.json({ message: 'Company deleted successfully' });
  } catch (error) {
    console.error('Error deleting company:', error);
    if (error.message.includes('Cannot delete company with active contractors')) {
      return res.status(400).json({ error: 'Cannot delete company with active contractors' });
    }
    res.status(500).json({ error: 'Failed to delete company' });
  }
});

// GET /api/companies/:id/contractors - Get contractors for a specific company
router.get('/:id/contractors', async (req, res) => {
  try {
    const contractors = await Company.getContractors(req.params.id);
    res.json(contractors);
  } catch (error) {
    console.error('Error fetching company contractors:', error);
    res.status(500).json({ error: 'Failed to fetch company contractors' });
  }
});

// GET /api/companies/:id/contractor-stats - Get contractor statistics for a company
router.get('/:id/contractor-stats', async (req, res) => {
  try {
    const stats = await Company.getContractorsByCompany(req.params.id);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching contractor stats:', error);
    res.status(500).json({ error: 'Failed to fetch contractor stats' });
  }
});

module.exports = router;
