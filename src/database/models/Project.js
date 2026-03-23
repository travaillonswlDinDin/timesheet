const db = require('../connection');

class Project {
  static async findAll() {
    const query = 'SELECT * FROM projects ORDER BY project_name';
    const result = await db.query(query);
    return result.rows;
  }

  static async findById(id) {
    const query = 'SELECT * FROM projects WHERE project_id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async findByCode(code) {
    const query = 'SELECT * FROM projects WHERE project_code = $1';
    const result = await db.query(query, [code]);
    return result.rows[0];
  }

  static async create(projectData) {
    const {
      project_name,
      project_code,
      description,
      start_date,
      end_date,
      budget,
      client_name
    } = projectData;

    const query = `
      INSERT INTO projects (project_name, project_code, description, start_date, end_date, budget, client_name)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [project_name, project_code, description, start_date, end_date, budget, client_name];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async update(id, projectData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(projectData)) {
      fields.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }

    values.push(id);
    const query = `
      UPDATE projects 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE project_id = $${paramIndex}
      RETURNING *
    `;

    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM projects WHERE project_id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async getActiveProjects() {
    const query = 'SELECT * FROM projects WHERE is_active = true ORDER BY project_name';
    const result = await db.query(query);
    return result.rows;
  }

  static async getAssignments(projectId) {
    const query = `
      SELECT pa.*, e.first_name, e.last_name, e.employee_number, e.department
      FROM project_assignments pa
      JOIN employees e ON pa.employee_id = e.employee_id
      WHERE pa.project_id = $1
      ORDER BY e.last_name, e.first_name
    `;
    const result = await db.query(query, [projectId]);
    return result.rows;
  }

  static async assignEmployee(projectId, employeeId, role) {
    const query = `
      INSERT INTO project_assignments (project_id, employee_id, assigned_date, role)
      VALUES ($1, $2, CURRENT_DATE, $3)
      ON CONFLICT (employee_id, project_id, assigned_date) 
      DO UPDATE SET role = EXCLUDED.role, updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    const result = await db.query(query, [projectId, employeeId, role]);
    return result.rows[0];
  }

  static async removeEmployee(projectId, employeeId) {
    const query = 'DELETE FROM project_assignments WHERE project_id = $1 AND employee_id = $2 RETURNING *';
    const result = await db.query(query, [projectId, employeeId]);
    return result.rows[0];
  }

  static async getSummary() {
    const query = 'SELECT * FROM project_summary ORDER BY project_name';
    const result = await db.query(query);
    return result.rows;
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
        COALESCE(SUM(te.hours_worked), 0) as total_hours,
        COALESCE(SUM(te.hours_worked * e.hourly_rate), 0) as total_cost,
        CASE 
          WHEN p.budget > 0 THEN ((p.budget - COALESCE(SUM(te.hours_worked * e.hourly_rate), 0)) / p.budget) * 100
          ELSE NULL 
        END as budget_remaining_percentage
      FROM projects p
      LEFT JOIN timesheet_entries te ON p.project_id = te.project_id
        AND te.work_date BETWEEN $2 AND $3
      LEFT JOIN employees e ON te.employee_id = e.employee_id
      WHERE p.project_id = $1
      GROUP BY p.project_id, p.project_name, p.project_code, p.budget
    `;
    const result = await db.query(query, [projectId, startDate, endDate]);
    return result.rows[0];
  }
}

module.exports = Project;
