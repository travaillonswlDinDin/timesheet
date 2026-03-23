const sql = require('mssql');

// Windows Authentication configuration
const config = {
  server: 'localhost',
  database: 'master',
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true,
    integratedSecurity: true  // This uses Windows Authentication
  },
  timeout: 30000,
  connectTimeout: 30000
};

async function testWindowsAuth() {
  console.log('🔍 Testing Windows Authentication...');
  console.log(`📍 Server: ${config.server}:${config.port}`);
  console.log(`🪟 Authentication: Windows Integrated`);
  console.log(`🗄️  Database: ${config.database}`);
  console.log('');

  try {
    console.log('📡 Attempting to connect with Windows Authentication...');
    const pool = await sql.connect(config);
    console.log('✅ Connected to SQL Server successfully!');
    
    const result = await pool.request().query('SELECT @@VERSION as version, GETDATE() as current_time, SUSER_NAME() as current_user');
    console.log('✅ Query executed successfully!');
    console.log(`📅 Server Time: ${result.recordset[0].current_time}`);
    console.log(`👤 Current User: ${result.recordset[0].current_user}`);
    
    // Check ANCHOURS database
    const dbCheck = await pool.request().query(`
      SELECT name FROM sys.databases WHERE name = 'ANCHOURS'
    `);
    
    if (dbCheck.recordset.length > 0) {
      console.log('✅ ANCHOURS database found!');
    } else {
      console.log('❌ ANCHOURS database not found!');
    }
    
    await pool.close();
    console.log('');
    console.log('🎉 Windows Authentication works!');
    console.log('💡 Update your connection to use integratedSecurity: true');
    
  } catch (error) {
    console.error('❌ Windows Authentication failed!');
    console.error('🔍 Error Details:');
    console.error(`   Code: ${error.code}`);
    console.error(`   Message: ${error.message}`);
    
    console.log('');
    console.log('🛠️  You need to create the SQL login first:');
    console.log('   1. Open SQL Server Management Studio');
    console.log('   2. Connect with Windows Authentication');
    console.log(`   3. Run: CREATE LOGIN ${process.env.DB_USER} WITH PASSWORD = '<your_password>';`);
  }
}

testWindowsAuth().catch(console.error);
