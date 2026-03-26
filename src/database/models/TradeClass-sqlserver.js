const { executeQuery, sql } = require('../connection-sqlserver');

class TradeClass {
  static async findAll(filters = {}) {
    let query = 'SELECT * FROM trade_classes';
    
    const conditions = [];
    const params = [];

    if (filters.isActive !== undefined) {
      conditions.push('is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (filters.search) {
      conditions.push('(trade_class_name LIKE @search OR description LIKE @search OR code LIKE @search)');
      params.push({ name: 'search', value: `%${filters.search}%` });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY trade_class_name';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = 'SELECT * FROM trade_classes WHERE trade_class_id = @id';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async findByCode(code) {
    const query = 'SELECT * FROM trade_classes WHERE code = @code';
    const result = await executeQuery(query, [
      { name: 'code', value: code }
    ]);
    return result[0];
  }

  static async create(tradeClassData) {
    const {
      trade_class_name,
      description,
      code
    } = tradeClassData;

    const query = `
      INSERT INTO trade_classes (trade_class_name, description, code)
      OUTPUT INSERTED.*
      VALUES (@trade_class_name, @description, @code);
    `;

    const params = [
      { name: 'trade_class_name', value: trade_class_name },
      { name: 'description', value: description },
      { name: 'code', value: code }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, tradeClassData) {
    const fields = [];
    const params = [];

    Object.entries(tradeClassData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE trade_classes 
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE trade_class_id = @id;
      
      SELECT * FROM trade_classes WHERE trade_class_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const existing = await executeQuery(
      'SELECT trade_class_id FROM trade_classes WHERE trade_class_id = @id',
      [{ name: 'id', value: id, type: sql.UniqueIdentifier }]
    );

    if (existing.length === 0) {
      return { found: false, deleted: false };
    }

    const query = `
      BEGIN TRY
        BEGIN TRANSACTION;

        -- Remove employee links to this trade class first
        UPDATE employees
        SET trade_class_id = NULL, updated_at = GETDATE()
        WHERE trade_class_id = @id;

        -- Remove dependent pay/rate mappings and asset mappings
        DELETE FROM trade_rates WHERE trade_class_id = @id;
        DELETE FROM trade_class_pay WHERE trade_class_id = @id;
        DELETE FROM trade_assets WHERE trade_class_id = @id;

        -- Delete the trade class
        DELETE FROM trade_classes WHERE trade_class_id = @id;

        COMMIT TRANSACTION;
        SELECT 1 AS deleted;
      END TRY
      BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
      END CATCH
    `;

    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);

    return { found: true, deleted: result.length > 0 };
  }

  static async getActiveTradeClasses() {
    const query = 'SELECT * FROM trade_classes WHERE is_active = 1 ORDER BY trade_class_name';
    return await executeQuery(query);
  }

  static async getSummary() {
    const query = 'SELECT * FROM trade_class_summary ORDER BY trade_class_name';
    return await executeQuery(query);
  }

  static async searchTradeClasses(searchTerm) {
    const query = `
      SELECT * FROM trade_classes 
      WHERE is_active = 1 
      AND (trade_class_name LIKE @search OR description LIKE @search OR code LIKE @search)
      ORDER BY trade_class_name
    `;
    return await executeQuery(query, [
      { name: 'search', value: `%${searchTerm}%` }
    ]);
  }

  static async getTradeClassStats() {
    const query = `
      SELECT 
        COUNT(*) as total_trade_classes,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_trade_classes,
        COUNT(CASE WHEN is_active = 0 THEN 1 END) as inactive_trade_classes
      FROM trade_classes
    `;
    const result = await executeQuery(query);
    return result[0];
  }
}

module.exports = TradeClass;
