const { executeQuery, executeStoredProcedure, sql } = require('../connection-sqlserver');

class Employee {
  static async findAll(filters = {}) {
    let query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact, tc.trade_class_name
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
    `;
    
    const conditions = [];
    const params = [];

    if (filters.employeeType) {
      conditions.push('e.employee_type = @employeeType');
      params.push({ name: 'employeeType', value: filters.employeeType });
    }

    if (filters.companyId) {
      conditions.push('e.company_id = @companyId');
      params.push({ name: 'companyId', value: filters.companyId, type: sql.UniqueIdentifier });
    }

    if (filters.isActive !== undefined) {
      conditions.push('e.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY e.last_name, e.first_name';

    try {
      return await executeQuery(query, params);
    } catch (error) {
      if (!String(error.message || '').toLowerCase().includes('trade_class_id')) {
        throw error;
      }

      let fallbackQuery = `
        SELECT e.*, c.company_name, c.contact_email as company_contact, NULL as trade_class_name
        FROM employees e
        LEFT JOIN companies c ON e.company_id = c.company_id
      `;

      if (conditions.length > 0) {
        fallbackQuery += ` WHERE ${conditions.join(' AND ')}`;
      }

      fallbackQuery += ' ORDER BY e.last_name, e.first_name';
      return await executeQuery(fallbackQuery, params);
    }
  }

  static async findById(id) {
    const query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact, tc.trade_class_name
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
      WHERE e.employee_id = @id
    `;

    const params = [{ name: 'id', value: id, type: sql.UniqueIdentifier }];

    try {
      const result = await executeQuery(query, params);
      return result[0];
    } catch (error) {
      if (!String(error.message || '').toLowerCase().includes('trade_class_id')) {
        throw error;
      }

      const fallbackQuery = `
        SELECT e.*, c.company_name, c.contact_email as company_contact, NULL as trade_class_name
        FROM employees e
        LEFT JOIN companies c ON e.company_id = c.company_id
        WHERE e.employee_id = @id
      `;
      const result = await executeQuery(fallbackQuery, params);
      return result[0];
    }
  }

