const sql = require('mssql');
require('dotenv').config();

// Credentials loaded from .env — no hardcoded secrets
const config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ANCHOURS',
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

async function checkTablesAndData() {
  console.log('🔍 Checking ANCHOURS database tables and data...');
  
  try {
    const pool = await sql.connect(config);
    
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
    
    // Check if tables have data
    if (tableCheck.recordset.length > 0) {
      console.log('');
      console.log('📊 Checking table data:');
      
      // Check employees
      const empCount = await pool.request().query('SELECT COUNT(*) as count FROM employees');
      console.log(`   👥 Employees: ${empCount.recordset[0].count} records`);
      
      // Check projects
      const projCount = await pool.request().query('SELECT COUNT(*) as count FROM projects');
      console.log(`   📁 Projects: ${projCount.recordset[0].count} records`);
      
      // Check timesheet entries
      const timeCount = await pool.request().query('SELECT COUNT(*) as count FROM timesheet_entries');
      console.log(`   🕐 Timesheet Entries: ${timeCount.recordset[0].count} records`);
      
      if (empCount.recordset[0].count === 0) {
        console.log('');
        console.log('⚠️  No data found! Tables are empty.');
        console.log('💡 The frontend might appear blank because there\'s no data to display.');
        console.log('📝 Sample data should have been created by the schema script.');
      }
    }
    
    await pool.close();
    console.log('');
    console.log('🎯 Next steps:');
    console.log('   1. If tables are missing, run the schema script');
    console.log('   2. If tables are empty, add sample data');
    console.log('   3. Start frontend: npm run dev');
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
  }
}

checkTablesAndData().catch(console.error);
