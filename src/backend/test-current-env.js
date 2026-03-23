const sql = require('mssql');
require('dotenv').config();

// Credentials loaded from .env — no hardcoded secrets
const config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST || 'localhost',
  database: 'master',
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true
  },
  timeout: 30000,
  connectTimeout: 30000
};

async function testCurrentConfig() {
  console.log('🔍 Testing current .env configuration...');
  console.log(`📍 Server: ${config.server}:${config.port}`);
  console.log(`👤 User: ${config.user}`);
  console.log(`🗄️  Database: ${config.database}`);
  console.log('');

  if (!config.password) {
    console.error('❌ DB_PASSWORD is not set in .env');
    process.exit(1);
  }

  try {
    console.log('📡 Attempting to connect...');
    const pool = await sql.connect(config);
    console.log('✅ Connected to SQL Server successfully!');
    
    // Test query
    const result = await pool.request().query('SELECT @@VERSION as version, GETDATE() as current_time');
    console.log('✅ Query executed successfully!');
    console.log(`📅 Server Time: ${result.recordset[0].current_time}`);
    
    // Check databases
    const dbCheck = await pool.request().query(`
      SELECT name FROM sys.databases WHERE name = 'ANCHOURS'
    `);
    
    if (dbCheck.recordset.length > 0) {
      console.log('✅ ANCHOURS database found!');
      
      // Connect to ANCHOURS
      await pool.close();
      const anchoursConfig = { ...config, database: 'ANCHOURS' };
      const anchoursPool = await sql.connect(anchoursConfig);
      console.log('✅ Connected to ANCHOURS database!');
      
      const tableCheck = await anchoursPool.request().query(`
        SELECT COUNT(*) as table_count FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_CATALOG = 'ANCHOURS'
      `);
      
      console.log(`📋 Found ${tableCheck.recordset[0].table_count} tables in ANCHOURS`);
      await anchoursPool.close();
      
    } else {
      console.log('❌ ANCHOURS database not found!');
      console.log('💡 Run: CREATE DATABASE ANCHOURS;');
    }
    
    await pool.close();
    console.log('');
    console.log('🎉 Connection test successful! Your .env is working!');
    
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('🔍 Error Details:');
    console.error(`   Code: ${error.code}`);
    console.error(`   Message: ${error.message}`);
    
    console.log('');
    console.log('🛠️  Possible Issues:');
    if (error.code === 'ELOGIN') {
      console.log('   • User "nicolel" may not exist as SQL login');
      console.log('   • Password may be incorrect');
      console.log('   • SQL Server Authentication may be disabled');
    } else if (error.code === 'ESOCKET') {
      console.log('   • SQL Server service not running');
      console.log('   • Port 1433 blocked');
    }
    
    console.log('');    
    console.log('💡 Try this in SQL Server Management Studio:');
    console.log(`   CREATE LOGIN ${config.user} WITH PASSWORD = '<your_password>';`);
    console.log(`   ALTER LOGIN ${config.user} ENABLE;`);
  }
}

testCurrentConfig().catch(console.error);
