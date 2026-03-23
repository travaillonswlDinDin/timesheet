# ANCHours Timesheet Application

A comprehensive timesheet management system built on BLML (Business Logic Modeling Language) and DBML (Domain Behavior Modeling Language) grammars.

## Architecture

This application follows a model-driven architecture using:

- **DBML**: Defines the domain model, entities, relationships, and workflows
- **BLML**: Defines business logic, calculations, validations, and rules

## Project Structure

```
ANCHours/
├── models/                    # Model definitions
│   ├── timesheet-domain.dbml  # DBML domain model
│   └── timesheet-logic.blml   # BLML business logic
├── src/
│   ├── backend/               # Node.js/Express API server
│   ├── frontend/              # React web application
│   ├── database/              # Database schemas and migrations
│   ├── api/                   # API route definitions
│   └── services/              # Business logic services
├── tests/                     # Test suites
├── docs/                      # Documentation
└── config/                    # Configuration files
```

## Features

### Core Functionality
- Employee management and profiles
- Project and assignment tracking
- Timesheet entry with validation
- Approval workflows
- Automated calculations (overtime, pay, etc.)

### Business Logic (BLML)
- Time validation rules
- Overtime calculations
- Approval workflows
- Payroll calculations
- Compliance checking
- Audit logging
- Notifications

### Domain Model (DBML)
- Employee, Project, TimesheetEntry entities
- Role-based permissions
- Lifecycle management
- Workflow definitions
- Metrics and reporting

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL or MySQL
- Git

### Installation

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up database configuration in `config/database.json`
4. Run migrations: `npm run db:migrate`
5. Seed data: `npm run db:seed`
6. Start development server: `npm run dev`

### Development

- Backend API runs on http://localhost:3001
- Frontend runs on http://localhost:3000
- API documentation available at http://localhost:3001/api-docs

## Model-Driven Development

This application uses a model-driven approach where:

1. **DBML** defines the structure and behavior of domain entities
2. **BLML** defines the business rules and logic
3. Code generation transforms these models into executable applications

### Key Benefits

- **Consistency**: Business logic is centrally defined and enforced
- **Maintainability**: Changes to models automatically propagate through the system
- **Validation**: Built-in validation rules ensure data integrity
- **Auditability**: All business rules are explicitly defined and traceable

## API Endpoints

### Employee Management
- GET /api/employees - List all employees
- POST /api/employees - Create new employee
- GET /api/employees/:id - Get employee details
- PUT /api/employees/:id - Update employee
- DELETE /api/employees/:id - Delete employee

### Project Management
- GET /api/projects - List all projects
- POST /api/projects - Create new project
- GET /api/projects/:id - Get project details
- PUT /api/projects/:id - Update project

### Timesheet Operations
- GET /api/timesheets - Get timesheet entries
- POST /api/timesheets - Create timesheet entry
- PUT /api/timesheets/:id/approve - Approve entry
- PUT /api/timesheets/:id/reject - Reject entry

### Reporting
- GET /api/reports/weekly/:employeeId - Weekly timesheet report
- GET /api/reports/project/:projectId - Project utilization report
- GET /api/reports/payroll/:period - Payroll report

## Business Rules

### Time Entry Validation
- Start time must be before end time
- Maximum 24 hours per entry
- No future date entries
- Employee must be assigned to project
- Project must be active

### Approval Workflow
- Entries ≤ 8 hours: Auto-approval
- Entries > 8 hours: Manager approval required
- High-value projects: Senior approval required
- Self-approval not allowed

### Compliance
- Audit trail for all changes
- Data retention policies
- Government project compliance
- Labor law adherence

## Testing

Run the test suite: `npm test`

Test categories:
- Unit tests for business logic
- Integration tests for API endpoints
- Model validation tests
- Workflow tests

## Deployment

### Production Build
1. Build frontend: `npm run build`
2. Start production server: `npm start`
3. Configure reverse proxy (nginx/Apache)
4. Set up SSL certificates
5. Configure monitoring

### Environment Variables
- DATABASE_URL
- JWT_SECRET
- EMAIL_HOST
- EMAIL_PORT
- EMAIL_USER
- EMAIL_PASS

## Contributing

1. Fork the repository
2. Create feature branch
3. Update models (DBML/BLML) first
4. Generate code from models
5. Add tests
6. Submit pull request

## License

MIT License - see LICENSE file for details
