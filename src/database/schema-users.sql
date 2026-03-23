-- Updated SQL Server Schema with User Management
-- Generated from updated DBML model

-- Drop existing tables if they exist (for development)
IF OBJECT_ID('timesheet_entries', 'U') IS NOT NULL DROP TABLE timesheet_entries;
IF OBJECT_ID('project_assignments', 'U') IS NOT NULL DROP TABLE project_assignments;
IF OBJECT_ID('projects', 'U') IS NOT NULL DROP TABLE projects;
IF OBJECT_ID('employees', 'U') IS NOT NULL DROP TABLE employees;
IF OBJECT_ID('companies', 'U') IS NOT NULL DROP TABLE companies;
IF OBJECT_ID('assets', 'U') IS NOT NULL DROP TABLE assets;
IF OBJECT_ID('users', 'U') IS NOT NULL DROP TABLE users;

-- User Management Context
CREATE TABLE users (
    user_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    username NVARCHAR(50) NOT NULL UNIQUE,
    email NVARCHAR(255) NOT NULL UNIQUE,
    password_hash NVARCHAR(255) NOT NULL,
    user_type NVARCHAR(20) NOT NULL DEFAULT 'Employee',
    employee_id UNIQUEIDENTIFIER NULL,
    is_active BIT DEFAULT 1,
    last_login DATETIME,
    created_date DATETIME DEFAULT GETDATE(),
    updated_date DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_users_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
    CONSTRAINT CK_users_user_type CHECK (user_type IN ('Employee', 'Contractor', 'Admin')),
    CONSTRAINT CK_user_requires_employee CHECK (
        (user_type IN ('Employee', 'Contractor') AND employee_id IS NOT NULL) OR 
        (user_type = 'Admin')
    )
);

-- Company Management Context
CREATE TABLE companies (
    company_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    company_name NVARCHAR(200) NOT NULL UNIQUE,
    contact_email NVARCHAR(255) NOT NULL,
    contact_phone NVARCHAR(50),
    address NVARCHAR(MAX),
    is_active BIT DEFAULT 1,
    created_date DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE()
);

-- Asset Management Context
CREATE TABLE assets (
    asset_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    name NVARCHAR(200) NOT NULL,
    description NVARCHAR(MAX),
    resource NVARCHAR(200) NOT NULL,
    rate DECIMAL(10,2) NOT NULL,
    rate_code NVARCHAR(20) NOT NULL DEFAULT 'HOURLY',
    company_id UNIQUEIDENTIFIER NOT NULL,
    is_active BIT DEFAULT 1,
    created_date DATETIME DEFAULT GETDATE(),
    updated_date DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_assets_company FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT CK_assets_rate_code CHECK (rate_code IN ('HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY', 'FIXED', 'PER_UNIT'))
);

-- Employee Management Context (Updated)
CREATE TABLE employees (
    employee_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    first_name NVARCHAR(100) NOT NULL,
    last_name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) NOT NULL UNIQUE,
    employee_number NVARCHAR(50) NOT NULL UNIQUE,
    employee_type NVARCHAR(20) NOT NULL DEFAULT 'FullTime',
    role NVARCHAR(50) NOT NULL,
    company_id UNIQUEIDENTIFIER NULL, -- Only required for contractors
    hire_date DATE NOT NULL,
    end_date DATE NULL, -- For contractors/interns
    is_active BIT DEFAULT 1,
    hourly_rate DECIMAL(10,2) NOT NULL,
    department NVARCHAR(100),
    manager_id UNIQUEIDENTIFIER,
    created_at DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_employees_manager FOREIGN KEY (manager_id) REFERENCES employees(employee_id),
    CONSTRAINT FK_employees_company FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT CK_employees_employee_type CHECK (employee_type IN ('FullTime', 'PartTime', 'Contractor', 'Intern')),
    CONSTRAINT CK_employees_role CHECK (role IN ('Developer', 'Designer', 'Manager', 'Analyst', 'Tester', 'Administrator', 'Consultant', 'Specialist')),
    CONSTRAINT CK_contractor_requires_company CHECK (
        (employee_type = 'Contractor' AND company_id IS NOT NULL) OR 
        (employee_type != 'Contractor')
    )
);

-- Project Management Context
CREATE TABLE projects (
    project_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    project_name NVARCHAR(200) NOT NULL,
    project_code NVARCHAR(50) NOT NULL UNIQUE,
    description NVARCHAR(MAX),
    start_date DATE NOT NULL,
    end_date DATE,
    is_active BIT DEFAULT 1,
    budget DECIMAL(15,2),
    client_name NVARCHAR(200),
    created_at DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE()
);

