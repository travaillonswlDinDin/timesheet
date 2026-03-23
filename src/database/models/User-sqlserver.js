const { executeQuery, sql } = require('../connection-sqlserver');
const bcrypt = require('bcryptjs');

class User {
  static async findAll(filters = {}) {
    let query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON u.company_id = c.company_id
    `;
    
    const conditions = [];
    const params = [];

    if (filters.userType) {
      conditions.push('u.user_type = @userType');
      params.push({ name: 'userType', value: filters.userType });
    }

    if (filters.companyId) {
      conditions.push('u.company_id = @companyId');
      params.push({ name: 'companyId', value: filters.companyId, type: sql.UniqueIdentifier });
    }

    if (filters.isActive !== undefined) {
      conditions.push('u.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (filters.hasEmployee !== undefined) {
      if (filters.hasEmployee) {
        conditions.push('u.employee_id IS NOT NULL');
      } else {
        conditions.push('u.employee_id IS NULL');
      }
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY u.user_type, u.username';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON u.company_id = c.company_id
      WHERE u.user_id = @id
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async findByUsername(username) {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.username = @username
    `;
    const result = await executeQuery(query, [
      { name: 'username', value: username }
    ]);
    return result[0];
  }

  static async findByEmail(email) {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.email = @email
    `;
    const result = await executeQuery(query, [
      { name: 'email', value: email }
    ]);
    return result[0];
  }

  static async create(userData) {
    const {
      username,
      email,
      password,
      user_type,
      employee_id,
      company_id
    } = userData;

    // Validate user type requirements
    if ((user_type === 'Employee' || user_type === 'Contractor') && !employee_id) {
      throw new Error('Employee and Contractor users must be associated with an employee record');
    }

    if (user_type === 'Admin' && employee_id) {
      throw new Error('Admin users should not be associated with employee records');
    }

    // Validate company assignment
    if (!company_id) {
      throw new Error('All users must be assigned to a company');
    }

    // Validate company exists and is active
    const companyCheck = await executeQuery(
      'SELECT company_id, is_active FROM companies WHERE company_id = @company_id',
      [{ name: 'company_id', value: company_id, type: sql.UniqueIdentifier }]
    );
    
    if (companyCheck.length === 0) {
      throw new Error('Specified company does not exist');
    }
    
    if (!companyCheck[0].is_active) {
      throw new Error('Cannot assign user to inactive company');
    }

    // Validate contractor setup if creating contractor user
    if (user_type === 'Contractor' && employee_id) {
      const employeeCheck = await executeQuery(
        'SELECT e.employee_type, e.company_id, c.is_active as company_active FROM employees e LEFT JOIN companies c ON e.company_id = c.company_id WHERE e.employee_id = @employeeId',
        [{ name: 'employeeId', value: employee_id, type: sql.UniqueIdentifier }]
      );
      
      if (employeeCheck.length === 0) {
        throw new Error('Associated employee not found');
      }
      
      const employee = employeeCheck[0];
      if (employee.employee_type !== 'Contractor') {
        throw new Error('Contractor users must be associated with contractor employees');
      }
      
      if (!employee.company_id) {
        throw new Error('Contractor must be assigned to a company before creating user account');
      }
      
      if (!employee.company_active) {
        throw new Error('Cannot create user for contractor assigned to inactive company');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (username, email, password_hash, user_type, employee_id, company_id)
      VALUES (@username, @email, @passwordHash, @user_type, @employeeId, @companyId);
      
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON u.company_id = c.company_id
      WHERE u.user_id = SCOPE_IDENTITY();
    `;

    const params = [
      { name: 'username', value: username },
      { name: 'email', value: email },
      { name: 'passwordHash', value: passwordHash },
      { name: 'user_type', value: user_type },
      { name: 'employeeId', value: employee_id, type: sql.UniqueIdentifier },
      { name: 'companyId', value: company_id, type: sql.UniqueIdentifier }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, userData) {
    const fields = [];
    const params = [];

    Object.entries(userData).forEach(([key, value]) => {
      if (value !== undefined && key !== 'password') {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (userData.password) {
      const passwordHash = await bcrypt.hash(userData.password, 10);
      fields.push('password_hash = @passwordHash');
      params.push({ name: 'passwordHash', value: passwordHash });
    }

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE users 
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE user_id = @id;
      
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.user_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    // Check if user has timesheet entries
    const timesheetCheck = await executeQuery(
      `SELECT COUNT(*) as count 
       FROM timesheet_entries te 
       JOIN users u ON te.employee_id = u.employee_id 
       WHERE u.user_id = @id`,
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (timesheetCheck[0].count > 0) {
      throw new Error('Cannot delete user with timesheet entries');
    }

    const query = 'DELETE FROM users WHERE user_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async authenticate(username, password) {
    const user = await this.findByUsername(username);
    
    if (!user || !user.is_active) {
      return null;
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!isValidPassword) {
      return null;
    }

    // Update last login
    await executeQuery(
      'UPDATE users SET last_login = GETDATE() WHERE user_id = @id',
      [{ name: 'id', value: user.user_id, type: sql.UniqueIdentifier }]
    );

    // Remove password hash from returned object
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  static async updateLastLogin(userId) {
    await executeQuery(
      'UPDATE users SET last_login = GETDATE() WHERE user_id = @id',
      [{ name: 'id', value: userId, type: sql.UniqueIdentifier }]
    );
  }

  static async getActiveUsers() {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.is_active = 1
      ORDER BY u.user_type, u.username
    `;
    return await executeQuery(query);
  }

  static async getUsersByType(userType) {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.user_type = @userType AND u.is_active = 1
      ORDER BY u.username
    `;
    return await executeQuery(query, [
      { name: 'userType', value: userType }
    ]);
  }

  static async getContractorUsers() {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             e.hire_date, e.end_date, e.hourly_rate,
             c.company_name, c.contact_email as company_contact
      FROM users u
      JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.user_type = 'Contractor' AND u.is_active = 1 AND e.is_active = 1
      ORDER BY c.company_name, e.last_name, e.first_name
    `;
    return await executeQuery(query);
  }

  static async getEmployeeUsers() {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             e.hire_date, e.hourly_rate,
             c.company_name, c.contact_email as company_contact
      FROM users u
      JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.user_type = 'Employee' AND u.is_active = 1 AND e.is_active = 1
      ORDER BY e.department, e.last_name, e.first_name
    `;
    return await executeQuery(query);
  }

  static async getSummary() {
    const query = 'SELECT * FROM user_summary ORDER BY user_type, username';
    return await executeQuery(query);
  }

  static async getUserStats() {
    const query = `
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_users,
        COUNT(CASE WHEN user_type = 'Admin' THEN 1 END) as admin_users,
        COUNT(CASE WHEN user_type = 'Employee' THEN 1 END) as employee_users,
        COUNT(CASE WHEN user_type = 'Contractor' THEN 1 END) as contractor_users,
        COUNT(CASE WHEN last_login IS NOT NULL THEN 1 END) as users_with_logins,
        COUNT(CASE WHEN employee_id IS NOT NULL THEN 1 END) as users_with_employees
      FROM users
    `;
    const result = await executeQuery(query);
    return result[0];
  }

  static async searchUsers(searchTerm) {
    const query = `
      SELECT u.*, e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department,
             c.company_name, c.contact_email as company_contact
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.is_active = 1
      AND (
        u.username LIKE @search 
        OR u.email LIKE @search
        OR e.first_name LIKE @search
        OR e.last_name LIKE @search
        OR e.employee_number LIKE @search
        OR c.company_name LIKE @search
      )
      ORDER BY u.user_type, u.username
    `;
    return await executeQuery(query, [
      { name: 'search', value: `%${searchTerm}%` }
    ]);
  }

  static async getContractorsByCompany(companyId) {
    const query = `
      SELECT u.user_id, u.username, u.email, u.user_type, u.last_login, u.is_active,
             e.employee_id, e.first_name, e.last_name, e.employee_number, e.role, e.hourly_rate,
             c.company_name, c.contact_email as company_contact,
             COUNT(te.entry_id) as total_entries,
             ISNULL(SUM(te.hours_worked), 0) as total_hours
      FROM users u
      INNER JOIN employees e ON u.employee_id = e.employee_id
      INNER JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      WHERE u.user_type = 'Contractor' AND e.company_id = @companyId AND u.is_active = 1 AND e.is_active = 1
      GROUP BY u.user_id, u.username, u.email, u.user_type, u.last_login, u.is_active,
               e.employee_id, e.first_name, e.last_name, e.employee_number, e.role, e.hourly_rate,
               c.company_name, c.contact_email
      ORDER BY e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
  }

  static async validateUserEmployeeSetup(userId) {
    const query = `
      SELECT u.user_id, u.user_type, u.employee_id,
             e.employee_type, e.company_id, e.first_name, e.last_name,
             c.company_name, c.is_active as company_active
      FROM users u
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE u.user_id = @userId
    `;
    const result = await executeQuery(query, [
      { name: 'userId', value: userId, type: sql.UniqueIdentifier }
    ]);
    
    if (result.length === 0) {
      return {
        isValid: false,
        error: "User not found"
      };
    }
    
    const user = result[0];
    
    if (user.user_type === 'Contractor') {
      if (!user.employee_id) {
        return {
          isValid: false,
          error: "Contractor users must be associated with an employee record"
        };
      }
      
      if (user.employee_type !== 'Contractor') {
        return {
          isValid: false,
          error: "Contractor users must be associated with contractor employees"
        };
      }
      
      if (!user.company_id) {
        return {
          isValid: false,
          error: "Contractor must be assigned to a company"
        };
      }
      
      if (!user.company_active) {
        return {
          isValid: false,
          error: "Contractor is assigned to an inactive company",
          companyStatus: "Inactive",
          companyName: user.company_name
        };
      }
      
      return {
        isValid: true,
        company: user.company_name,
        companyStatus: "Active",
        employeeName: `${user.first_name} ${user.last_name}`
      };
    }
    
    if ((user.user_type === 'Employee' || user.user_type === 'Contractor') && !user.employee_id) {
      return {
        isValid: false,
        error: `${user.user_type} users must be associated with an employee record`
      };
    }
    
    return {
      isValid: true,
      message: "User setup is valid"
    };
  }
}

module.exports = User;
