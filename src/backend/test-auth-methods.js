const sql = require('mssql');

// Test Windows Authentication
const windowsConfig = {
  server: 'localhost',
  database: 'master',
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true,
    integratedSecurity: true  // Windows Authentication
  },
  timeout: 30000,
  connectTimeout: 30000
};

// Test SA with different password scenarios
const saConfigs = [
  {
    user: 'nicolel',
    password: 'Zof88726',
    server: 'localhost',
    database: 'master',
    port: 1433,
    options: {
      encrypt: false,
      trustServerCertificate: true
    }
  },
  {
    user: 'sa',
    password: 'nicolel@Zof88726',
    server: 'localhost',
    database: 'master',
    port: 1433,
    options: {
      encrypt: false,
      trustServerCertificate: true
    }
  },
  {
    user: 'sa',
    password: '',  // Try empty password
    server: 'localhost',
    database: 'master',
    port: 1433,
    options: {
      encrypt: false,
      trustServerCertificate: true
    }
  },
  {
    user: 'sa',
    password: 'sa',  // Try default password
    server: 'localhost',
    database: 'master',
    port: 1433,
    options: {
      encrypt: false,
      trustServerCertificate: true
    }
  }
];

async function testMultipleConnections() {
  console.log('🔍 Testing multiple SQL Server connection methods...\n');

  // Test 1: Windows Authentication
  console.log('🪟 Testing Windows Authentication...');
  try {
    const pool = await sql.connect(windowsConfig);
    const result = await pool.request().query('SELECT @@VERSION as version');
    console.log('✅ Windows Authentication successful!');
    console.log(`📅 Server Time: ${new Date()}`);
    await pool.close();
    return; // If Windows works, we can use this
  } catch (error) {
    console.log('❌ Windows Authentication failed');
    console.log(`   Error: ${error.message}\n`);
  }

  // Test 2: Try different SA passwords
  for (let i = 0; i < saConfigs.length; i++) {
    const config = saConfigs[i];
    const passwordDesc = config.password === '' ? 'empty' : config.password;
    
    console.log(`🔑 Testing SA with password: "${passwordDesc}"...`);
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query('SELECT @@VERSION as version');
      console.log('✅ SA Authentication successful!');
      console.log(`📅 Server Time: ${new Date()}`);
      console.log(`🔑 Working password: "${passwordDesc}"`);
      
      // Update .env file with working password
      if (config.password !== '') {
        console.log('\n💡 Update your .env file with:');
        console.log(`DB_PASSWORD=${config.password}`);
      }
      
      await pool.close();
      return;
    } catch (error) {
      console.log('❌ SA Authentication failed');
      console.log(`   Error: ${error.message}\n`);
    }
  }

  console.log('🚨 All authentication methods failed!');
  console.log('\n📋 Next Steps:');
  console.log('1. Enable SQL Server Authentication in SSMS');
  console.log('2. Reset SA password in SSMS');
  console.log('3. Create a new SQL user with proper permissions');
  console.log('4. Use Windows Authentication instead');
}

// Run the test
testMultipleConnections().catch(console.error);
