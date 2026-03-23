const sql = require('mssql');

// Use your current .env settings
const config = {
  user: 'nicolel',
  password: 'Zof88726',
  server: 'localhost',
  database: 'ANCHOURS',
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true
  },
  timeout: 30000,
  connectTimeout: 30000
};

async function testAnchoursConnection() {
  console.log('🔍 Testing ANCHOURS database connection...');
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
    
    // Test sample query
    if (tableCheck.recordset.length > 0) {
      console.log('');
      console.log('📊 Testing sample query...');
      const sampleQuery = await pool.request().query('SELECT TOP 1 * FROM employees');
      if (sampleQuery.recordset.length > 0) {
        console.log('✅ Sample query successful!');
        console.log(`👤 Sample employee: ${sampleQuery.recordset[0].first_name} ${sampleQuery.recordset[0].last_name}`);
      } else {
        console.log('📝 Employees table exists but is empty');
      }
    }
    
    await pool.close();
    console.log('');
    console.log('🎉 ANCHOURS database is ready!');
    console.log('🚀 You can now start your backend: npm run dev');
    
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('🔍 Error Details:');
    console.error(`   Code: ${error.code}`);
    console.error(`   Message: ${error.message}`);
    
    if (error.code === 'ELOGIN') {
      console.log('');
      console.log('🛠️  Try resetting password in SSMS:');
      console.log('   ALTER LOGIN nicolel WITH PASSWORD = "Zof88726";');
    }
  }
}

testAnchoursConnection().catch(console.error);