-- Project Assignments (Junction Table)
CREATE TABLE project_assignments (
    assignment_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    employee_id UNIQUEIDENTIFIER NOT NULL,
    project_id UNIQUEIDENTIFIER NOT NULL,
    assigned_date DATE NOT NULL,
    role NVARCHAR(100),
    created_at DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_project_assignments_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE CASCADE,
    CONSTRAINT FK_project_assignments_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE,
    CONSTRAINT UQ_project_assignments UNIQUE(employee_id, project_id, assigned_date)
);

-- Time Tracking Context
CREATE TABLE timesheet_entries (
    entry_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    employee_id UNIQUEIDENTIFIER NOT NULL,
    project_id UNIQUEIDENTIFIER NOT NULL,
    work_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    hours_worked DECIMAL(5,2) PERSISTED AS (DATEDIFF(SECOND, start_time, end_time) / 3600.0),
    description NVARCHAR(MAX),
    task_type NVARCHAR(50) NOT NULL,
    is_billable BIT DEFAULT 1,
    status NVARCHAR(20) DEFAULT 'Draft',
    submitted_date DATETIME,
    approved_date DATETIME,
    approved_by UNIQUEIDENTIFIER,
    created_at DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_timesheet_entries_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE CASCADE,
    CONSTRAINT FK_timesheet_entries_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE,
    CONSTRAINT FK_timesheet_entries_approver FOREIGN KEY (approved_by) REFERENCES employees(employee_id),
    CONSTRAINT CK_timesheet_entries_valid_time CHECK (start_time < end_time),
    CONSTRAINT CK_timesheet_entries_reasonable_hours CHECK (hours_worked > 0 AND hours_worked <= 24),
    CONSTRAINT CK_timesheet_entries_no_future_dates CHECK (work_date <= CAST(GETDATE() AS DATE)),
    CONSTRAINT UQ_timesheet_entries UNIQUE(employee_id, work_date, project_id),
    CONSTRAINT CK_timesheet_entries_status CHECK (status IN ('Draft', 'Submitted', 'Approved', 'Rejected', 'Billed')),
    CONSTRAINT CK_timesheet_entries_task_type CHECK (task_type IN ('Development', 'Testing', 'Documentation', 'Meeting', 'Planning', 'Research', 'Administration', 'Other'))
);

-- Indexes for performance
CREATE INDEX IX_users_employee ON users(employee_id);
CREATE INDEX IX_users_email ON users(email);
CREATE INDEX IX_users_username ON users(username);
CREATE INDEX IX_users_type ON users(user_type);
CREATE INDEX IX_users_active ON users(is_active);
CREATE INDEX IX_timesheet_entries_employee ON timesheet_entries(employee_id);
CREATE INDEX IX_timesheet_entries_project ON timesheet_entries(project_id);
CREATE INDEX IX_timesheet_entries_date ON timesheet_entries(work_date);
CREATE INDEX IX_timesheet_entries_status ON timesheet_entries(status);
CREATE INDEX IX_project_assignments_employee ON project_assignments(employee_id);
CREATE INDEX IX_project_assignments_project ON project_assignments(project_id);
CREATE INDEX IX_employees_manager ON employees(manager_id);
CREATE INDEX IX_employees_company ON employees(company_id);
CREATE INDEX IX_employees_type ON employees(employee_type);
CREATE INDEX IX_projects_active ON projects(is_active);
CREATE INDEX IX_companies_active ON companies(is_active);
CREATE INDEX IX_assets_company ON assets(company_id);
CREATE INDEX IX_assets_active ON assets(is_active);
CREATE INDEX IX_assets_rate_code ON assets(rate_code);

-- Triggers for updating timestamps
CREATE OR ALTER TRIGGER TR_users_updated_date
ON users
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE users 
    SET updated_date = GETDATE()
    FROM users u
    INNER JOIN inserted i ON u.user_id = i.user_id;
END;
GO

CREATE OR ALTER TRIGGER TR_companies_updated_at
ON companies
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE companies 
    SET updated_at = GETDATE()
    FROM companies c
    INNER JOIN inserted i ON c.company_id = i.company_id;
END;
GO

CREATE OR ALTER TRIGGER TR_assets_updated_date
ON assets
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE assets 
    SET updated_date = GETDATE()
    FROM assets a
    INNER JOIN inserted i ON a.asset_id = i.asset_id;
END;
GO

CREATE OR ALTER TRIGGER TR_employees_updated_at
ON employees
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE employees 
    SET updated_at = GETDATE()
    FROM employees e
    INNER JOIN inserted i ON e.employee_id = i.employee_id;
