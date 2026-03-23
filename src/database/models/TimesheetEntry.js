const db = require('../connection');

class TimesheetEntry {
  static async findAll(filters = {}) {
    let query = `
      SELECT te.*, e.first_name, e.last_name, p.project_name, p.project_code
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
    `;
    
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (filters.employeeId) {
      conditions.push(`te.employee_id = $${paramIndex}`);
      values.push(filters.employeeId);
      paramIndex++;
    }

    if (filters.projectId) {
      conditions.push(`te.project_id = $${paramIndex}`);
      values.push(filters.projectId);
      paramIndex++;
    }

    if (filters.status) {
      conditions.push(`te.status = $${paramIndex}`);
      values.push(filters.status);
      paramIndex++;
    }

    if (filters.startDate && filters.endDate) {
      conditions.push(`te.work_date BETWEEN $${paramIndex} AND $${paramIndex + 1}`);
      values.push(filters.startDate, filters.endDate);
      paramIndex += 2;
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY te.work_date DESC, te.start_time DESC';

    const result = await db.query(query, values);
    return result.rows;
  }

  static async findById(id) {
    const query = `
      SELECT te.*, e.first_name, e.last_name, p.project_name, p.project_code
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
      WHERE te.entry_id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async create(entryData) {
    const {
      employee_id,
      project_id,
      work_date,
      start_time,
      end_time,
      description,
      task_type,
      is_billable
    } = entryData;

    // Validate time entry using business logic
    const validationQuery = 'SELECT validate_time_entry($1, $2, $3, $4, $5) as is_valid';
    const validationValues = [employee_id, project_id, work_date, start_time, end_time];
    const validationResult = await db.query(validationQuery, validationValues);

    if (!validationResult.rows[0].is_valid) {
      throw new Error('Invalid time entry: validation failed');
    }

    const query = `
      INSERT INTO timesheet_entries (employee_id, project_id, work_date, start_time, end_time, description, task_type, is_billable)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const values = [employee_id, project_id, work_date, start_time, end_time, description, task_type, is_billable];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async update(id, entryData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(entryData)) {
      fields.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }

    values.push(id);
    const query = `
      UPDATE timesheet_entries 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE entry_id = $${paramIndex}
      RETURNING *
    `;

    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM timesheet_entries WHERE entry_id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async submitForApproval(id) {
    const query = `
      UPDATE timesheet_entries 
      SET status = 'Submitted', submitted_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE entry_id = $1 AND status = 'Draft'
      RETURNING *
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async approve(id, approverId) {
    const query = `
      UPDATE timesheet_entries 
      SET status = 'Approved', approved_date = CURRENT_TIMESTAMP, approved_by = $2, updated_at = CURRENT_TIMESTAMP
      WHERE entry_id = $1 AND status = 'Submitted'
      RETURNING *
    `;
    const result = await db.query(query, [id, approverId]);
    return result.rows[0];
  }

  static async reject(id, approverId) {
    const query = `
      UPDATE timesheet_entries 
      SET status = 'Rejected', approved_date = CURRENT_TIMESTAMP, approved_by = $2, updated_at = CURRENT_TIMESTAMP
      WHERE entry_id = $1 AND status = 'Submitted'
      RETURNING *
    `;
    const result = await db.query(query, [id, approverId]);
    return result.rows[0];
  }

  static async getWeeklyHours(employeeId, startDate, endDate) {
    const query = 'SELECT calculate_weekly_hours($1, $2, $3) as total_hours';
    const result = await db.query(query, [employeeId, startDate, endDate]);
    return parseFloat(result.rows[0].total_hours);
  }

  static async getPendingApprovals(managerId) {
    const query = `
      SELECT te.*, e.first_name, e.last_name, p.project_name, p.project_code
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
      WHERE te.status = 'Submitted'
      AND te.employee_id IN (
        SELECT employee_id FROM employees WHERE manager_id = $1
      )
      ORDER BY te.work_date DESC, te.submitted_date ASC
    `;
    const result = await db.query(query, [managerId]);
    return result.rows;
  }

  static async getEmployeeReport(employeeId, startDate, endDate) {
    const query = `
      SELECT 
        te.entry_id,
        te.work_date,
        te.hours_worked,
        te.description,
        te.task_type,
        te.is_billable,
        te.status,
        p.project_name,
        p.project_code,
        e.hourly_rate,
        (te.hours_worked * e.hourly_rate) as cost
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
      WHERE te.employee_id = $1 
      AND te.work_date BETWEEN $2 AND $3
      ORDER BY te.work_date DESC
    `;
    const result = await db.query(query, [employeeId, startDate, endDate]);
    return result.rows;
  }

  static async getProjectReport(projectId, startDate, endDate) {
    const query = `
      SELECT 
        te.entry_id,
        te.work_date,
        te.hours_worked,
        te.description,
        te.task_type,
        te.is_billable,
        te.status,
        e.first_name,
        e.last_name,
        e.employee_number,
        e.hourly_rate,
        (te.hours_worked * e.hourly_rate) as cost
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      WHERE te.project_id = $1 
      AND te.work_date BETWEEN $2 AND $3
      ORDER BY te.work_date DESC, e.last_name, e.first_name
    `;
    const result = await db.query(query, [projectId, startDate, endDate]);
    return result.rows;
  }
}

module.exports = TimesheetEntry;
