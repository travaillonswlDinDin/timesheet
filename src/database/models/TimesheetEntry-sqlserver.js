const { executeQuery, executeStoredProcedure, sql } = require('../connection-sqlserver');

class TimesheetEntry {
  static async findAll(filters = {}) {
    let query = `
      SELECT te.*, e.first_name, e.last_name, p.project_name, p.project_code
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
    `;
    
    const conditions = [];
    const params = [];

    if (filters.employeeId) {
      conditions.push('te.employee_id = @employeeId');
      params.push({ name: 'employeeId', value: filters.employeeId, type: sql.UniqueIdentifier });
    }

    if (filters.projectId) {
      conditions.push('te.project_id = @projectId');
      params.push({ name: 'projectId', value: filters.projectId, type: sql.UniqueIdentifier });
    }

    if (filters.status) {
      conditions.push('te.status = @status');
      params.push({ name: 'status', value: filters.status });
    }

    if (filters.startDate && filters.endDate) {
      conditions.push('te.work_date BETWEEN @startDate AND @endDate');
      params.push({ name: 'startDate', value: filters.startDate, type: sql.Date });
      params.push({ name: 'endDate', value: filters.endDate, type: sql.Date });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY te.work_date DESC, te.start_time DESC';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT te.*, e.first_name, e.last_name, p.project_name, p.project_code
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
      WHERE te.entry_id = @id
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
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
    const validationResult = await executeStoredProcedure('ValidateTimeEntry', {
      p_employee_id: employee_id,
      p_project_id: project_id,
      p_work_date: work_date,
      p_start_time: start_time,
      p_end_time: end_time
    });

    if (!validationResult[0] || !validationResult[0].is_valid) {
      throw new Error('Invalid time entry: validation failed');
    }

    const query = `
      INSERT INTO timesheet_entries (employee_id, project_id, work_date, start_time, end_time, description, task_type, is_billable)
      VALUES (@employee_id, @project_id, @work_date, @start_time, @end_time, @description, @task_type, @is_billable);
      
      SELECT * FROM timesheet_entries WHERE entry_id = SCOPE_IDENTITY();
    `;

    const params = [
      { name: 'employee_id', value: employee_id, type: sql.UniqueIdentifier },
      { name: 'project_id', value: project_id, type: sql.UniqueIdentifier },
      { name: 'work_date', value: work_date, type: sql.Date },
      { name: 'start_time', value: start_time, type: sql.Time },
      { name: 'end_time', value: end_time, type: sql.Time },
      { name: 'description', value: description },
      { name: 'task_type', value: task_type },
      { name: 'is_billable', value: is_billable, type: sql.Bit }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, entryData) {
    const fields = [];
    const params = [];

    Object.entries(entryData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE timesheet_entries 
      SET ${fields.join(', ')}, updated_at = GETDATE()
      WHERE entry_id = @id;
      
      SELECT * FROM timesheet_entries WHERE entry_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM timesheet_entries WHERE entry_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async submitForApproval(id) {
    const query = `
      UPDATE timesheet_entries 
      SET status = 'Submitted', submitted_date = GETDATE(), updated_at = GETDATE()
      WHERE entry_id = @id AND status = 'Draft';
      
      SELECT * FROM timesheet_entries WHERE entry_id = @id;
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async approve(id, approverId) {
    const query = `
      UPDATE timesheet_entries 
      SET status = 'Approved', approved_date = GETDATE(), approved_by = @approverId, updated_at = GETDATE()
      WHERE entry_id = @id AND status = 'Submitted';
      
      SELECT * FROM timesheet_entries WHERE entry_id = @id;
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier },
      { name: 'approverId', value: approverId, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async reject(id, approverId) {
    const query = `
      UPDATE timesheet_entries 
      SET status = 'Rejected', approved_date = GETDATE(), approved_by = @approverId, updated_at = GETDATE()
      WHERE entry_id = @id AND status = 'Submitted';
      
      SELECT * FROM timesheet_entries WHERE entry_id = @id;
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier },
      { name: 'approverId', value: approverId, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async getWeeklyHours(employeeId, startDate, endDate) {
    const result = await executeStoredProcedure('CalculateWeeklyHours', {
      p_employee_id: employeeId,
      p_start_date: startDate,
      p_end_date: endDate
    });
    
    return result[0] ? parseFloat(result[0].total_hours) : 0;
  }

  static async getPendingApprovals(managerId) {
    const query = `
      SELECT te.*, e.first_name, e.last_name, p.project_name, p.project_code
      FROM timesheet_entries te
      JOIN employees e ON te.employee_id = e.employee_id
      JOIN projects p ON te.project_id = p.project_id
      WHERE te.status = 'Submitted'
      AND te.employee_id IN (
        SELECT employee_id FROM employees WHERE manager_id = @managerId
      )
      ORDER BY te.work_date DESC, te.submitted_date ASC
    `;
    return await executeQuery(query, [
      { name: 'managerId', value: managerId, type: sql.UniqueIdentifier }
    ]);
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
      WHERE te.employee_id = @employeeId 
      AND te.work_date BETWEEN @startDate AND @endDate
      ORDER BY te.work_date DESC
    `;
    return await executeQuery(query, [
      { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier },
      { name: 'startDate', value: startDate, type: sql.Date },
      { name: 'endDate', value: endDate, type: sql.Date }
    ]);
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
      WHERE te.project_id = @projectId 
      AND te.work_date BETWEEN @startDate AND @endDate
      ORDER BY te.work_date DESC, e.last_name, e.first_name
    `;
    return await executeQuery(query, [
      { name: 'projectId', value: projectId, type: sql.UniqueIdentifier },
      { name: 'startDate', value: startDate, type: sql.Date },
      { name: 'endDate', value: endDate, type: sql.Date }
    ]);
  }
}

module.exports = TimesheetEntry;
