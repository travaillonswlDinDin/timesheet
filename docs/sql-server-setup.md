# SQL Server Setup Instructions for ANCHours

## Prerequisites
- SQL Server 2019 or later
- Node.js 18+
- SQL Server Management Studio (SSMS) or similar tool

## Database Setup

### 1. Create Database
```sql
CREATE DATABASE ANCHours;
GO
```

### 2. Run Schema Script
Execute the `src/database/schema-sqlserver.sql` script in SQL Server Management Studio or using sqlcmd:

```bash
sqlcmd -S localhost -U sa -P YourStrong@Passw0rd -d ANCHours -i src/database/schema-sqlserver.sql
```

### 3. Verify Setup
Check that tables were created:
```sql
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_CATALOG = 'ANCHours';
GO
```

## Configuration

### 1. Environment Variables
Copy `.env.example` to `.env` and update with your SQL Server settings:

```env
# Database Configuration (SQL Server)
DB_HOST=localhost
DB_PORT=1433
DB_NAME=ANCHours
DB_USER=sa
DB_PASSWORD=YourStrong@Passw0rd
DB_ENCRYPT=false
DB_TRUST_CERT=true
```

### 2. SQL Server Authentication
Ensure SQL Server is configured for:
- SQL Server Authentication mode
- TCP/IP protocol enabled
- Port 1433 open (or your configured port)

## Connection Options

### Windows Authentication
```env
DB_HOST=localhost
DB_PORT=1433
DB_NAME=ANCHours
DB_USER=your-windows-username
DB_PASSWORD=your-windows-password
DB_ENCRYPT=false
DB_TRUST_CERT=true
DB_DOMAIN=your-domain
```

### Azure SQL Database
```env
DB_HOST=your-server.database.windows.net
DB_PORT=1433
DB_NAME=ANCHours
DB_USER=your-username@your-server
DB_PASSWORD=your-password
DB_ENCRYPT=true
DB_TRUST_CERT=false
```

## Testing the Connection

### 1. Backend Connection
Update the backend to use SQL Server models:

```javascript
// In your routes, change:
const Employee = require('../../database/models/Employee');
// To:
const Employee = require('../../database/models/Employee-sqlserver');
```

### 2. Test Query
Run this simple test to verify connectivity:

```javascript
const { executeQuery } = require('./src/database/connection-sqlserver');

async function testConnection() {
  try {
    const result = await executeQuery('SELECT COUNT(*) as count FROM employees');
    console.log('Connection successful. Employee count:', result[0].count);
  } catch (error) {
    console.error('Connection failed:', error);
  }
}

testConnection();
```

## Common Issues

### 1. Login Failed
- Verify SQL Server Authentication is enabled
- Check username/password credentials
- Ensure user has proper database permissions

### 2. Connection Timeout
- Check SQL Server service is running
- Verify TCP/IP is enabled in SQL Server Configuration Manager
- Check firewall settings for port 1433

### 3. Encryption Issues
- Set `DB_ENCRYPT=false` for local development
- Set `DB_TRUST_CERT=true` for self-signed certificates

## Performance Optimization

### 1. Indexes
The schema includes essential indexes. For large datasets, consider additional indexes:

```sql
-- Additional performance indexes
CREATE INDEX IX_timesheet_entries_employee_project ON timesheet_entries(employee_id, project_id);
CREATE INDEX IX_timesheet_entries_date_status ON timesheet_entries(work_date, status);
GO
```

### 2. Connection Pooling
The connection pool is configured with:
- Max connections: 10
- Min connections: 0
- Idle timeout: 30 seconds

Adjust in `connection-sqlserver.js` if needed.

## Backup and Maintenance

### 1. Regular Backups
```sql
-- Full backup
BACKUP DATABASE ANCHours TO DISK = 'C:\Backup\ANCHours.bak';
GO

-- Differential backup
BACKUP DATABASE ANCHours TO DISK = 'C:\Backup\ANCHours_diff.bak' WITH DIFFERENTIAL;
GO
```

### 2. Maintenance
```sql
-- Update statistics
EXEC sp_updatestats;
GO

-- Rebuild indexes
EXEC sp_msforeachtable 'DBCC DBREINDEX('?')';
GO
```

## Migration from PostgreSQL

If migrating from PostgreSQL:

1. Export data from PostgreSQL
2. Transform data types (UUID → UNIQUEIDENTIFIER, etc.)
3. Import into SQL Server using the provided schema
4. Update application models to use SQL Server versions

## Security Considerations

1. Use parameterized queries (implemented in the models)
2. Enable connection encryption in production
3. Use least-privilege database users
4. Regular security patches for SQL Server
5. Enable SQL Server Audit for compliance
