const express = require('express');
const { body, validationResult } = require('express-validator');
const Employee = require('../../database/models/Employee-sqlserver');

const router = express.Router();

const sqlGuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

// Validation middleware
const validateEmployee = [
  body('first_name').trim().isLength({ min: 1, max: 100 }).withMessage('First name is required'),
  body('last_name').trim().isLength({ min: 1, max: 100 }).withMessage('Last name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('employee_number').trim().isLength({ min: 1, max: 50 }).withMessage('Employee number is required'),
  body('employee_type').isIn(['FullTime', 'PartTime', 'Contractor', 'Intern']).withMessage('Valid employee type is required'),
  body('role').isIn(['Timesheet Submitter', 'Timesheet Approver']).withMessage('Valid role is required'),
  body('hire_date').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Valid hire date is required'),
  body('end_date').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Valid end date is required'),
  body('department').optional({ nullable: true }).isLength({ max: 100 }).withMessage('Department must be less than 100 characters'),
  body('trade_class_id').optional({ nullable: true, checkFalsy: true }).matches(sqlGuidRegex).withMessage('Valid trade class ID is required'),
  body('company_id').optional({ nullable: true, checkFalsy: true }).matches(sqlGuidRegex).withMessage('Valid company ID is required'),
  body('manager_id').optional({ nullable: true, checkFalsy: true }).matches(sqlGuidRegex).withMessage('Valid manager ID is required')
];

// GET /api/employees - Get all employees
router.get('/', async (req, res) => {
  try {
    const { employeeType, companyId, isActive } = req.query;
    const filters = {};
    
    if (employeeType) filters.employeeType = employeeType;
    if (companyId) filters.companyId = companyId;
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    
    const employees = await Employee.findAll(filters);
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// GET /api/employees/with-role-companies - Get all employees with role companies
router.get('/with-role-companies', async (req, res) => {
  try {
    const { employeeType, companyId, isActive } = req.query;
    const filters = {};
    if (employeeType) filters.employeeType = employeeType;
    if (companyId) filters.companyId = companyId;
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    const employees = await Employee.getAllWithRoleCompanies(filters);
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employees with role companies:', error);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// GET /api/employees/summary - Get employees with summary data
router.get('/summary', async (req, res) => {
  try {
    const employees = await Employee.getSummary();
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employee summary:', error);
    res.status(500).json({ error: 'Failed to fetch employee summary' });
  }
});

// GET /api/employees/contractors - Get all contractors
router.get('/contractors', async (req, res) => {
  try {
    const contractors = await Employee.getContractors();
    res.json(contractors);
  } catch (error) {
    console.error('Error fetching contractors:', error);
    res.status(500).json({ error: 'Failed to fetch contractors' });
  }
});

// GET /api/employees/fulltime - Get all full-time and part-time employees
router.get('/fulltime', async (req, res) => {
  try {
    const employees = await Employee.getFullTimeEmployees();
    res.json(employees);
  } catch (error) {
    console.error('Error fetching full-time employees:', error);
    res.status(500).json({ error: 'Failed to fetch full-time employees' });
  }
});

// GET /api/employees/role/:role - Get employees by role
router.get('/role/:role', async (req, res) => {
  try {
    const employees = await Employee.getByRole(req.params.role);
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employees by role:', error);
    res.status(500).json({ error: 'Failed to fetch employees by role' });
  }
});

// GET /api/employees/:id - Get employee by ID
router.get('/:id', async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json(employee);
  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ error: 'Failed to fetch employee' });
  }
});

// GET /api/employees/:id/subordinates - Get subordinates of a manager
router.get('/:id/subordinates', async (req, res) => {
  try {
    const subordinates = await Employee.getSubordinates(req.params.id);
    res.json(subordinates);
  } catch (error) {
    console.error('Error fetching subordinates:', error);
    res.status(500).json({ error: 'Failed to fetch subordinates' });
  }
});

// POST /api/employees - Create new employee
router.post('/', validateEmployee, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const employee = await Employee.create(req.body);
    res.status(201).json(employee);
  } catch (error) {
    console.error('Error creating employee:', error);
    if (error.message.includes('UNIQUE constraint')) {
      if (error.message.includes('email')) {
        return res.status(400).json({ error: 'Email already exists' });
      }
      if (error.message.includes('employee_number')) {
        return res.status(400).json({ error: 'Employee number already exists' });
      }
    }
    if (error.message.includes('All employees must be assigned to a company')) {
      return res.status(400).json({ error: 'Contractor must be assigned to a company' });
    }
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

// PUT /api/employees/:id - Update employee
router.put('/:id', validateEmployee, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const details = errors.array();
      console.error('Employee update validation failed:', details);
      return res.status(400).json({ errors: details });
    }

    const employee = await Employee.update(req.params.id, req.body);
    
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json(employee);
  } catch (error) {
    console.error('Error updating employee:', error);
    if (error.message.includes('UNIQUE constraint')) {
      if (error.message.includes('email')) {
        return res.status(400).json({ error: 'Email already exists' });
      }
      if (error.message.includes('employee_number')) {
        return res.status(400).json({ error: 'Employee number already exists' });
      }
    }
    if (error.message.includes('All employees must be assigned to a company')) {
      return res.status(400).json({ error: 'Contractor must be assigned to a company' });
    }
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

// DELETE /api/employees/:id - Delete employee
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Employee.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Error deleting employee:', error);
    if (error.message.includes('Cannot delete employee with timesheet entries')) {
      return res.status(400).json({ error: 'Cannot delete employee with timesheet entries' });
    }
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

// GET /api/employees/:id/role-companies - Get role companies for an employee
router.get('/:id/role-companies', async (req, res) => {
  try {
    const companies = await Employee.getRoleCompanies(req.params.id);
    res.json(companies);
  } catch (error) {
    console.error('Error fetching role companies:', error);
    res.status(500).json({ error: 'Failed to fetch role companies' });
  }
});

// PUT /api/employees/:id/role-companies - Set role companies for an employee
router.put('/:id/role-companies', async (req, res) => {
  try {
    const { company_ids } = req.body;
    if (!Array.isArray(company_ids)) {
      return res.status(400).json({ error: 'company_ids must be an array' });
    }
    const companies = await Employee.setRoleCompanies(req.params.id, company_ids);
    res.json(companies);
  } catch (error) {
    console.error('Error setting role companies:', error);
    res.status(500).json({ error: 'Failed to set role companies' });
  }
});

// GET /api/employees/:id/validate-contractor - Validate contractor setup
router.get('/:id/validate-contractor', async (req, res) => {
  try {
    const validation = await Employee.validateContractorSetup(req.params.id);
    res.json(validation);
  } catch (error) {
    console.error('Error validating contractor setup:', error);
    res.status(500).json({ error: 'Failed to validate contractor setup' });
  }
});

// GET /api/employees/company/:companyId/contractors - Get contractors by company
router.get('/company/:companyId/contractors', async (req, res) => {
  try {
    const contractors = await Employee.getContractorsByCompany(req.params.companyId);
    res.json(contractors);
  } catch (error) {
    console.error('Error fetching contractors by company:', error);
    res.status(500).json({ error: 'Failed to fetch contractors by company' });
  }
});

module.exports = router;
