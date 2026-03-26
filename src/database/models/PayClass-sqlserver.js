const { executeQuery, sql, pool } = require('../connection-sqlserver');

class PayClass {
  // Parse STRING_AGG csv result into a clean array
  static _parseRow(row) {
    if (!row) return row;
    return {
      ...row,
      company_ids: row.company_ids_csv
        ? row.company_ids_csv.split(',').filter(Boolean)
        : [],
      company_names: row.company_names || '',
      company_ids_csv: undefined
    };
  }

  static async findAll(filters = {}) {
    const conditions = [];
    const params = [];

    if (filters.companyId) {
      conditions.push(`EXISTS (
        SELECT 1 FROM pay_class_companies pcc_f
        WHERE pcc_f.pay_class_id = pc.pay_class_id AND pcc_f.company_id = @companyId
      )`);
      params.push({ name: 'companyId', value: filters.companyId, type: sql.UniqueIdentifier });
    }

    if (filters.isActive !== undefined) {
      conditions.push('pc.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT
        pc.pay_class_id,
        pc.pay_class_name,
        pc.code,
        pc.description,
        pc.tag_color,
        pc.payment_type,
        pc.fixed_amount,
        pc.is_active,
        pc.created_date,
        pc.updated_date,
        STRING_AGG(c.company_name, ', ') WITHIN GROUP (ORDER BY c.company_name)      AS company_names,
        STRING_AGG(CAST(pcc.company_id AS NVARCHAR(36)), ',') WITHIN GROUP (ORDER BY c.company_name) AS company_ids_csv
      FROM pay_classes pc
      LEFT JOIN pay_class_companies pcc ON pc.pay_class_id = pcc.pay_class_id
      LEFT JOIN companies c ON pcc.company_id = c.company_id
      ${where}
      GROUP BY
        pc.pay_class_id, pc.pay_class_name, pc.code,
        pc.description, pc.tag_color, pc.payment_type, pc.fixed_amount, pc.is_active, pc.created_date, pc.updated_date
      ORDER BY pc.pay_class_name
    `;

    const rows = await executeQuery(query, params);
    return rows.map(PayClass._parseRow);
  }

  static async findById(id) {
    const rows = await executeQuery(`
      SELECT
        pc.pay_class_id,
        pc.pay_class_name,
        pc.code,
        pc.description,
        pc.tag_color,
        pc.payment_type,
        pc.fixed_amount,
        pc.is_active,
        pc.created_date,
        pc.updated_date,
        STRING_AGG(c.company_name, ', ') WITHIN GROUP (ORDER BY c.company_name)      AS company_names,
        STRING_AGG(CAST(pcc.company_id AS NVARCHAR(36)), ',') WITHIN GROUP (ORDER BY c.company_name) AS company_ids_csv
      FROM pay_classes pc
      LEFT JOIN pay_class_companies pcc ON pc.pay_class_id = pcc.pay_class_id
      LEFT JOIN companies c ON pcc.company_id = c.company_id
      WHERE pc.pay_class_id = @id
      GROUP BY
        pc.pay_class_id, pc.pay_class_name, pc.code,
        pc.description, pc.tag_color, pc.payment_type, pc.fixed_amount, pc.is_active, pc.created_date, pc.updated_date
    `, [{ name: 'id', value: id, type: sql.UniqueIdentifier }]);

    return rows.length > 0 ? PayClass._parseRow(rows[0]) : null;
  }

  static async create(data) {
    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      const result = await new sql.Request(tx)
        .input('pay_class_name', sql.NVarChar(200), data.pay_class_name)
        .input('code', sql.NVarChar(50), data.code)
        .input('description', sql.NVarChar(1000), data.description || null)
        .input('tag_color', sql.NVarChar(20), data.tag_color || 'gray')
        .input('payment_type', sql.NVarChar(20), data.payment_type || 'Hourly')
        .input('fixed_amount', sql.Decimal(10, 2), data.payment_type === 'Fixed' ? (parseFloat(data.fixed_amount) || 0) : null)
        .input('is_active', sql.Bit, data.is_active !== false)
        .query(`
          INSERT INTO pay_classes (pay_class_name, code, description, tag_color, payment_type, fixed_amount, is_active)
          OUTPUT INSERTED.pay_class_id
          VALUES (@pay_class_name, @code, @description, @tag_color, @payment_type, @fixed_amount, @is_active)
        `);

      const newId = result.recordset[0].pay_class_id;
      const companyIds = Array.isArray(data.company_ids) ? data.company_ids : [];
      for (const cid of companyIds) {
        await new sql.Request(tx)
          .input('pcid', sql.UniqueIdentifier, newId)
          .input('cid', sql.UniqueIdentifier, cid)
          .query('INSERT INTO pay_class_companies (pay_class_id, company_id) VALUES (@pcid, @cid)');
      }

      await tx.commit();
      return await PayClass.findById(newId);
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }

  static async update(id, data) {
    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      const allowed = ['pay_class_name', 'code', 'description', 'tag_color', 'payment_type', 'is_active'];
      const fields = [];
      const req = new sql.Request(tx);
      req.input('id', sql.UniqueIdentifier, id);

      for (const key of allowed) {
        if (data[key] !== undefined) {
          fields.push(`${key} = @${key}`);
          if (key === 'is_active') req.input(key, sql.Bit, data[key]);
          else req.input(key, sql.NVarChar, key === 'description' && data[key] === '' ? null : data[key]);
        }
      }

      // Handle fixed_amount separately (DECIMAL type)
      if (data.payment_type !== undefined) {
        fields.push('fixed_amount = @fixed_amount');
        req.input('fixed_amount', sql.Decimal(10, 2), data.payment_type === 'Fixed' ? (parseFloat(data.fixed_amount) || 0) : null);
      }

      if (fields.length > 0) {
        await req.query(`
          UPDATE pay_classes SET ${fields.join(', ')}, updated_date = GETDATE()
          WHERE pay_class_id = @id
        `);
      }

      if (Array.isArray(data.company_ids)) {
        await new sql.Request(tx)
          .input('pcid', sql.UniqueIdentifier, id)
          .query('DELETE FROM pay_class_companies WHERE pay_class_id = @pcid');

        for (const cid of data.company_ids) {
          await new sql.Request(tx)
            .input('pcid', sql.UniqueIdentifier, id)
            .input('cid', sql.UniqueIdentifier, cid)
            .query('INSERT INTO pay_class_companies (pay_class_id, company_id) VALUES (@pcid, @cid)');
        }
      }

      await tx.commit();
      return await PayClass.findById(id);
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }

  static async delete(id) {
    const linkedRates = await executeQuery(
      'SELECT COUNT(*) as count FROM trade_rates WHERE pay_class_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (linkedRates[0].count > 0) {
      throw new Error('Cannot delete pay class with existing trade rates');
    }

    // pay_class_companies rows deleted by CASCADE
    const result = await executeQuery(
      'DELETE FROM pay_classes WHERE pay_class_id = @id; SELECT 1 AS deleted;',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    return result.length > 0;
  }
}

module.exports = PayClass;
