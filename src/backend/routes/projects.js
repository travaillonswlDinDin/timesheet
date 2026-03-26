const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../../database/models/Project-sqlserver');

const router = express.Router();

// Validation middleware
const validateProject = [
  body('project_name').trim().isLength({ min: 1, max: 200 }).withMessage('Project name is required'),
  body('project_code').trim().isLength({ min: 1, max: 50 }).withMessage('Project code is required'),
  body('company_id').optional({ nullable: true, checkFalsy: true }).isUUID().withMessage('Valid company ID is required'),
  body('start_date').isISO8601().withMessage('Valid start date is required'),
  body('end_date').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Valid end date is required'),
  body('budget').optional({ nullable: true, checkFalsy: true }).isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
  body('client_name').optional({ nullable: true }).trim().isLength({ max: 200 })
];

// GET /api/projects - List all projects
router.get('/', async (req, res) => {
  try {
    const projects = await Project.findAll();
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// GET /api/projects/active - Get active projects only
router.get('/active', async (req, res) => {
  try {
    const projects = await Project.getActiveProjects();
    res.json(projects);
  } catch (error) {
    console.error('Error fetching active projects:', error);
    res.status(500).json({ error: 'Failed to fetch active projects' });
  }
});

// GET /api/projects/summary - Get project summary with hours and costs
router.get('/summary', async (req, res) => {
  try {
    const summary = await Project.getSummary();
    res.json(summary);
  } catch (error) {
    console.error('Error fetching project summary:', error);
    res.status(500).json({ error: 'Failed to fetch project summary' });
  }
});

// GET /api/projects/:id - Get project by ID
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// POST /api/projects - Create new project
router.post('/', validateProject, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if project code already exists
    const existingProject = await Project.findByCode(req.body.project_code);
    if (existingProject) {
      return res.status(400).json({ error: 'Project code already exists' });
    }

    const project = await Project.create(req.body);
    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// PUT /api/projects/:id - Update project
router.put('/:id', validateProject, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const project = await Project.update(req.params.id, req.body);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// DELETE /api/projects/:id - Delete project
router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.delete(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// GET /api/projects/:id/assignments - Get project assignments
router.get('/:id/assignments', async (req, res) => {
  try {
    const assignments = await Project.getAssignments(req.params.id);
    res.json(assignments);
  } catch (error) {
    console.error('Error fetching project assignments:', error);
    res.status(500).json({ error: 'Failed to fetch project assignments' });
  }
});

// POST /api/projects/:id/assign - Assign employee to project
router.post('/:id/assign', async (req, res) => {
  try {
    const { employeeId, role } = req.body;
    if (!employeeId) {
      return res.status(400).json({ error: 'Employee ID is required' });
    }

    const assignment = await Project.assignEmployee(req.params.id, employeeId, role || 'Team Member');
    res.status(201).json(assignment);
  } catch (error) {
    console.error('Error assigning employee to project:', error);
    res.status(500).json({ error: 'Failed to assign employee to project' });
  }
});

// DELETE /api/projects/:id/assign/:employeeId - Remove employee from project
router.delete('/:id/assign/:employeeId', async (req, res) => {
  try {
    const assignment = await Project.removeEmployee(req.params.id, req.params.employeeId);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    res.json({ message: 'Employee removed from project successfully' });
  } catch (error) {
    console.error('Error removing employee from project:', error);
    res.status(500).json({ error: 'Failed to remove employee from project' });
  }
});

// GET /api/projects/:id/utilization - Get project utilization metrics
router.get('/:id/utilization', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const utilization = await Project.getUtilization(req.params.id, startDate, endDate);
    if (!utilization) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(utilization);
  } catch (error) {
    console.error('Error fetching project utilization:', error);
    res.status(500).json({ error: 'Failed to fetch project utilization' });
  }
});

module.exports = router;
