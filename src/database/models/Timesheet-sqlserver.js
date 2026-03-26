const { executeQuery, sql } = require('../connection-sqlserver');

class Timesheet {
  // List timesheets with optional filters
  static async findAll(filters = {}) {
    let query = `
      SELECT t.timesheet_id, t.employee_id, t.project_id, t.week_start_date,
             t.status, t.submitted_date, t.approved_date, t.approved_by,
             t.entered_by_employee_id, t.notes, t.created_at, t.updated_at,
             e.first_name, e.last_name, e.employee_number, e.employee_type,
             e.trade_class_id, tc.trade_class_name,
             p.project_name, p.project_code,
             c.company_name,
             ISNULL((SELECT SUM(tl.total_hours) FROM timesheet_lines tl WHERE tl.timesheet_id = t.timesheet_id), 0) AS total_hours,
             ISNULL((SELECT STRING_AGG(pc3.tag_info, ',') FROM (SELECT DISTINCT pc2.code + ':' + ISNULL(pc2.tag_color, 'gray') AS tag_info FROM timesheet_lines tl2 JOIN pay_classes pc2 ON tl2.pay_class_id = pc2.pay_class_id WHERE tl2.timesheet_id = t.timesheet_id AND tl2.total_hours > 0) pc3), '') AS pay_class_tags
      FROM timesheets t
      JOIN employees e ON t.employee_id = e.employee_id
      JOIN projects p ON t.project_id = p.project_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
      LEFT JOIN companies c ON e.company_id = c.company_id
    `;

    const conditions = [];
    const params = [];

    if (filters.employeeId) {
      conditions.push('t.employee_id = @employeeId');
      params.push({ name: 'employeeId', value: filters.employeeId, type: sql.UniqueIdentifier });
    }
    if (filters.projectId) {
      conditions.push('t.project_id = @projectId');
      params.push({ name: 'projectId', value: filters.projectId, type: sql.UniqueIdentifier });
    }
    if (filters.status) {
      conditions.push('t.status = @status');
      params.push({ name: 'status', value: filters.status });
    }
    if (filters.weekStartDate) {
      conditions.push('t.week_start_date = @weekStartDate');
      params.push({ name: 'weekStartDate', value: filters.weekStartDate, type: sql.Date });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY t.week_start_date DESC, e.last_name, e.first_name';
    return await executeQuery(query, params);
  }

  // Get single timesheet with all its lines
  static async findById(id) {
    const headerQuery = `
      SELECT t.timesheet_id, t.employee_id, t.project_id, t.week_start_date,
             t.status, t.submitted_date, t.approved_date, t.approved_by,
             t.entered_by_employee_id, t.notes, t.created_at, t.updated_at,
             e.first_name, e.last_name, e.employee_number, e.employee_type,
             e.trade_class_id, tc.trade_class_name,
             p.project_name, p.project_code,
             c.company_name
      FROM timesheets t
      JOIN employees e ON t.employee_id = e.employee_id
      JOIN projects p ON t.project_id = p.project_id
      LEFT JOIN trade_classes tc ON e.trade_class_id = tc.trade_class_id
      LEFT JOIN companies c ON e.company_id = c.company_id
      WHERE t.timesheet_id = @id
    `;
    const headerResult = await executeQuery(headerQuery, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    if (!headerResult[0]) return null;

    const linesQuery = `
      SELECT tl.line_id, tl.timesheet_id, tl.work_order_number, tl.pay_class_id,
             tl.monday_hours, tl.tuesday_hours, tl.wednesday_hours,
             tl.thursday_hours, tl.friday_hours, tl.saturday_hours, tl.sunday_hours,
             tl.total_hours,
             pc.pay_class_name, pc.code AS pay_class_code
      FROM timesheet_lines tl
      JOIN pay_classes pc ON tl.pay_class_id = pc.pay_class_id
      WHERE tl.timesheet_id = @id
      ORDER BY tl.created_at
    `;
    const lines = await executeQuery(linesQuery, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    return { ...headerResult[0], lines };
  }

  // Create timesheet header + lines in one go
  static async create(data) {
    const { employee_id, project_id, week_start_date, notes, entered_by_employee_id, lines } = data;

    // Insert header
    const headerQuery = `
      INSERT INTO timesheets (employee_id, project_id, week_start_date, notes, entered_by_employee_id)
      VALUES (@employee_id, @project_id, @week_start_date, @notes, @entered_by_employee_id);

      SELECT timesheet_id FROM timesheets WHERE timesheet_id = (SELECT SCOPE_IDENTITY());
    `;
    // SCOPE_IDENTITY won't work with UNIQUEIDENTIFIER; use OUTPUT instead
    const headerInsert = `
      DECLARE @inserted TABLE (timesheet_id UNIQUEIDENTIFIER);
      INSERT INTO timesheets (employee_id, project_id, week_start_date, notes, entered_by_employee_id)
      OUTPUT INSERTED.timesheet_id INTO @inserted
      VALUES (@employee_id, @project_id, @week_start_date, @notes, @entered_by_employee_id);
      SELECT timesheet_id FROM @inserted;
    `;

    const headerResult = await executeQuery(headerInsert, [
      { name: 'employee_id', value: employee_id, type: sql.UniqueIdentifier },
      { name: 'project_id', value: project_id, type: sql.UniqueIdentifier },
      { name: 'week_start_date', value: week_start_date, type: sql.Date },
      { name: 'notes', value: notes || null },
      { name: 'entered_by_employee_id', value: entered_by_employee_id || null, type: sql.UniqueIdentifier }
    ]);

    const timesheetId = headerResult[0].timesheet_id;

    // Insert lines
    if (lines && lines.length > 0) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        await executeQuery(`
          INSERT INTO timesheet_lines (timesheet_id, work_order_number, pay_class_id,
            monday_hours, tuesday_hours, wednesday_hours, thursday_hours,
            friday_hours, saturday_hours, sunday_hours)
          VALUES (@timesheet_id, @work_order_number, @pay_class_id,
            @monday_hours, @tuesday_hours, @wednesday_hours, @thursday_hours,
            @friday_hours, @saturday_hours, @sunday_hours)
        `, [
          { name: 'timesheet_id', value: timesheetId, type: sql.UniqueIdentifier },
          { name: 'work_order_number', value: line.work_order_number },
          { name: 'pay_class_id', value: line.pay_class_id, type: sql.UniqueIdentifier },
          { name: 'monday_hours', value: line.monday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'tuesday_hours', value: line.tuesday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'wednesday_hours', value: line.wednesday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'thursday_hours', value: line.thursday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'friday_hours', value: line.friday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'saturday_hours', value: line.saturday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'sunday_hours', value: line.sunday_hours || 0, type: sql.Decimal(5, 2) }
        ]);
      }
    }

    return await Timesheet.findById(timesheetId);
  }

  // Update header fields + replace all lines
  static async update(id, data) {
    const { notes, lines } = data;

    // Only allow updates when status is Draft
    const existing = await executeQuery(
      'SELECT status FROM timesheets WHERE timesheet_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );
    if (!existing[0]) return null;
    if (existing[0].status !== 'Draft') {
      throw new Error('Can only edit timesheets in Draft status');
    }

    // Update header
    await executeQuery(`
      UPDATE timesheets SET notes = @notes, updated_at = GETDATE()
      WHERE timesheet_id = @id
    `, [
      { name: 'notes', value: notes || null },
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    // Delete existing lines and re-insert
    await executeQuery('DELETE FROM timesheet_lines WHERE timesheet_id = @id', [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    if (lines && lines.length > 0) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        await executeQuery(`
          INSERT INTO timesheet_lines (timesheet_id, work_order_number, pay_class_id,
            monday_hours, tuesday_hours, wednesday_hours, thursday_hours,
            friday_hours, saturday_hours, sunday_hours)
          VALUES (@timesheet_id, @work_order_number, @pay_class_id,
            @monday_hours, @tuesday_hours, @wednesday_hours, @thursday_hours,
            @friday_hours, @saturday_hours, @sunday_hours)
        `, [
          { name: 'timesheet_id', value: id, type: sql.UniqueIdentifier },
          { name: 'work_order_number', value: line.work_order_number },
          { name: 'pay_class_id', value: line.pay_class_id, type: sql.UniqueIdentifier },
          { name: 'monday_hours', value: line.monday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'tuesday_hours', value: line.tuesday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'wednesday_hours', value: line.wednesday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'thursday_hours', value: line.thursday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'friday_hours', value: line.friday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'saturday_hours', value: line.saturday_hours || 0, type: sql.Decimal(5, 2) },
          { name: 'sunday_hours', value: line.sunday_hours || 0, type: sql.Decimal(5, 2) }
        ]);
      }
    }

    return await Timesheet.findById(id);
  }

  // Delete (only Draft)
  static async delete(id) {
    const result = await executeQuery(`
      DELETE FROM timesheets WHERE timesheet_id = @id AND status = 'Draft';
      SELECT @@ROWCOUNT AS deleted_count;
    `, [{ name: 'id', value: id, type: sql.UniqueIdentifier }]);
    return result[0] && result[0].deleted_count > 0;
  }

  // Submit for approval
  static async submit(id) {
    await executeQuery(`
      UPDATE timesheets SET status = 'Submitted', submitted_date = GETDATE(), updated_at = GETDATE()
      WHERE timesheet_id = @id AND status = 'Draft'
    `, [{ name: 'id', value: id, type: sql.UniqueIdentifier }]);
    return await Timesheet.findById(id);
  }

  // Approve
  static async approve(id, approverId) {
    await executeQuery(`
      UPDATE timesheets SET status = 'Approved', approved_date = GETDATE(), approved_by = @approverId, updated_at = GETDATE()
      WHERE timesheet_id = @id AND status = 'Submitted'
    `, [
      { name: 'id', value: id, type: sql.UniqueIdentifier },
      { name: 'approverId', value: approverId, type: sql.UniqueIdentifier }
    ]);
    return await Timesheet.findById(id);
  }

  // Get weeks that already have timesheets for an employee
  static async getOccupiedWeeks(employeeId) {
    const query = `
      SELECT CONVERT(VARCHAR(10), week_start_date, 120) AS week_start_date
      FROM timesheets
      WHERE employee_id = @employeeId
      ORDER BY week_start_date
    `;
    const result = await executeQuery(query, [
      { name: 'employeeId', value: employeeId, type: sql.UniqueIdentifier }
    ]);
    return result.map(r => r.week_start_date);
  }

  // Duplicate a timesheet to a new week (optionally for a different contractor)
  static async duplicate(id, newWeekStartDate, overrideEmployeeId) {
    const source = await Timesheet.findById(id);
    if (!source) return null;

    const targetEmployeeId = overrideEmployeeId || source.employee_id;

    // Check if a timesheet already exists for this employee + week
    const existing = await executeQuery(
      'SELECT timesheet_id FROM timesheets WHERE employee_id = @employeeId AND week_start_date = @weekStartDate',
      [
        { name: 'employeeId', value: targetEmployeeId, type: sql.UniqueIdentifier },
        { name: 'weekStartDate', value: newWeekStartDate, type: sql.Date }
      ]
    );
    if (existing.length > 0) {
      throw new Error('A timesheet already exists for this contractor and week');
    }

    // If duplicating to a different contractor, look up their project
    let projectId = source.project_id;
    if (overrideEmployeeId && overrideEmployeeId !== source.employee_id) {
      const emp = await executeQuery(
        `SELECT p.project_id FROM employees e
         JOIN companies c ON c.company_id = e.company_id
         JOIN projects p ON p.company_id = c.company_id
         WHERE e.employee_id = @empId`,
        [{ name: 'empId', value: overrideEmployeeId, type: sql.UniqueIdentifier }]
      );
      if (emp.length > 0) projectId = emp[0].project_id;
    }

    const data = {
      employee_id: targetEmployeeId,
      project_id: projectId,
      week_start_date: newWeekStartDate,
      notes: source.notes || '',
      entered_by_employee_id: source.entered_by_employee_id || null,
      lines: (source.lines || []).map(l => ({
        work_order_number: l.work_order_number,
        pay_class_id: l.pay_class_id,
        monday_hours: parseFloat(l.monday_hours) || 0,
        tuesday_hours: parseFloat(l.tuesday_hours) || 0,
        wednesday_hours: parseFloat(l.wednesday_hours) || 0,
        thursday_hours: parseFloat(l.thursday_hours) || 0,
        friday_hours: parseFloat(l.friday_hours) || 0,
        saturday_hours: parseFloat(l.saturday_hours) || 0,
        sunday_hours: parseFloat(l.sunday_hours) || 0,
      }))
    };

    return await Timesheet.create(data);
  }

  // Reject
  static async reject(id, approverId) {
    await executeQuery(`
      UPDATE timesheets SET status = 'Rejected', approved_date = GETDATE(), approved_by = @approverId, updated_at = GETDATE()
      WHERE timesheet_id = @id AND status = 'Submitted'
    `, [
      { name: 'id', value: id, type: sql.UniqueIdentifier },
      { name: 'approverId', value: approverId, type: sql.UniqueIdentifier }
    ]);
    return await Timesheet.findById(id);
  }
}

module.exports = Timesheet;