  static async findByEmail(email) {
    const query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact, tc.trade_class_name
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
      WHERE e.email = @email
    `;

    const params = [{ name: 'email', value: email }];

    try {
      const result = await executeQuery(query, params);
      return result[0];
    } catch (error) {
      if (!String(error.message || '').toLowerCase().includes('trade_class_id')) {
        throw error;
      }

      const fallbackQuery = `
        SELECT e.*, c.company_name, c.contact_email as company_contact, NULL as trade_class_name
        FROM employees e
        LEFT JOIN companies c ON e.company_id = c.company_id
        WHERE e.email = @email
      `;
      const result = await executeQuery(fallbackQuery, params);
      return result[0];
    }
  }

  static async resolveHourlyRate(companyId, tradeClassId, asOfDate = null) {
    if (!companyId || !tradeClassId) {
      return null;
    }

    const query = `
      SELECT TOP 1 tr.rate_cost
      FROM trade_rates tr
      INNER JOIN pay_classes pc ON tr.pay_class_id = pc.pay_class_id
      INNER JOIN pay_class_companies pcc ON pc.pay_class_id = pcc.pay_class_id AND pcc.company_id = @company_id
      WHERE tr.trade_class_id = @trade_class_id
        AND tr.is_active = 1
        AND pc.is_active = 1
        AND (pc.code = 'REG' OR pc.pay_class_name = 'Regular')
        AND tr.effective_date <= @as_of_date
        AND (tr.end_date IS NULL OR tr.end_date >= @as_of_date)
      ORDER BY tr.effective_date DESC, tr.created_date DESC
    `;

    const result = await executeQuery(query, [
      { name: 'trade_class_id', value: tradeClassId, type: sql.UniqueIdentifier },
      { name: 'company_id', value: companyId, type: sql.UniqueIdentifier },
      { name: 'as_of_date', value: asOfDate || new Date(), type: sql.Date }
    ]);

    if (result.length === 0) {
      return null;
    }

    return Number(result[0].rate_cost);
  }

  static async create(employeeData) {
    const {
      first_name,
      last_name,
      email,
      employee_number,
      employee_type,
      role,
      company_id,
      trade_class_id,
      hire_date,
      end_date,
      department,
      manager_id
    } = employeeData;

    const resolvedHourlyRate = await this.resolveHourlyRate(company_id, trade_class_id, hire_date);
    const normalizedHourlyRate = resolvedHourlyRate ?? 0;

    // All employees must have a company assignment
    if (!company_id) {
      throw new Error('All employees must be assigned to a company');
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
      throw new Error('Cannot assign employee to inactive company');
    }

    const query = `
      INSERT INTO employees (first_name, last_name, email, employee_number, employee_type, role, company_id, trade_class_id, hire_date, end_date, hourly_rate, department, manager_id)
      OUTPUT INSERTED.employee_id
      VALUES (@first_name, @last_name, @email, @employee_number, @employee_type, @role, @company_id, @trade_class_id, @hire_date, @end_date, @hourly_rate, @department, @manager_id);
    `;

    const params = [
      { name: 'first_name', value: first_name },
      { name: 'last_name', value: last_name },
      { name: 'email', value: email },
      { name: 'employee_number', value: employee_number },
      { name: 'employee_type', value: employee_type },
      { name: 'role', value: role },
      { name: 'company_id', value: company_id, type: sql.UniqueIdentifier },
      { name: 'trade_class_id', value: trade_class_id || null, type: sql.UniqueIdentifier },
      { name: 'hire_date', value: hire_date, type: sql.Date },
      { name: 'end_date', value: end_date, type: sql.Date },
      { name: 'hourly_rate', value: normalizedHourlyRate, type: sql.Decimal(10, 2) },
      { name: 'department', value: department },
      { name: 'manager_id', value: manager_id, type: sql.UniqueIdentifier }
    ];

    const result = await executeQuery(query, params);
    return this.findById(result[0].employee_id);
  }

  static async delete(id) {
    // Check if employee has timesheet entries
    const timesheetCheck = await executeQuery(
      'SELECT COUNT(*) as count FROM timesheet_entries WHERE employee_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (timesheetCheck[0].count > 0) {
      throw new Error('Cannot delete employee with timesheet entries');
    }

    const query = 'DELETE FROM employees WHERE employee_id = @id; SELECT @@ROWCOUNT as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0 && Number(result[0].deleted) > 0;
  }

  static async getSubordinates(managerId) {
    const query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE e.manager_id = @managerId 
      ORDER BY e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'managerId', value: managerId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getSummary() {
    const query = `
      SELECT 
        e.employee_id,
        e.first_name,
        e.last_name,
        e.email,
        e.employee_number,
        e.employee_type,
        e.role,
        e.hourly_rate,
        e.department,
        e.hire_date,
        e.end_date,
        e.company_id,
        c.company_name,
        c.contact_email as company_contact,
        tc.trade_class_name,
        u.user_id,
        u.username,
        u.user_type as user_account_type,
        u.last_login,
        COUNT(te.entry_id) as total_entries,
        ISNULL(SUM(te.hours_worked), 0) as total_hours,
        e.is_active,
        e.created_at,
        e.updated_at
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
      LEFT JOIN users u ON e.employee_id = u.employee_id
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      GROUP BY 
        e.employee_id,
        e.first_name,
        e.last_name,
        e.email,
        e.employee_number,
        e.employee_type,
        e.role,
        e.hourly_rate,
        e.department,
        e.hire_date,
        e.end_date,
        e.company_id,
        c.company_name,
        c.contact_email,
        tc.trade_class_name,
        u.user_id,
        u.username,
        u.user_type,
        u.last_login,
        e.is_active,
        e.created_at,
        e.updated_at
      ORDER BY e.last_name, e.first_name;
    `;

    try {
      return await executeQuery(query);
    } catch (error) {
      if (!String(error.message || '').toLowerCase().includes('trade_class_id')) {
        throw error;
      }

      const fallbackQuery = `
        SELECT 
          e.employee_id,
          e.first_name,
          e.last_name,
          e.email,
          e.employee_number,
          e.employee_type,
          e.role,
          e.hourly_rate,
          e.department,
          e.hire_date,
          e.end_date,
          e.company_id,
          c.company_name,
          c.contact_email as company_contact,
          NULL as trade_class_name,
          u.user_id,
          u.username,
          u.user_type as user_account_type,
          u.last_login,
          COUNT(te.entry_id) as total_entries,
          ISNULL(SUM(te.hours_worked), 0) as total_hours,
          e.is_active,
          e.created_at,
          e.updated_at
        FROM employees e
        LEFT JOIN companies c ON e.company_id = c.company_id
        LEFT JOIN users u ON e.employee_id = u.employee_id
        LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
        GROUP BY 
          e.employee_id,
          e.first_name,
          e.last_name,
          e.email,
          e.employee_number,
          e.employee_type,
          e.role,
          e.hourly_rate,
          e.department,
          e.hire_date,
          e.end_date,
          e.company_id,
          c.company_name,
          c.contact_email,
          u.user_id,
          u.username,
          u.user_type,
          u.last_login,
          e.is_active,
          e.created_at,
          e.updated_at
        ORDER BY e.last_name, e.first_name;
      `;

      return await executeQuery(fallbackQuery);
    }
  }

  static async getContractors() {
    const query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact, tc.trade_class_name,
             COUNT(te.entry_id) as total_entries,
             ISNULL(SUM(te.hours_worked), 0) as total_hours
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      WHERE e.employee_type = 'Contractor' AND e.is_active = 1
      GROUP BY e.employee_id, e.first_name, e.last_name, e.email, e.employee_number,
               e.employee_type, e.role, e.company_id, e.hire_date, e.end_date,
               e.is_active, e.hourly_rate, e.department, e.manager_id, e.created_at,
               e.updated_at, e.trade_class_id, c.company_name, c.contact_email, tc.trade_class_name
      ORDER BY c.company_name, e.last_name, e.first_name
    `;
    return await executeQuery(query);
  }

