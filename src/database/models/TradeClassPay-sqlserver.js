const { executeQuery, sql } = require('../connection-sqlserver');

class TradeClassPay {
  static async findAll(filters = {}) {
    let query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
    `;
    
    const conditions = [];
    const params = [];

    if (filters.tradeClassId) {
      conditions.push('tcp.trade_class_id = @tradeClassId');
      params.push({ name: 'tradeClassId', value: filters.tradeClassId, type: sql.UniqueIdentifier });
    }

    if (filters.companyId) {
      conditions.push('tcp.company_id = @companyId');
      params.push({ name: 'companyId', value: filters.companyId, type: sql.UniqueIdentifier });
    }

    if (filters.isActive !== undefined) {
      conditions.push('tcp.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (filters.effectiveDate) {
      conditions.push('tcp.effective_date <= @effectiveDate AND (tcp.end_date IS NULL OR tcp.end_date >= @effectiveDate)');
      params.push({ name: 'effectiveDate', value: filters.effectiveDate, type: sql.Date });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY c.company_name, tc.trade_class_name, tcp.effective_date DESC';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.trade_class_pay_id = @id
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async create(payData) {
    const {
      trade_class_id,
      company_id,
      base_rate,
      overtime_rate,
      double_time_rate,
      effective_date,
      end_date
    } = payData;

    const query = `
      INSERT INTO trade_class_pay (trade_class_id, company_id, base_rate, overtime_rate, double_time_rate, effective_date, end_date)
      VALUES (@trade_class_id, @company_id, @base_rate, @overtime_rate, @double_time_rate, @effective_date, @end_date);
      
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.trade_class_pay_id = SCOPE_IDENTITY();
    `;

    const params = [
      { name: 'trade_class_id', value: trade_class_id, type: sql.UniqueIdentifier },
      { name: 'company_id', value: company_id, type: sql.UniqueIdentifier },
      { name: 'base_rate', value: base_rate, type: sql.Decimal(10, 2) },
      { name: 'overtime_rate', value: overtime_rate, type: sql.Decimal(10, 2) },
      { name: 'double_time_rate', value: double_time_rate, type: sql.Decimal(10, 2) },
      { name: 'effective_date', value: effective_date, type: sql.Date },
      { name: 'end_date', value: end_date, type: sql.Date }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, payData) {
    const fields = [];
    const params = [];

    Object.entries(payData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE trade_class_pay 
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE trade_class_pay_id = @id;
      
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.trade_class_pay_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM trade_class_pay WHERE trade_class_pay_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async getActivePayRates() {
    const query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.is_active = 1 
      AND tc.is_active = 1 
      AND c.is_active = 1
      AND (tcp.end_date IS NULL OR tcp.end_date >= CAST(GETDATE() AS DATE))
      ORDER BY c.company_name, tc.trade_class_name
    `;
    return await executeQuery(query);
  }

  static async getPayRatesByTradeClass(tradeClassId) {
    const query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.trade_class_id = @tradeClassId AND tcp.is_active = 1
      ORDER BY c.company_name, tcp.effective_date DESC
    `;
    return await executeQuery(query, [
      { name: 'tradeClassId', value: tradeClassId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getPayRatesByCompany(companyId) {
    const query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.company_id = @companyId AND tcp.is_active = 1
      ORDER BY tc.trade_class_name, tcp.effective_date DESC
    `;
    return await executeQuery(query, [
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getCurrentPayRate(tradeClassId, companyId) {
    const query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.trade_class_id = @tradeClassId 
      AND tcp.company_id = @companyId 
      AND tcp.is_active = 1
      AND tcp.effective_date <= CAST(GETDATE() AS DATE)
      AND (tcp.end_date IS NULL OR tcp.end_date >= CAST(GETDATE() AS DATE))
      ORDER BY tcp.effective_date DESC
    `;
    const result = await executeQuery(query, [
      { name: 'tradeClassId', value: tradeClassId, type: sql.UniqueIdentifier },
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async getSummary() {
    const query = 'SELECT * FROM trade_class_pay_summary ORDER BY company_name, trade_class_name';
    return await executeQuery(query);
  }

  static async getPayRateStats() {
    const query = `
      SELECT 
        COUNT(*) as total_pay_rates,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_pay_rates,
        COUNT(DISTINCT trade_class_id) as trade_classes_count,
        COUNT(DISTINCT company_id) as companies_count,
        AVG(base_rate) as average_base_rate,
        MIN(base_rate) as min_base_rate,
        MAX(base_rate) as max_base_rate
      FROM trade_class_pay
    `;
    const result = await executeQuery(query);
    return result[0];
  }

  static async searchPayRates(searchTerm) {
    const query = `
      SELECT tcp.*, tc.trade_class_name, tc.code as trade_class_code, 
             c.company_name, c.contact_email as company_contact
      FROM trade_class_pay tcp
      JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
      JOIN companies c ON tcp.company_id = c.company_id
      WHERE tcp.is_active = 1
      AND (
        tc.trade_class_name LIKE @search 
        OR tc.code LIKE @search
        OR c.company_name LIKE @search
      )
      ORDER BY c.company_name, tc.trade_class_name
    `;
    return await executeQuery(query, [
      { name: 'search', value: `%${searchTerm}%` }
    ]);
  }
}

module.exports = TradeClassPay;
