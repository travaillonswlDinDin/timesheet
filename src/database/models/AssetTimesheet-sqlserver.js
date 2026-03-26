const { executeQuery, sql } = require('../connection-sqlserver');

class AssetTimesheet {
  static async findAll(filters = {}) {
    let query = `
      SELECT at.asset_timesheet_id, at.asset_id, at.project_id, at.week_start_date,
             at.status, at.submitted_date, at.approved_date, at.approved_by,
             at.entered_by_employee_id, at.notes, at.created_at, at.updated_at,
             a.name AS asset_name, a.resource, a.rate, a.rate_code,
             c.company_name,
             p.project_name, p.project_code,
             ISNULL((SELECT SUM(atl.total_hours) FROM asset_timesheet_lines atl WHERE atl.asset_timesheet_id = at.asset_timesheet_id), 0) AS total_hours
      FROM asset_timesheets at
      JOIN assets a ON at.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      JOIN projects p ON at.project_id = p.project_id
    `;

    const conditions = [];
    const params = [];

    if (filters.assetId) {
      conditions.push('at.asset_id = @assetId');
      params.push({ name: 'assetId', value: filters.assetId, type: sql.UniqueIdentifier });
    }
    if (filters.projectId) {
      conditions.push('at.project_id = @projectId');
      params.push({ name: 'projectId', value: filters.projectId, type: sql.UniqueIdentifier });
    }
    if (filters.status) {
      conditions.push('at.status = @status');
      params.push({ name: 'status', value: filters.status });
    }
    if (filters.weekStartDate) {
      conditions.push('at.week_start_date = @weekStartDate');
      params.push({ name: 'weekStartDate', value: filters.weekStartDate, type: sql.Date });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY at.week_start_date DESC, a.name';
    return await executeQuery(query, params);
  }

  static async getOccupiedWeeks(assetId) {
    const query = `
      SELECT CONVERT(VARCHAR(10), week_start_date, 120) AS week_start_date
      FROM asset_timesheets
      WHERE asset_id = @assetId
      ORDER BY week_start_date
    `;
    const result = await executeQuery(query, [
      { name: 'assetId', value: assetId, type: sql.UniqueIdentifier }
    ]);
    return result.map(r => r.week_start_date);
  }

  static async duplicate(id, newWeekStartDate) {
    const source = await AssetTimesheet.findById(id);
    if (!source) return null;

    // Check if a timesheet already exists for this asset + week
    const existing = await executeQuery(
      'SELECT asset_timesheet_id FROM asset_timesheets WHERE asset_id = @assetId AND week_start_date = @weekStartDate',
      [
        { name: 'assetId', value: source.asset_id, type: sql.UniqueIdentifier },
        { name: 'weekStartDate', value: newWeekStartDate, type: sql.Date }
      ]
    );
    if (existing.length > 0) {
      throw new Error('A timesheet already exists for this equipment and week');
    }

    const data = {
      asset_id: source.asset_id,
      project_id: source.project_id,
      week_start_date: newWeekStartDate,
      notes: source.notes || '',
      entered_by_employee_id: source.entered_by_employee_id || null,
      lines: (source.lines || []).map(l => ({
        work_order_number: l.work_order_number,
        monday_hours: parseFloat(l.monday_hours) || 0,
        tuesday_hours: parseFloat(l.tuesday_hours) || 0,
        wednesday_hours: parseFloat(l.wednesday_hours) || 0,
        thursday_hours: parseFloat(l.thursday_hours) || 0,
        friday_hours: parseFloat(l.friday_hours) || 0,
        saturday_hours: parseFloat(l.saturday_hours) || 0,
        sunday_hours: parseFloat(l.sunday_hours) || 0,
      }))
    };

    return await AssetTimesheet.create(data);
  }

  static async findById(id) {
    const headerQuery = `
      SELECT at.asset_timesheet_id, at.asset_id, at.project_id, at.week_start_date,
             at.status, at.submitted_date, at.approved_date, at.approved_by,
             at.entered_by_employee_id, at.notes, at.created_at, at.updated_at,
             a.name AS asset_name, a.resource, a.rate, a.rate_code,
             c.company_name,
             p.project_name, p.project_code
      FROM asset_timesheets at
      JOIN assets a ON at.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      JOIN projects p ON at.project_id = p.project_id
      WHERE at.asset_timesheet_id = @id
    `;
    const headerResult = await executeQuery(headerQuery, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    if (!headerResult[0]) return null;

    const linesQuery = `
      SELECT atl.line_id, atl.asset_timesheet_id, atl.work_order_number,
             atl.monday_hours, atl.tuesday_hours, atl.wednesday_hours,
             atl.thursday_hours, atl.friday_hours, atl.saturday_hours, atl.sunday_hours,
             atl.total_hours
      FROM asset_timesheet_lines atl
      WHERE atl.asset_timesheet_id = @id
      ORDER BY atl.created_at
    `;
    const lines = await executeQuery(linesQuery, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    return { ...headerResult[0], lines };
  }

  static async create(data) {
    const { asset_id, project_id, week_start_date, notes, entered_by_employee_id, lines } = data;

    const headerInsert = `
      DECLARE @inserted TABLE (asset_timesheet_id UNIQUEIDENTIFIER);
      INSERT INTO asset_timesheets (asset_id, project_id, week_start_date, notes, entered_by_employee_id)
      OUTPUT INSERTED.asset_timesheet_id INTO @inserted
      VALUES (@asset_id, @project_id, @week_start_date, @notes, @entered_by_employee_id);
      SELECT asset_timesheet_id FROM @inserted;
    `;

    const headerResult = await executeQuery(headerInsert, [
      { name: 'asset_id', value: asset_id, type: sql.UniqueIdentifier },
      { name: 'project_id', value: project_id, type: sql.UniqueIdentifier },
      { name: 'week_start_date', value: week_start_date, type: sql.Date },
      { name: 'notes', value: notes || null },
      { name: 'entered_by_employee_id', value: entered_by_employee_id || null, type: sql.UniqueIdentifier }
    ]);

    const assetTimesheetId = headerResult[0].asset_timesheet_id;

    if (lines && lines.length > 0) {
      for (const line of lines) {
        await executeQuery(`
          INSERT INTO asset_timesheet_lines (asset_timesheet_id, work_order_number,
            monday_hours, tuesday_hours, wednesday_hours, thursday_hours,
            friday_hours, saturday_hours, sunday_hours)
          VALUES (@asset_timesheet_id, @work_order_number,
            @monday_hours, @tuesday_hours, @wednesday_hours, @thursday_hours,
            @friday_hours, @saturday_hours, @sunday_hours)
        `, [
          { name: 'asset_timesheet_id', value: assetTimesheetId, type: sql.UniqueIdentifier },
          { name: 'work_order_number', value: line.work_order_number },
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

    return await AssetTimesheet.findById(assetTimesheetId);
  }

  static async update(id, data) {
    const { notes, lines } = data;

    const existing = await executeQuery(
      'SELECT status FROM asset_timesheets WHERE asset_timesheet_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );
    if (!existing[0]) return null;
    if (existing[0].status !== 'Draft') {
      throw new Error('Can only edit asset timesheets in Draft status');
    }

    await executeQuery(`
      UPDATE asset_timesheets SET notes = @notes, updated_at = GETDATE()
      WHERE asset_timesheet_id = @id
    `, [
      { name: 'notes', value: notes || null },
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    await executeQuery('DELETE FROM asset_timesheet_lines WHERE asset_timesheet_id = @id', [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    if (lines && lines.length > 0) {
      for (const line of lines) {
        await executeQuery(`
          INSERT INTO asset_timesheet_lines (asset_timesheet_id, work_order_number,
            monday_hours, tuesday_hours, wednesday_hours, thursday_hours,
            friday_hours, saturday_hours, sunday_hours)
          VALUES (@asset_timesheet_id, @work_order_number,
            @monday_hours, @tuesday_hours, @wednesday_hours, @thursday_hours,
            @friday_hours, @saturday_hours, @sunday_hours)
        `, [
          { name: 'asset_timesheet_id', value: id, type: sql.UniqueIdentifier },
          { name: 'work_order_number', value: line.work_order_number },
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

    return await AssetTimesheet.findById(id);
  }

  static async delete(id) {
    const result = await executeQuery(`
      DELETE FROM asset_timesheets WHERE asset_timesheet_id = @id AND status = 'Draft';
      SELECT @@ROWCOUNT AS deleted_count;
    `, [{ name: 'id', value: id, type: sql.UniqueIdentifier }]);
    return result[0] && result[0].deleted_count > 0;
  }

  static async submit(id) {
    await executeQuery(`
      UPDATE asset_timesheets SET status = 'Submitted', submitted_date = GETDATE(), updated_at = GETDATE()
      WHERE asset_timesheet_id = @id AND status = 'Draft'
    `, [{ name: 'id', value: id, type: sql.UniqueIdentifier }]);
    return await AssetTimesheet.findById(id);
  }

  static async approve(id, approverId) {
    await executeQuery(`
      UPDATE asset_timesheets SET status = 'Approved', approved_date = GETDATE(), approved_by = @approverId, updated_at = GETDATE()
      WHERE asset_timesheet_id = @id AND status = 'Submitted'
    `, [
      { name: 'id', value: id, type: sql.UniqueIdentifier },
      { name: 'approverId', value: approverId, type: sql.UniqueIdentifier }
    ]);
    return await AssetTimesheet.findById(id);
  }

  static async reject(id, approverId) {
    await executeQuery(`
      UPDATE asset_timesheets SET status = 'Rejected', approved_date = GETDATE(), approved_by = @approverId, updated_at = GETDATE()
      WHERE asset_timesheet_id = @id AND status = 'Submitted'
    `, [
      { name: 'id', value: id, type: sql.UniqueIdentifier },
      { name: 'approverId', value: approverId, type: sql.UniqueIdentifier }
    ]);
    return await AssetTimesheet.findById(id);
  }
}

module.exports = AssetTimesheet;
