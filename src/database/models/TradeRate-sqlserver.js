const { executeQuery, sql } = require('../connection-sqlserver');

class TradeRate {
  static async findAll(filters = {}) {
    let query = `
      SELECT tr.*, tc.trade_class_name, tc.description AS trade_class_description, tc.code AS trade_class_code,
             pc.pay_class_name, pc.code AS pay_class_code
      FROM trade_rates tr
      JOIN trade_classes tc ON tr.trade_class_id = tc.trade_class_id
      JOIN pay_classes pc ON tr.pay_class_id = pc.pay_class_id
    `;

    const conditions = [];
    const params = [];

    if (filters.tradeClassId) {
      conditions.push('tr.trade_class_id = @tradeClassId');
      params.push({ name: 'tradeClassId', value: filters.tradeClassId, type: sql.UniqueIdentifier });
    }

    if (filters.payClassId) {
      conditions.push('tr.pay_class_id = @payClassId');
      params.push({ name: 'payClassId', value: filters.payClassId, type: sql.UniqueIdentifier });
    }

    if (filters.isActive !== undefined) {
      conditions.push('tr.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY tc.trade_class_name, pc.pay_class_name, tr.effective_date DESC';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT tr.*, tc.trade_class_name, tc.description AS trade_class_description, tc.code AS trade_class_code,
             pc.pay_class_name, pc.code AS pay_class_code
      FROM trade_rates tr
      JOIN trade_classes tc ON tr.trade_class_id = tc.trade_class_id
      JOIN pay_classes pc ON tr.pay_class_id = pc.pay_class_id
      WHERE tr.trade_rate_id = @id
    `;

    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    return result[0];
  }

  static async create(data) {
    const query = `
      INSERT INTO trade_rates (trade_rate_name, trade_class_id, pay_class_id, pay_code, rate_cost, effective_date, end_date, is_active)
      OUTPUT INSERTED.*
      SELECT
        CONCAT('TR-', RIGHT(CONCAT('00000', CAST(COALESCE(MAX(TRY_CAST(SUBSTRING(trade_rate_name, 4, 20) AS INT)), 0) + 1 AS VARCHAR(20))), 5)),
        @trade_class_id,
        @pay_class_id,
        @pay_code,
        @rate_cost,
        @effective_date,
        @end_date,
        @is_active
      FROM trade_rates WITH (UPDLOCK, HOLDLOCK)
    `;

    const params = [
      { name: 'trade_class_id', value: data.trade_class_id, type: sql.UniqueIdentifier },
      { name: 'pay_class_id', value: data.pay_class_id, type: sql.UniqueIdentifier },
      { name: 'pay_code', value: data.pay_code, type: sql.NVarChar(50) },
      { name: 'rate_cost', value: data.rate_cost, type: sql.Decimal(10, 2) },
      { name: 'effective_date', value: data.effective_date, type: sql.Date },
      { name: 'end_date', value: data.end_date || null, type: sql.Date },
      { name: 'is_active', value: data.is_active !== false, type: sql.Bit }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, data) {
    const fields = [];
    const params = [];

    delete data.trade_rate_name;

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE trade_rates
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE trade_rate_id = @id;

      SELECT * FROM trade_rates WHERE trade_rate_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const result = await executeQuery(
      'DELETE FROM trade_rates WHERE trade_rate_id = @id; SELECT 1 AS deleted;',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    return result.length > 0;
  }
}

module.exports = TradeRate;