END;
GO

CREATE OR ALTER TRIGGER TR_projects_updated_at
ON projects
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE projects 
    SET updated_at = GETDATE()
    FROM projects p
    INNER JOIN inserted i ON p.project_id = p.project_id;
END;
GO

CREATE OR ALTER TRIGGER TR_project_assignments_updated_at
ON project_assignments
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE project_assignments 
    SET updated_at = GETDATE()
    FROM project_assignments pa
    INNER JOIN inserted i ON pa.assignment_id = i.assignment_id;
END;
GO

CREATE OR ALTER TRIGGER TR_timesheet_entries_updated_at
ON timesheet_entries
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE timesheet_entries 
    SET updated_at = GETDATE()
    FROM timesheet_entries te
    INNER JOIN inserted i ON te.entry_id = i.entry_id;
END;
GO

-- Views for common queries
CREATE VIEW user_summary AS
SELECT 
    u.user_id,
    u.username,
    u.email,
    u.user_type,
    u.is_active,
    u.last_login,
    u.created_date,
    e.first_name,
    e.last_name,
    e.employee_number,
    e.employee_type,
    e.role,
    e.department,
    c.company_name,
    COUNT(te.entry_id) as total_timesheet_entries,
    ISNULL(SUM(te.hours_worked), 0) as total_hours
FROM users u
LEFT JOIN employees e ON u.employee_id = e.employee_id
LEFT JOIN companies c ON e.employee_id = c.company_id
LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
GROUP BY u.user_id, u.username, u.email, u.user_type, u.is_active, u.last_login, u.created_date,
         e.first_name, e.last_name, e.employee_number, e.employee_type, e.role, e.department, c.company_name;
GO

CREATE VIEW employee_summary AS
SELECT 
    e.employee_id,
    e.first_name,
    e.last_name,
    e.email,
    e.employee_number,
    e.employee_type,
    e.role,
    e.hourly_rate,
    e.department,
    e.hire_date,
    e.end_date,
    c.company_name,
    c.contact_email as company_contact,
    u.user_id,
    u.username,
    u.user_type as user_account_type,
    u.last_login,
    COUNT(te.entry_id) as total_entries,
    ISNULL(SUM(te.hours_worked), 0) as total_hours,
    e.is_active
FROM employees e
LEFT JOIN companies c ON e.company_id = c.company_id
LEFT JOIN users u ON e.employee_id = u.employee_id
LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
GROUP BY e.employee_id, e.first_name, e.last_name, e.email, e.employee_number, e.employee_type, e.role, 
         e.hourly_rate, e.department, e.hire_date, e.end_date, c.company_name, c.contact_email, 
         u.user_id, u.username, u.user_type, u.last_login, e.is_active;
GO

CREATE VIEW company_summary AS
SELECT 
    c.company_id,
    c.company_name,
    c.contact_email,
    c.contact_phone,
    c.created_date,
    COUNT(DISTINCT e.employee_id) as contractor_count,
    COUNT(DISTINCT a.asset_id) as asset_count,
    COUNT(DISTINCT u.user_id) as user_count,
    COUNT(te.entry_id) as total_timesheet_entries,
    ISNULL(SUM(te.hours_worked), 0) as total_hours,
    ISNULL(SUM(te.hours_worked * e.hourly_rate), 0) as total_cost,
    c.is_active
FROM companies c
LEFT JOIN employees e ON c.company_id = e.company_id AND e.is_active = 1
LEFT JOIN assets a ON c.company_id = a.company_id AND a.is_active = 1
LEFT JOIN users u ON e.employee_id = u.employee_id AND u.is_active = 1
LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
GROUP BY c.company_id, c.company_name, c.contact_email, c.contact_phone, c.created_date, c.is_active;
GO

CREATE VIEW asset_summary AS
SELECT 
    a.asset_id,
    a.name,
    a.description,
    a.resource,
    a.rate,
    a.rate_code,
    a.created_date,
    c.company_name,
    c.contact_email as company_contact,
    a.is_active
FROM assets a
JOIN companies c ON a.company_id = c.company_id
WHERE a.is_active = 1;
GO

CREATE VIEW project_summary AS
SELECT 
    p.project_id,
    p.project_name,
    p.project_code,
    p.client_name,
    p.start_date,
    p.end_date,
    p.budget,
    COUNT(DISTINCT pa.employee_id) as assigned_employees,
    COUNT(te.entry_id) as total_entries,
    ISNULL(SUM(te.hours_worked), 0) as total_hours,
    ISNULL(SUM(te.hours_worked * e.hourly_rate), 0) as total_cost,
    p.is_active
