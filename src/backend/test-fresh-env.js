// Force reload environment variables
delete require.cache[require.resolve('dotenv')];
require('dotenv').config();

const sql = require('mssql');

console.log('🔍 Current .env values:');
console.log(`DB_USER: ${process.env.DB_USER}`);
console.log(`DB_PASSWORD: ${process.env.DB_PASSWORD ? '***' : 'undefined'}`);
console.log(`DB_HOST: ${process.env.DB_HOST}`);
console.log(`DB_PORT: ${process.env.DB_PORT}`);
console.log(`DB_NAME: ${process.env.DB_NAME}`);
console.log('');

// Use current .env settings
const config = {
  user: process.env.DB_USER || 'nicolel',
  password: process.env.DB_PASSWORD || 'Zof88726',
  server: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ANCHOURS',
  port: parseInt(process.env.DB_PORT) || 1433,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true'
  },
  timeout: 30000,
  connectTimeout: 30000
};

async function testWithFreshEnv() {
  console.log('🔍 Testing with fresh environment variables...');
  console.log(`📍 Server: ${config.server}:${config.port}`);
  console.log(`👤 User: ${config.user}`);
  console.log(`🗄️  Database: ${config.database}`);
  console.log('');

  try {
    console.log('📡 Connecting to ANCHOURS database...');
    const pool = await sql.connect(config);
    console.log('✅ Connected to ANCHOURS successfully!');
    
    // Check tables
    const tableCheck = await pool.request().query(`
      SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_CATALOG = 'ANCHOURS'
      ORDER BY TABLE_NAME
    `);
    
    console.log(`📋 Found ${tableCheck.recordset.length} tables:`);
    tableCheck.recordset.forEach(table => {
      console.log(`   - ${table.TABLE_NAME}`);
    });
    
    await pool.close();
    console.log('');
    console.log('🎉 ANCHOURS database is ready!');
    console.log('🚀 You can now start your backend: npm run dev');
    
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('🔍 Error Details:');
    console.error(`   Code: ${error.code}`);
    console.error(`   Message: ${error.message}`);
  }
}

testWithFreshEnv().catch(console.error);
