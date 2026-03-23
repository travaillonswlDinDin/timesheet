const { executeQuery, sql } = require('../connection-sqlserver');

class TradeAsset {
  static async findAll(filters = {}) {
    let query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
    `;
    
    const conditions = [];
    const params = [];

    if (filters.tradeClassId) {
      conditions.push('ta.trade_class_id = @tradeClassId');
      params.push({ name: 'tradeClassId', value: filters.tradeClassId, type: sql.UniqueIdentifier });
    }

    if (filters.assetId) {
      conditions.push('ta.asset_id = @assetId');
      params.push({ name: 'assetId', value: filters.assetId, type: sql.UniqueIdentifier });
    }

    if (filters.skillLevel) {
      conditions.push('ta.skill_level = @skillLevel');
      params.push({ name: 'skillLevel', value: filters.skillLevel });
    }

    if (filters.isActive !== undefined) {
      conditions.push('ta.is_active = @isActive');
      params.push({ name: 'isActive', value: filters.isActive, type: sql.Bit });
    }

    if (filters.search) {
      conditions.push('(ta.skill_level LIKE @search OR ta.certification LIKE @search OR tc.trade_class_name LIKE @search OR a.name LIKE @search)');
      params.push({ name: 'search', value: `%${filters.search}%` });
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY c.company_name, tc.trade_class_name, a.name';

    return await executeQuery(query, params);
  }

  static async findById(id) {
    const query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.trade_asset_id = @id
    `;
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result[0];
  }

  static async create(tradeAssetData) {
    const {
      trade_class_id,
      asset_id,
      skill_level,
      certification,
      minimum_experience
    } = tradeAssetData;

    const query = `
      INSERT INTO trade_assets (trade_class_id, asset_id, skill_level, certification, minimum_experience)
      VALUES (@trade_class_id, @asset_id, @skill_level, @certification, @minimum_experience);
      
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.trade_asset_id = SCOPE_IDENTITY();
    `;

    const params = [
      { name: 'trade_class_id', value: trade_class_id, type: sql.UniqueIdentifier },
      { name: 'asset_id', value: asset_id, type: sql.UniqueIdentifier },
      { name: 'skill_level', value: skill_level },
      { name: 'certification', value: certification },
      { name: 'minimum_experience', value: minimum_experience, type: sql.Int }
    ];

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async update(id, tradeAssetData) {
    const fields = [];
    const params = [];

    Object.entries(tradeAssetData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = @${key}`);
        params.push({ name: key, value: value });
      }
    });

    if (fields.length === 0) return null;

    params.push({ name: 'id', value: id, type: sql.UniqueIdentifier });

    const query = `
      UPDATE trade_assets 
      SET ${fields.join(', ')}, updated_date = GETDATE()
      WHERE trade_asset_id = @id;
      
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.trade_asset_id = @id;
    `;

    const result = await executeQuery(query, params);
    return result[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM trade_assets WHERE trade_asset_id = @id; SELECT 1 as deleted;';
    const result = await executeQuery(query, [
      { name: 'id', value: id, type: sql.UniqueIdentifier }
    ]);
    return result.length > 0;
  }

  static async getActiveTradeAssets() {
    const query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.is_active = 1 
      AND tc.is_active = 1 
      AND a.is_active = 1 
      AND c.is_active = 1
      ORDER BY c.company_name, tc.trade_class_name, a.name
    `;
    return await executeQuery(query);
  }

  static async getTradeAssetsByTradeClass(tradeClassId) {
    const query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.trade_class_id = @tradeClassId AND ta.is_active = 1
      ORDER BY a.name
    `;
    return await executeQuery(query, [
      { name: 'tradeClassId', value: tradeClassId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getTradeAssetsByAsset(assetId) {
    const query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.asset_id = @assetId AND ta.is_active = 1
      ORDER BY tc.trade_class_name
    `;
    return await executeQuery(query, [
      { name: 'assetId', value: assetId, type: sql.UniqueIdentifier }
    ]);
  }

  static async getTradeAssetsBySkillLevel(skillLevel) {
    const query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.skill_level = @skillLevel AND ta.is_active = 1
      ORDER BY c.company_name, tc.trade_class_name, a.name
    `;
    return await executeQuery(query, [
      { name: 'skillLevel', value: skillLevel }
    ]);
  }

  static async getSummary() {
    const query = 'SELECT * FROM trade_asset_summary ORDER BY company_name, trade_class_name, asset_name';
    return await executeQuery(query);
  }

  static async getTradeAssetStats() {
    const query = `
      SELECT 
        COUNT(*) as total_trade_assets,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_trade_assets,
        COUNT(DISTINCT trade_class_id) as trade_classes_count,
        COUNT(DISTINCT asset_id) as assets_count,
        COUNT(DISTINCT skill_level) as skill_levels_count,
        AVG(minimum_experience) as average_experience,
        MIN(minimum_experience) as min_experience,
        MAX(minimum_experience) as max_experience
      FROM trade_assets
    `;
    const result = await executeQuery(query);
    return result[0];
  }

  static async getSkillLevels() {
    const query = `
      SELECT DISTINCT skill_level, COUNT(*) as asset_count, AVG(minimum_experience) as avg_experience
      FROM trade_assets 
      WHERE is_active = 1
      GROUP BY skill_level
      ORDER BY skill_level
    `;
    return await executeQuery(query);
  }

  static async searchTradeAssets(searchTerm) {
    const query = `
      SELECT ta.trade_asset_id, ta.skill_level, ta.certification, ta.minimum_experience, ta.is_active, ta.created_date, ta.updated_date,
             tc.trade_class_name, tc.code as trade_class_code,
             a.name as asset_name, a.resource, a.rate as asset_rate, a.rate_code,
             c.company_name
      FROM trade_assets ta
      JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
      JOIN assets a ON ta.asset_id = a.asset_id
      JOIN companies c ON a.company_id = c.company_id
      WHERE ta.is_active = 1
      AND (
        ta.skill_level LIKE @search 
        OR ta.certification LIKE @search
        OR tc.trade_class_name LIKE @search
        OR a.name LIKE @search
        OR c.company_name LIKE @search
      )
      ORDER BY c.company_name, tc.trade_class_name, a.name
    `;
    return await executeQuery(query, [
      { name: 'search', value: `%${searchTerm}%` }
    ]);
  }
}

module.exports = TradeAsset;
