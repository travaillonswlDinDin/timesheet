const { executeQuery, sql } = require('../connection-sqlserver');

class Asset {
  static async findAll(filters = {}) {
    let query = `
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
    `;
    
    const conditions = [];
    const params = [];

    if (filters.companyId) {
      conditions.push('a.company_id = @companyId');
      params.push({ name: 'companyId', value: filters.companyId, type: sql.UniqueIdentifier });
    }

    if (filters.rateCode) {
      conditions.push('a.rate_code = @rateCode');
      params.push({ name: 'rateCode', value: filters.rateCode });
    }

    if (filters.isActive !== undefined) {
      conditions.push('a.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (filters.search) {
      conditions.push('(a.name LIKE @search OR a.description LIKE @search OR a.resource LIKE @search)');
      params.push({ name: 'search', value: `%${filters.search}%` });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY c.company_name, a.name';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.asset_id = @id
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async create(assetData) {
    const {
      name,
      description,
      resource,
      rate,
      rate_code,
      company_id
    } = assetData;

    const query = `
      INSERT INTO assets (name, description, resource, rate, rate_code, company_id)
      VALUES (@name, @description, @resource, @rate, @rate_code, @company_id);
      
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.asset_id = SCOPE_IDENTITY();
    `;

    const params = [
      { name: 'name', value: name },
      { name: 'description', value: description },
      { name: 'resource', value: resource },
      { name: 'rate', value: rate, type: sql.Decimal(10, 2) },
      { name: 'rate_code', value: rate_code },
      { name: 'company_id', value: company_id, type: sql.UniqueIdentifier }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, assetData) {
    const fields = [];
    const params = [];

    Object.entries(assetData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE assets 
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE asset_id = @id;
      
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.asset_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    // Check if asset is referenced in any timesheet entries (if assets are linked to timesheets)
    // For now, we'll allow deletion but could add constraints later
    
    const query = 'DELETE FROM assets WHERE asset_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async getActiveAssets() {
    const query = `
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.is_active = 1 AND c.is_active = 1
      ORDER BY c.company_name, a.name
    `;
    return await executeQuery(query);
  }

  static async getAssetsByCompany(companyId) {
    const query = `
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.company_id = @companyId AND a.is_active = 1
      ORDER BY a.name
    `;
    return await executeQuery(query, [
      { name: 'companyId', value: companyId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getAssetsByRateCode(rateCode) {
    const query = `
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.rate_code = @rateCode AND a.is_active = 1
      ORDER BY c.company_name, a.name
    `;
    return await executeQuery(query, [
      { name: 'rateCode', value: rateCode }
    ]);
  }

  static async getSummary() {
    const query = 'SELECT * FROM asset_summary ORDER BY company_name, name';
    return await executeQuery(query);
  }

  static async getRateCodes() {
    const query = `
      SELECT DISTINCT rate_code, COUNT(*) as asset_count, AVG(rate) as average_rate
      FROM assets 
      WHERE is_active = 1
      GROUP BY rate_code
      ORDER BY rate_code
    `;
    return await executeQuery(query);
  }

  static async searchAssets(searchTerm) {
    const query = `
      SELECT a.*, c.company_name, c.contact_email as company_contact
      FROM assets a
      JOIN companies c ON a.company_id = c.company_id
      WHERE a.is_active = 1 AND c.is_active = 1
      AND (
        a.name LIKE @search 
        OR a.description LIKE @search 
        OR a.resource LIKE @search
        OR c.company_name LIKE @search
      )
      ORDER BY c.company_name, a.name
    `;
    return await executeQuery(query, [
      { name: 'search', value: `%${searchTerm}%` }
    ]);
  }

  static async getAssetStats() {
    const query = `
      SELECT 
        COUNT(*) as total_assets,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_assets,
        COUNT(CASE WHEN is_active = 0 THEN 1 END) as inactive_assets,
        COUNT(DISTINCT company_id) as companies_with_assets,
        AVG(CASE WHEN is_active = 1 THEN rate END) as average_rate,
        MIN(CASE WHEN is_active = 1 THEN rate END) as min_rate,
        MAX(CASE WHEN is_active = 1 THEN rate END) as max_rate
      FROM assets
    `;
    const result = await executeQuery(query);
    return result[0];
  }
}

module.exports = Asset;