  static async getFullTimeEmployees() {
    const query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE e.employee_type IN ('FullTime', 'PartTime') AND e.is_active = 1
      ORDER BY e.department, e.last_name, e.first_name
    `;
    return await executeQuery(query);
  }

  static async getByRole(role) {
    const query = `
      SELECT e.*, c.company_name, c.contact_email as company_contact
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE e.role = @role AND e.is_active = 1
      ORDER BY e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'role', value: role }
    ]);
  }

  static async validateContractorSetup(employeeId) {
    const query = `
      SELECT e.employee_id, e.employee_type, e.company_id, e.first_name, e.last_name,
             c.company_name, c.is_active as company_is_active, c.contact_email as company_contact
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE e.employee_id = @employeeId
    `;
    const result = await executeQuery(query, [
      { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier }
    ]);
    
    if (result.length === 0) {
      return {
        isValid: false,
        error: "Employee not found"
      };
    }
    
    const employee = result[0];
    
    // All employees must have a company assignment
    if (!employee.company_id) {
      return {
        isValid: false,
        error: "All employees must be assigned to a company",
        requiredFields: ["company_id"]
      };
    }
    
    if (!employee.company_is_active) {
      return {
        isValid: false,
        error: "Employee is assigned to an inactive company",
        companyStatus: "Inactive",
        companyName: employee.company_name
      };
    }
    
    if (employee.employee_type === 'Contractor') {
      return {
        isValid: true,
        company: employee.company_name,
        companyStatus: "Active",
        companyContact: employee.company_contact,
        employeeType: "Contractor"
      };
    }
    
    return {
      isValid: true,
      company: employee.company_name,
      companyStatus: "Active",
      companyContact: employee.company_contact,
      employeeType: employee.employee_type
    };
  }

  static async getContractorsByCompany(companyId) {
    const query = `
      SELECT e.employee_id, e.first_name, e.last_name, e.email, e.employee_number, 
             e.role, e.hourly_rate, e.hire_date, e.department,
             c.company_name, c.contact_email as company_contact,
             COUNT(te.entry_id) as total_entries,
             ISNULL(SUM(te.hours_worked), 0) as total_hours
      FROM employees e
      INNER JOIN companies c ON e.company_id = c.company_id
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      WHERE e.company_id = @companyId AND e.employee_type = 'Contractor' AND e.is_active = 1
      GROUP BY e.employee_id, e.first_name, e.last_name, e.email, e.employee_number, 
               e.role, e.hourly_rate, e.hire_date, e.department,
               c.company_name, c.contact_email
      ORDER BY e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
  }

  static async update(id, employeeData) {
    const fields = [];
    const params = [];
    const fieldTypes = {
      company_id: sql.UniqueIdentifier,
      trade_class_id: sql.UniqueIdentifier,
      hire_date: sql.Date,
      end_date: sql.Date,
      hourly_rate: sql.Decimal(10, 2),
      is_active: sql.Bit,
      manager_id: sql.UniqueIdentifier
    };

    const existingRows = await executeQuery(
      'SELECT company_id, trade_class_id, hire_date FROM employees WHERE employee_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (existingRows.length === 0) {
      return null;
    }

    const existing = existingRows[0];
    const normalizedData = { ...employeeData };
    delete normalizedData.hourly_rate;

    const effectiveCompanyId = normalizedData.company_id !== undefined
      ? (normalizedData.company_id || null)
      : existing.company_id;
    const effectiveTradeClassId = normalizedData.trade_class_id !== undefined
      ? (normalizedData.trade_class_id || null)
      : existing.trade_class_id;
    const effectiveHireDate = normalizedData.hire_date !== undefined
      ? normalizedData.hire_date
      : existing.hire_date;

    const resolvedHourlyRate = await this.resolveHourlyRate(
      effectiveCompanyId,
      effectiveTradeClassId,
      effectiveHireDate
    );
    normalizedData.hourly_rate = resolvedHourlyRate ?? 0;

    Object.entries(normalizedData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value, type: fieldTypes[key] });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE employees 
      SET ${fields.join(', ')}, updated_at = GETDATE()
      WHERE employee_id = @id;
      
      SELECT e.*, c.company_name, c.contact_email as company_contact
      FROM employees e
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE e.employee_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async getRoleCompanies(employeeId) {
    const query = `
      SELECT c.company_id, c.company_name
      FROM employee_role_companies erc
      JOIN companies c ON erc.company_id = c.company_id
      WHERE erc.employee_id = @employeeId
      ORDER BY c.company_name
    `;
    return await executeQuery(query, [
      { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier }
    ]);
  }

  static async setRoleCompanies(employeeId, companyIds) {
    await executeQuery(
      'DELETE FROM employee_role_companies WHERE employee_id = @employeeId',
      [{ name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier }]
    );

    if (companyIds && companyIds.length > 0) {
      for (const companyId of companyIds) {
        await executeQuery(
          'INSERT INTO employee_role_companies (employee_id, company_id) VALUES (@employeeId, @companyId)',
          [
            { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier },
            { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
          ]
        );
      }
    }

    return await this.getRoleCompanies(employeeId);
  }

  static async getAllWithRoleCompanies(filters = {}) {
    const employees = await this.findAll(filters);
    const roleCompanyQuery = `
      SELECT erc.employee_id, c.company_id, c.company_name
      FROM employee_role_companies erc
      JOIN companies c ON erc.company_id = c.company_id
      ORDER BY c.company_name
    `;
    let roleCompanies = [];
    try {
      roleCompanies = await executeQuery(roleCompanyQuery);
    } catch (e) {
      // Table may not exist yet
    }

    const rcMap = {};
    for (const rc of roleCompanies) {
      if (!rcMap[rc.employee_id]) rcMap[rc.employee_id] = [];
      rcMap[rc.employee_id].push({ company_id: rc.company_id, company_name: rc.company_name });
    }

    return employees.map(emp => ({
      ...emp,
      role_companies: rcMap[emp.employee_id] || []
    }));
  }
}

module.exports = Employee;
