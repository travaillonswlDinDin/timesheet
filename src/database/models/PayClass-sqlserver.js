const { executeQuery, sql } = require('../connection-sqlserver');

class PayClass {
  static async findAll(filters = {}) {
    let query = `
      SELECT pc.*, c.company_name
      FROM pay_classes pc
      JOIN companies c ON pc.company_id = c.company_id
    `;

    const conditions = [];
    const params = [];

    if (filters.companyId) {
      conditions.push('pc.company_id = @companyId');
      params.push({ name: 'companyId', value: filters.companyId, type: sql.UniqueIdentifier });
    }

    if (filters.isActive !== undefined) {
      conditions.push('pc.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY c.company_name, pc.pay_class_name';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT pc.*, c.company_name
      FROM pay_classes pc
      JOIN companies c ON pc.company_id = c.company_id
      WHERE pc.pay_class_id = @id
    `;

    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    return result[0];
  }

  static async create(data) {
    const query = `
      INSERT INTO pay_classes (pay_class_name, code, description, company_id, is_active)
      OUTPUT INSERTED.*
      VALUES (@pay_class_name, @code, @description, @company_id, @is_active)
    `;

    const params = [
      { name: 'pay_class_name', value: data.pay_class_name },
      { name: 'code', value: data.code },
      { name: 'description', value: data.description || null },
      { name: 'company_id', value: data.company_id, type: sql.UniqueIdentifier },
      { name: 'is_active', value: data.is_active !== false, type: sql.Bit }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, data) {
    const fields = [];
    const params = [];

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE pay_classes
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE pay_class_id = @id;

      SELECT * FROM pay_classes WHERE pay_class_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const linkedRates = await executeQuery(
      'SELECT COUNT(*) as count FROM trade_rates WHERE pay_class_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (linkedRates[0].count > 0) {
      throw new Error('Cannot delete pay class with existing trade rates');
    }

    const result = await executeQuery(
      'DELETE FROM pay_classes WHERE pay_class_id = @id; SELECT 1 AS deleted;',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    return result.length > 0;
  }
}

module.exports = PayClass;
