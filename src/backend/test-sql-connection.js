const sql = require('mssql');
require('dotenv').config();

// Credentials loaded from .env — no hardcoded secrets
const config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST || 'localhost',
  database: 'master', // Test with master database first
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true
  },
  timeout: 30000,
  connectTimeout: 30000
};

async function testSQLConnection() {
  console.log('🔍 Testing SQL Server connection...');
  console.log(`📍 Server: ${config.server}:${config.port}`);
  console.log(`👤 User: ${config.user}`);
  console.log(`🗄️  Database: ${config.database}`);
  console.log('');

  try {
    // Test 1: Basic connection
    console.log('📡 Attempting to connect...');
    const pool = await sql.connect(config);
    console.log('✅ Connected to SQL Server successfully!');
    
    // Test 2: Simple query
    console.log('📊 Testing query execution...');
    const result = await pool.request().query('SELECT @@VERSION as version, GETDATE() as current_time');
    console.log('✅ Query executed successfully!');
    console.log(`📅 Server Time: ${result.recordset[0].current_time}`);
    console.log(`🔧 SQL Version: ${result.recordset[0].version.substring(0, 50)}...`);
    
    // Test 3: Check if ANCHours database exists
    console.log('🗄️  Checking ANCHOURS database...');
    const dbCheck = await pool.request().query(`
      SELECT name FROM sys.databases WHERE name = 'ANCHOURS'
    `);
    
    if (dbCheck.recordset.length > 0) {
      console.log('✅ ANCHOURS database found!');
      
      // Test 4: Connect to ANCHOURS database
      console.log('📡 Testing ANCHOURS database connection...');
      await pool.close();
      
      const anchoursConfig = { ...config, database: 'ANCHOURS' };
      const anchoursPool = await sql.connect(anchoursConfig);
      console.log('✅ Connected to ANCHOURS database!');
      
      // Test 5: Check if tables exist
      const tableCheck = await anchoursPool.request().query(`
        SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_CATALOG = 'ANCHOURS'
        ORDER BY TABLE_NAME
      `);
      
      console.log(`📋 Found ${tableCheck.recordset.length} tables:`);
      tableCheck.recordset.forEach(table => {
        console.log(`   - ${table.TABLE_NAME}`);
      });
      
      await anchoursPool.close();
      
    } else {
      console.log('❌ ANCHOURS database not found!');
      console.log('💡 Please create the database first:');
      console.log('   CREATE DATABASE ANCHOURS;');
    }
    
    console.log('');
    console.log('🎉 All tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('🔍 Error Details:');
    console.error(`   Code: ${error.code}`);
    console.error(`   Message: ${error.message}`);
    
    console.log('');
    console.log('🛠️  Common Solutions:');
    
    if (error.code === 'ELOGIN') {
      console.log('   • Check username and password');
      console.log('   • Verify SQL Server Authentication is enabled');
    } else if (error.code === 'ESOCKET') {
      console.log('   • Ensure SQL Server is running');
      console.log('   • Check port 1433 is open');
      console.log('   • Verify TCP/IP is enabled in SQL Server Configuration');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('   • SQL Server service may not be running');
      console.log('   • Port 1433 may be blocked by firewall');
    } else if (error.message.includes('ENOTFOUND')) {
      console.log('   • Check server name/hostname');
      console.log('   • Try using IP address instead of localhost');
    }
    
    console.log('');
    console.log('📋 SQL Server Configuration Checklist:');
    console.log('   ✅ SQL Server service is running');
    console.log('   ✅ TCP/IP protocol is enabled');
    console.log('   ✅ Port 1433 is open in firewall');
    console.log('   ✅ SQL Server Authentication is enabled');
    console.log('   ✅ User has proper permissions');
  }
}

// Run the test
testSQLConnection().catch(console.error);

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n👋 Connection test interrupted');
  process.exit(0);
});