FROM projects p
LEFT JOIN project_assignments pa ON p.project_id = pa.project_id
LEFT JOIN timesheet_entries te ON p.project_id = te.project_id
LEFT JOIN employees e ON te.employee_id = e.employee_id
GROUP BY p.project_id, p.project_name, p.project_code, p.client_name, p.start_date, p.end_date, p.budget, p.is_active;
GO

-- Stored Procedures for business logic
CREATE OR ALTER PROCEDURE CalculateWeeklyHours
    @p_employee_id UNIQUEIDENTIFIER,
    @p_start_date DATE,
    @p_end_date DATE,
    @total_hours DECIMAL(5,2) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT @total_hours = ISNULL(SUM(hours_worked), 0)
    FROM timesheet_entries 
    WHERE employee_id = @p_employee_id 
    AND work_date BETWEEN @p_start_date AND @p_end_date;
END;
GO

CREATE OR ALTER PROCEDURE ValidateTimeEntry
    @p_employee_id UNIQUEIDENTIFIER,
    @p_project_id UNIQUEIDENTIFIER,
    @p_work_date DATE,
    @p_start_time TIME,
    @p_end_time TIME,
    @is_valid BIT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @is_assigned BIT = 0;
    DECLARE @project_active BIT = 0;
    DECLARE @entry_exists BIT = 0;
    DECLARE @employee_active BIT = 0;
    
    -- Check if employee is active
    SELECT @employee_active = ISNULL(is_active, 0)
    FROM employees 
    WHERE employee_id = @p_employee_id;
    
    -- Check if employee is assigned to project
    SELECT @is_assigned = CASE WHEN EXISTS(
        SELECT 1 FROM project_assignments 
        WHERE employee_id = @p_employee_id 
        AND project_id = @p_project_id
    ) THEN 1 ELSE 0 END;
    
    -- Check if project is active
    SELECT @project_active = ISNULL(is_active, 0)
    FROM projects 
    WHERE project_id = @p_project_id;
    
    -- Check for duplicate entry
    SELECT @entry_exists = CASE WHEN EXISTS(
        SELECT 1 FROM timesheet_entries 
        WHERE employee_id = @p_employee_id 
        AND project_id = @p_project_id 
        AND work_date = @p_work_date
    ) THEN 1 ELSE 0 END;
    
    SET @is_valid = CASE WHEN 
        @employee_active = 1
        AND @is_assigned = 1 
        AND @project_active = 1 
        AND @entry_exists = 0
        AND @p_start_time < @p_end_time
        AND @p_work_date <= CAST(GETDATE() AS DATE)
    THEN 1 ELSE 0 END;
END;
GO

-- Sample Data for Development (Updated with Users)
INSERT INTO companies (company_id, company_name, contact_email, contact_phone, address) VALUES
('950e8400-e29b-41d4-a716-446655440001', 'TechCorp Solutions', 'contact@techcorp.com', '555-0101', '123 Tech Street, Silicon Valley, CA 94000'),
('950e8400-e29b-41d4-a716-446655440002', 'Design Studios Inc', 'info@designstudios.com', '555-0102', '456 Creative Ave, Design City, NY 10001'),
('950e8400-e29b-41d4-a716-446655440003', 'Consulting Group LLC', 'admin@consultinggroup.com', '555-0103', '789 Business Blvd, Consulting Town, TX 75001');

