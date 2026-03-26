const sql = require('mssql');

const config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || 'YourStrong@Passw0rd',
  server: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ANCHours',
  port: parseInt(process.env.DB_PORT) || 1433,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true', // For Azure
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true' // For self-signed certs
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

// Create connection pool
const pool = new sql.ConnectionPool(config);
const poolConnect = pool.connect();

function inferSqlType(value) {
  if (typeof value === 'boolean') return sql.Bit;
  if (typeof value === 'number') {
    return Number.isInteger(value) ? sql.Int : sql.Decimal(10, 2);
  }
  if (value instanceof Date) return sql.DateTime;
  return sql.NVarChar;
}

// Handle connection errors
pool.on('error', err => {
  console.error('SQL Server connection error:', err);
});

poolConnect.then(() => {
  console.log('Connected to SQL Server database');
}).catch(err => {
  console.error('Failed to connect to SQL Server:', err);
});

// Helper function to execute queries
async function executeQuery(query, params = []) {
  try {
    const connection = await poolConnect;
    const request = connection.request();
    
    // Add parameters to request
    params.forEach((param) => {
      if (param && param.name) {
        const type = param.type || inferSqlType(param.value);
        request.input(param.name, type, param.value);
      }
    });
    
    const result = await request.query(query);
    return result.recordset;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

// Helper function to execute stored procedures
async function executeStoredProcedure(procedureName, params = {}) {
  try {
    const connection = await poolConnect;
    const request = connection.request();
    
    // Add parameters to request
    Object.entries(params).forEach(([key, value]) => {
      request.input(key, value);
    });
    
    const result = await request.execute(procedureName);
    return result.recordset;
  } catch (error) {
    console.error('Stored procedure error:', error);
    throw error;
  }
}

// Helper function to execute scalar queries
async function executeScalar(query, params = []) {
  try {
    const connection = await poolConnect;
    const request = connection.request();
    
    // Add parameters to request
    params.forEach((param) => {
      if (param && param.name) {
        const type = param.type || inferSqlType(param.value);
        request.input(param.name, type, param.value);
      }
    });
    
    const result = await request.query(query);
    return result.recordset[0] ? Object.values(result.recordset[0])[0] : null;
  } catch (error) {
    console.error('Scalar query error:', error);
    throw error;
  }
}

module.exports = {
  sql,
  pool,
  executeQuery,
  executeStoredProcedure,
  executeScalar
};
