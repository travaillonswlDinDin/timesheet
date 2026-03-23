const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../../database/models/User-sqlserver');

const router = express.Router();

// Validation middleware
const validateUser = [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('user_type').isIn(['Employee', 'Contractor', 'Admin']).withMessage('Valid user type is required'),
  body('employee_id').optional().isUUID().withMessage('Valid employee ID is required')
];

const validateUserUpdate = [
  body('username').optional().trim().isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('user_type').optional().isIn(['Employee', 'Contractor', 'Admin']).withMessage('Valid user type is required'),
  body('employee_id').optional().isUUID().withMessage('Valid employee ID is required')
];

// POST /api/users/authenticate - Authenticate user
router.post('/authenticate', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await User.authenticate(username, password);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json({ 
      message: 'Authentication successful',
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
        user_type: user.user_type,
        employee_id: user.employee_id,
        first_name: user.first_name,
        last_name: user.last_name,
        company_name: user.company_name,
        last_login: user.last_login
      }
    });
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// GET /api/users - Get all users
router.get('/', async (req, res) => {
  try {
    const { userType, isActive, hasEmployee } = req.query;
    const filters = {};
    
    if (userType) filters.userType = userType;
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (hasEmployee !== undefined) filters.hasEmployee = hasEmployee === 'true';
    
    const users = await User.findAll(filters);
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/users/summary - Get users with summary data
router.get('/summary', async (req, res) => {
  try {
    const users = await User.getSummary();
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error fetching user summary:', error);
    res.status(500).json({ error: 'Failed to fetch user summary' });
  }
});

// GET /api/users/active - Get only active users
router.get('/active', async (req, res) => {
  try {
    const users = await User.getActiveUsers();
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error fetching active users:', error);
    res.status(500).json({ error: 'Failed to fetch active users' });
  }
});

// GET /api/users/stats - Get user statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await User.getUserStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ error: 'Failed to fetch user stats' });
  }
});

// GET /api/users/contractors - Get contractor users
router.get('/contractors', async (req, res) => {
  try {
    const users = await User.getContractorUsers();
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error fetching contractor users:', error);
    res.status(500).json({ error: 'Failed to fetch contractor users' });
  }
});

// GET /api/users/employees - Get employee users
router.get('/employees', async (req, res) => {
  try {
    const users = await User.getEmployeeUsers();
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error fetching employee users:', error);
    res.status(500).json({ error: 'Failed to fetch employee users' });
  }
});

// GET /api/users/type/:userType - Get users by type
router.get('/type/:userType', async (req, res) => {
  try {
    const users = await User.getUsersByType(req.params.userType);
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error fetching users by type:', error);
    res.status(500).json({ error: 'Failed to fetch users by type' });
  }
});

// GET /api/users/search/:term - Search users
router.get('/search/:term', async (req, res) => {
  try {
    const users = await User.searchUsers(req.params.term);
    
    // Remove password hashes from response
    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// GET /api/users/:id - Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove password hash from response
    const { password_hash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// POST /api/users - Create new user
router.post('/', validateUser, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if username or email already exists
    const existingUserByUsername = await User.findByUsername(req.body.username);
    if (existingUserByUsername) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const existingUserByEmail = await User.findByEmail(req.body.email);
    if (existingUserByEmail) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const user = await User.create(req.body);
    
    // Remove password hash from response
    const { password_hash, ...userWithoutPassword } = user;
    
    res.status(201).json(userWithoutPassword);
  } catch (error) {
    console.error('Error creating user:', error);
    if (error.message.includes('must be associated with an employee record')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.message.includes('should not be associated with employee records')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// PUT /api/users/:id - Update user
router.put('/:id', validateUserUpdate, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if username or email already exists (excluding current user)
    if (req.body.username) {
      const existingUserByUsername = await User.findByUsername(req.body.username);
      if (existingUserByUsername && existingUserByUsername.user_id !== req.params.id) {
        return res.status(400).json({ error: 'Username already exists' });
      }
    }

    if (req.body.email) {
      const existingUserByEmail = await User.findByEmail(req.body.email);
      if (existingUserByEmail && existingUserByEmail.user_id !== req.params.id) {
        return res.status(400).json({ error: 'Email already exists' });
      }
    }

    const user = await User.update(req.params.id, req.body);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove password hash from response
    const { password_hash, ...userWithoutPassword } = user;
    
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// DELETE /api/users/:id - Delete user
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await User.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    if (error.message.includes('Cannot delete user with timesheet entries')) {
      return res.status(400).json({ error: 'Cannot delete user with timesheet entries' });
    }
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// GET /api/users/:id/validate-setup - Validate user-employee setup
router.get('/:id/validate-setup', async (req, res) => {
  try {
    const validation = await User.validateUserEmployeeSetup(req.params.id);
    res.json(validation);
  } catch (error) {
    console.error('Error validating user setup:', error);
    res.status(500).json({ error: 'Failed to validate user setup' });
  }
});

// GET /api/users/company/:companyId/contractors - Get contractor users by company
router.get('/company/:companyId/contractors', async (req, res) => {
  try {
    const contractors = await User.getContractorsByCompany(req.params.companyId);
    
    // Remove password hashes from response
    const contractorsWithoutPasswords = contractors.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json(contractorsWithoutPasswords);
  } catch (error) {
    console.error('Error fetching contractor users by company:', error);
    res.status(500).json({ error: 'Failed to fetch contractor users by company' });
  }
});

module.exports = router;
