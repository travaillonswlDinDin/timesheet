# Quick Setup Guide for ANCHours Timesheet Application

## Prerequisites
- Node.js 18+ 
- SQL Server 2019+
- Git

## 1. Database Setup

### Create Database
```sql
CREATE DATABASE ANCHours;
GO
```

### Run Schema
Execute `src/database/schema-sqlserver.sql` in SQL Server Management Studio.

## 2. Backend Setup (Node.js)

```bash
cd src/backend
npm install
```

### Environment Configuration
Copy `.env.example` to `.env` and configure:
```env
NODE_ENV=development
PORT=3001

# SQL Server Configuration
DB_HOST=localhost
DB_PORT=1433
DB_NAME=ANCHours
DB_USER=sa
DB_PASSWORD=YourStrong@Passw0rd
DB_ENCRYPT=false
DB_TRUST_CERT=true

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h
```

### Update Routes to Use SQL Server
In your route files, change:
```javascript
// From:
const Employee = require('../../database/models/Employee');
// To:
const Employee = require('../../database/models/Employee-sqlserver');
```

### Start Backend
```bash
npm run dev
```
Backend will run on http://localhost:3001

## 3. Frontend Setup (React)

```bash
cd src/frontend
npm install
```

### Environment Configuration
Create `.env` file:
```env
VITE_API_URL=http://localhost:3001/api
```

### Start Frontend
```bash
npm run dev
```
Frontend will run on http://localhost:3000

## 4. Full Application Start

From root directory:
```bash
npm run dev
```
This starts both backend and frontend concurrently.

## 5. Verify Installation

1. Open http://localhost:3000 in browser
2. Should see ANCHours dashboard
3. API health check: http://localhost:3001/health

## Features Available

### 🕐 **Timesheet Management**
- Create, edit, delete timesheet entries
- Auto-calculate hours worked
- Validation and business rules
- Approval workflows

### 👥 **Employee Management**
- Employee profiles and roles
- Manager-subordinate relationships
- Active/inactive status

### 📁 **Project Management**
- Project creation and assignment
- Budget tracking
- Team management

### 📊 **Reporting & Analytics**
- Employee timesheet reports
- Project utilization reports
- Payroll calculations
- Dashboard metrics

### 🔐 **Security Features**
- Input validation
- SQL injection protection
- CORS configuration
- Helmet security headers

## API Endpoints

### Employees
- GET /api/employees - List all employees
- POST /api/employees - Create employee
- GET /api/employees/:id - Get employee details
- PUT /api/employees/:id - Update employee
- DELETE /api/employees/:id - Delete employee

### Projects
- GET /api/projects - List all projects
- POST /api/projects - Create project
- GET /api/projects/:id - Get project details
- PUT /api/projects/:id - Update project
- DELETE /api/projects/:id - Delete project

### Timesheets
- GET /api/timesheets - List timesheet entries
- POST /api/timesheets - Create timesheet entry
- GET /api/timesheets/:id - Get timesheet entry
- PUT /api/timesheets/:id - Update timesheet entry
- POST /api/timesheets/:id/submit - Submit for approval
- POST /api/timesheets/:id/approve - Approve entry
- POST /api/timesheets/:id/reject - Reject entry

### Reports
- GET /api/reports/dashboard - Dashboard metrics
- GET /api/reports/employee/:id - Employee report
- GET /api/reports/project/:id - Project report
- GET /api/reports/payroll - Payroll report

## Development Workflow

### Adding New Features
1. Update BLML/DBML models first
2. Add/modify database schema if needed
3. Create/update backend models
4. Add API routes
5. Update React components
6. Test with sample data

### Code Structure
```
ANCHours/
├── models/                    # BLML/DBML definitions
├── src/
│   ├── backend/              # Node.js/Express API
│   │   ├── routes/          # API endpoints
│   │   └── server.js        # Server entry point
│   ├── frontend/            # React application
│   │   ├── src/
│   │   │   ├── pages/      # React page components
│   │   │   ├── components/ # Reusable components
│   │   │   └── services/   # API service layer
│   │   └── package.json
│   └── database/            # SQL Server models & schema
└── package.json             # Root package.json
```

## Troubleshooting

### Backend Issues
- Check SQL Server connection
- Verify environment variables
- Check database schema is applied

### Frontend Issues
- Clear browser cache
- Check API URL configuration
- Verify backend is running

### Database Issues
- Ensure SQL Server service is running
- Check connection permissions
- Verify database exists

## Production Deployment

### Backend
```bash
cd src/backend
npm run start
```

### Frontend
```bash
cd src/frontend
npm run build
```

Deploy built files to web server like Nginx or IIS.
