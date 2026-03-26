const { executeQuery, sql } = require('../connection-sqlserver');

class Project {
  static async findAll() {
    const query = `
      SELECT p.*, c.company_name
      FROM projects p
      LEFT JOIN companies c ON p.company_id = c.company_id
      ORDER BY p.project_name
    `;
    return await executeQuery(query);
  }

  static async findById(id) {
    const query = `
      SELECT p.*, c.company_name
      FROM projects p
      LEFT JOIN companies c ON p.company_id = c.company_id
      WHERE p.project_id = @id
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async findByCode(code) {
    const query = 'SELECT * FROM projects WHERE project_code = @code';
    const result = await executeQuery(query, [
      { name: 'code', value: code }
    ]);
    return result[0];
  }

  static async create(projectData) {
    const {
      project_name,
      project_code,
      company_id,
      description,
      start_date,
      end_date,
      budget,
      client_name
    } = projectData;

    const query = `
      INSERT INTO projects (project_name, project_code, company_id, description, start_date, end_date, budget, client_name)
      OUTPUT INSERTED.project_id
      VALUES (@project_name, @project_code, @company_id, @description, @start_date, @end_date, @budget, @client_name);
    `;

    const params = [
      { name: 'project_name', value: project_name },
      { name: 'project_code', value: project_code },
      { name: 'company_id', value: company_id || null, type: sql.UniqueIdentifier },
      { name: 'description', value: description || null },
      { name: 'start_date', value: start_date, type: sql.Date },
      { name: 'end_date', value: end_date || null, type: sql.Date },
      { name: 'budget', value: budget || null, type: sql.Decimal(15, 2) },
      { name: 'client_name', value: client_name || null }
    ];

    const inserted = await executeQuery(query, params);
    return this.findById(inserted[0].project_id);
  }

  static async update(id, projectData) {
    const fields = [];
    const params = [];

    const fieldTypes = {
      company_id: sql.UniqueIdentifier,
      start_date: sql.Date,
      end_date: sql.Date,
      budget: sql.Decimal(15, 2),
      is_active: sql.Bit
    };

    Object.entries(projectData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value, type: fieldTypes[key] });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE projects 
      SET ${fields.join(', ')}, updated_at = GETDATE()
      WHERE project_id = @id;
      
      SELECT p.*, c.company_name
      FROM projects p
      LEFT JOIN companies c ON p.company_id = c.company_id
      WHERE p.project_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM projects WHERE project_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async getActiveProjects() {
    const query = `
      SELECT p.*, c.company_name
      FROM projects p
      LEFT JOIN companies c ON p.company_id = c.company_id
      WHERE p.is_active = 1
      ORDER BY p.project_name
    `;
    return await executeQuery(query);
  }

  static async getAssignments(projectId) {
    const query = `
      SELECT pa.*, e.first_name, e.last_name, e.employee_number, e.department
      FROM project_assignments pa
      JOIN employees e ON pa.employee_id = e.employee_id
      WHERE pa.project_id = @projectId
      ORDER BY e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'projectId', value: projectId, type: sql.UniqueIdentifier }
    ]);
  }

  static async assignEmployee(projectId, employeeId, role) {
    const query = `
      MERGE INTO project_assignments AS target
      USING (SELECT @projectId as project_id, @employeeId as employee_id, @role as role, CAST(GETDATE() AS DATE) as assigned_date) AS source
      ON target.project_id = source.project_id AND target.employee_id = source.employee_id AND target.assigned_date = source.assigned_date
      WHEN MATCHED THEN
        UPDATE SET role = source.role, updated_at = GETDATE()
      WHEN NOT MATCHED THEN
        INSERT (project_id, employee_id, assigned_date, role)
        VALUES (source.project_id, source.employee_id, source.assigned_date, source.role);
      
      SELECT * FROM project_assignments 
      WHERE project_id = @projectId AND employee_id = @employeeId AND assigned_date = CAST(GETDATE() AS DATE);
    `;

    const params = [
      { name: 'projectId', value: projectId, type: sql.UniqueIdentifier },
      { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier },
      { name: 'role', value: role || 'Team Member' }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async removeEmployee(projectId, employeeId) {
    const query = 'DELETE FROM project_assignments WHERE project_id = @projectId AND employee_id = @employeeId; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'projectId', value: projectId, type: sql.UniqueIdentifier },
      { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async getSummary() {
    const query = 'SELECT * FROM project_summary ORDER BY project_name';
    return await executeQuery(query);
  }

  static async getUtilization(projectId, startDate, endDate) {
    const query = `
      SELECT 
        p.project_id,
        p.project_name,
        p.project_code,
        p.budget,
        COUNT(DISTINCT te.employee_id) as unique_employees,
        COUNT(te.entry_id) as total_entries,
        ISNULL(SUM(te.hours_worked), 0) as total_hours,
        ISNULL(SUM(te.hours_worked * e.hourly_rate), 0) as total_cost,
        CASE 
          WHEN p.budget > 0 THEN ((p.budget - ISNULL(SUM(te.hours_worked * e.hourly_rate), 0)) * 100.0 / p.budget)
          ELSE NULL 
        END as budget_remaining_percentage
      FROM projects p
      LEFT JOIN timesheet_entries te ON p.project_id = te.project_id
        AND te.work_date BETWEEN @startDate AND @endDate
      LEFT JOIN employees e ON te.employee_id = e.employee_id
      WHERE p.project_id = @projectId
      GROUP BY p.project_id, p.project_name, p.project_code, p.budget
    `;
    const result = await executeQuery(query, [
      { name: 'projectId', value: projectId, type: sql.UniqueIdentifier },
      { name: 'startDate', value: startDate, type: sql.Date },
      { name: 'endDate', value: endDate, type: sql.Date }
    ]);
    return result[0];
  }
}

module.exports = Project;
