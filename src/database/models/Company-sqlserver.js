const { executeQuery, sql } = require('../connection-sqlserver');

class Company {
  static async findAll() {
    const query = 'SELECT * FROM companies ORDER BY company_name';
    return await executeQuery(query);
  }

  static async findById(id) {
    const query = 'SELECT * FROM companies WHERE company_id = @id';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async create(companyData) {
    const {
      company_name,
      contact_email,
      contact_phone,
      address,
      reporting_department,
      is_own_company
    } = companyData;

    const query = `
      INSERT INTO companies (company_name, contact_email, contact_phone, address, reporting_department, is_own_company)
      OUTPUT INSERTED.*
      VALUES (@company_name, @contact_email, @contact_phone, @address, @reporting_department, @is_own_company);
    `;

    const params = [
      { name: 'company_name', value: company_name },
      { name: 'contact_email', value: contact_email },
      { name: 'contact_phone', value: contact_phone },
      { name: 'address', value: address },
      { name: 'reporting_department', value: reporting_department || null },
      { name: 'is_own_company', value: is_own_company ? 1 : 0, type: sql.Bit }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, companyData) {
    const fields = [];
    const params = [];

    const paramTypes = {
      is_active: sql.Bit,
      is_own_company: sql.Bit
    };

    Object.entries(companyData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({
          name: key,
          value: (key === 'contact_phone' || key === 'address' || key === 'reporting_department') && value === '' ? null : value,
          type: paramTypes[key]
        });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE companies 
      SET ${fields.join(', ')}, updated_at = GETDATE()
      WHERE company_id = @id;
      
      SELECT * FROM companies WHERE company_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    // Check if company has contractors
    const contractorCheck = await executeQuery(
      'SELECT COUNT(*) as count FROM employees WHERE company_id = @id AND employee_type = "Contractor"',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (contractorCheck[0].count > 0) {
      throw new Error('Cannot delete company with active contractors');
    }

    const query = 'DELETE FROM companies WHERE company_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async getActiveCompanies() {
    const query = 'SELECT * FROM companies WHERE is_active = 1 ORDER BY company_name';
    return await executeQuery(query);
  }

  static async getContractors(companyId) {
    const query = `
      SELECT e.employee_id, e.first_name, e.last_name, e.email, e.employee_number, e.role, 
             e.hire_date, e.end_date, e.hourly_rate, e.department,
             u.user_id, u.username, u.user_type, u.last_login,
             COUNT(te.entry_id) as total_entries,
             ISNULL(SUM(te.hours_worked), 0) as total_hours
      FROM employees e
      LEFT JOIN users u ON e.employee_id = u.employee_id
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      WHERE e.company_id = @companyId AND e.employee_type = 'Contractor' AND e.is_active = 1
      GROUP BY e.employee_id, e.first_name, e.last_name, e.email, e.employee_number, e.role, 
               e.hire_date, e.end_date, e.hourly_rate, e.department,
               u.user_id, u.username, u.user_type, u.last_login
      ORDER BY e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getContractorsByCompany(companyId) {
    const query = `
      SELECT 
        c.company_id,
        c.company_name,
        c.contact_email,
        COUNT(e.employee_id) as contractor_count,
        ISNULL(SUM(e.hourly_rate), 0) as total_hourly_cost,
        ISNULL(AVG(e.hourly_rate), 0) as average_hourly_rate,
        COUNT(te.entry_id) as total_timesheet_entries,
        ISNULL(SUM(te.hours_worked), 0) as total_hours_worked
      FROM companies c
      LEFT JOIN employees e ON c.company_id = e.company_id AND e.employee_type = 'Contractor' AND e.is_active = 1
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      WHERE c.company_id = @companyId AND c.is_active = 1
      GROUP BY c.company_id, c.company_name, c.contact_email
    `;
    const result = await executeQuery(query, [
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async getAllCompaniesWithContractorStats() {
    const query = `
      SELECT 
        c.company_id,
        c.company_name,
        c.contact_email,
        c.contact_phone,
        c.address,
        c.reporting_department,
        c.is_active,
        c.is_own_company,
        c.created_date,
        c.updated_at,
        COUNT(e.employee_id) as contractor_count,
        ISNULL(SUM(e.hourly_rate), 0) as total_hourly_cost,
        ISNULL(AVG(e.hourly_rate), 0) as average_hourly_rate,
        COUNT(te.entry_id) as total_timesheet_entries,
        ISNULL(SUM(te.hours_worked), 0) as total_hours_worked
      FROM companies c
      LEFT JOIN employees e ON c.company_id = e.company_id AND e.employee_type = 'Contractor' AND e.is_active = 1
      LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
      GROUP BY c.company_id, c.company_name, c.contact_email, c.contact_phone, c.address, c.reporting_department,
               c.is_active, c.is_own_company, c.created_date, c.updated_at
      ORDER BY c.company_name
    `;
    return await executeQuery(query);
  }

  static async getSummary() {
    const query = 'SELECT * FROM company_summary ORDER BY company_name';
    return await executeQuery(query);
  }
}

module.exports = Company;