INSERT INTO assets (asset_id, name, description, resource, rate, rate_code, company_id) VALUES
('850e8400-e29b-41d4-a716-446655440001', 'Senior Developer', 'Experienced full-stack developer', 'John Smith', 150.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440001'),
('850e8400-e29b-41d4-a716-446655440002', 'UI/UX Designer', 'Creative designer with modern tools', 'Jane Doe', 120.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440002'),
('850e8400-e29b-41d4-a716-446655440003', 'Project Manager', 'Certified PMP with 10+ years experience', 'Bob Johnson', 130.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440003'),
('850e8400-e29b-41d4-a716-446655440004', 'DevOps Engineer', 'Cloud infrastructure specialist', 'Alice Brown', 140.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440001'),
('850e8400-e29b-41d4-a716-446655440005', 'Business Analyst', 'Requirements and process analysis', 'Charlie Wilson', 110.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440002'),
('850e8400-e29b-41d4-a716-446655440006', 'Database Consultant', 'Database design and optimization', 'Diana Martinez', 160.00, 'DAILY', '950e8400-e29b-41d4-a716-446655440003');

INSERT INTO employees (employee_id, first_name, last_name, email, employee_number, employee_type, role, company_id, hire_date, hourly_rate, department) VALUES
-- Full-time employees
('550e8400-e29b-41d4-a716-446655440001', 'John', 'Smith', 'john.smith@company.com', 'EMP001', 'FullTime', 'Manager', NULL, '2023-01-15', 95.00, 'Management'),
('550e8400-e29b-41d4-a716-446655440002', 'Jane', 'Doe', 'jane.doe@company.com', 'EMP002', 'FullTime', 'Developer', NULL, '2023-02-01', 85.00, 'Engineering'),
('550e8400-e29b-41d4-a716-446655440003', 'Bob', 'Johnson', 'bob.johnson@company.com', 'EMP003', 'FullTime', 'Designer', NULL, '2022-11-20', 75.00, 'Design'),
-- Contractors
('550e8400-e29b-41d4-a716-446655440004', 'Alice', 'Brown', 'alice.brown@techcorp.com', 'CON001', 'Contractor', 'Consultant', '950e8400-e29b-41d4-a716-446655440001', '2024-01-01', 120.00, 'Consulting'),
('550e8400-e29b-41d4-a716-446655440005', 'Charlie', 'Wilson', 'charlie.wilson@designstudios.com', 'CON002', 'Contractor', 'Designer', '950e8400-e29b-41d4-a716-446655440002', '2024-02-01', 110.00, 'Design'),
-- Interns
('550e8400-e29b-41d4-a716-446655440006', 'Diana', 'Martinez', 'diana.martinez@university.edu', 'INT001', 'Intern', 'Developer', NULL, '2024-06-01', 25.00, 'Engineering', '2024-08-31');

INSERT INTO users (user_id, username, email, password_hash, user_type, employee_id) VALUES
-- Admin user (no employee association)
('650e8400-e29b-41d4-a716-446655440001', 'admin', 'admin@anchours.com', '$2b$10$YourHashedPasswordHere', 'Admin', NULL),
-- Employee users
('650e8400-e29b-41d4-a716-446655440002', 'jsmith', 'john.smith@company.com', '$2b$10$EmployeePasswordHash', 'Employee', '550e8400-e29b-41d4-a716-446655440001'),
('650e8400-e29b-41d4-a716-446655440003', 'jdoe', 'jane.doe@company.com', '$2b$10$EmployeePasswordHash', 'Employee', '550e8400-e29b-41d4-a716-446655440002'),
('650e8400-e29b-41d4-a716-446655440004', 'bjohnson', 'bob.johnson@company.com', '$2b$10$EmployeePasswordHash', 'Employee', '550e8400-e29b-41d4-a716-446655440003'),
-- Contractor users (timesheet users)
('650e8400-e29b-41d4-a716-446655440005', 'abrown', 'alice.brown@techcorp.com', '$2b$10$ContractorPasswordHash', 'Contractor', '550e8400-e29b-41d4-a716-446655440004'),
('650e8400-e29b-41d4-a716-446655440006', 'cwilson', 'charlie.wilson@designstudios.com', '$2b$10$ContractorPasswordHash', 'Contractor', '550e8400-e29b-41d4-a716-446655440005');

INSERT INTO projects (project_id, project_name, project_code, description, start_date, end_date, budget, client_name) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Website Redesign', 'PROJ001', 'Complete redesign of company website', '2024-01-01', '2024-06-30', 50000.00, 'ABC Corp'),
('750e8400-e29b-41d4-a716-446655440002', 'Mobile App Development', 'PROJ002', 'Native mobile app for iOS and Android', '2024-02-01', '2024-12-31', 120000.00, 'XYZ Inc'),
('750e8400-e29b-41d4-a716-446655440003', 'Database Migration', 'PROJ003', 'Migrate legacy database to cloud', '2024-03-01', '2024-08-31', 80000.00, 'Internal');

INSERT INTO project_assignments (assignment_id, employee_id, project_id, assigned_date, role) VALUES
('850e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', '2024-01-01', 'Project Manager'),
('850e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', '2024-01-01', 'Lead Developer'),
('850e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440001', '2024-01-01', 'UI Designer'),
('850e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440002', '2024-02-01', 'Technical Consultant'),
('850e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440001', '2024-01-15', 'Contract Designer'),
('850e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440001', '2024-06-01', 'Intern Developer');

-- Update manager relationships
UPDATE employees SET manager_id = '550e8400-e29b-41d4-a716-446655440001' 
WHERE employee_id IN ('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003');
GO
