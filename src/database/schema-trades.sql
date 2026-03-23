-- Updated SQL Server Schema with Trade Management
-- Generated from updated DBML model

-- Drop existing tables if they exist (for development)
IF OBJECT_ID('timesheet_entries', 'U') IS NOT NULL DROP TABLE timesheet_entries;
IF OBJECT_ID('project_assignments', 'U') IS NOT NULL DROP TABLE project_assignments;
IF OBJECT_ID('projects', 'U') IS NOT NULL DROP TABLE projects;
IF OBJECT_ID('users', 'U') IS NOT NULL DROP TABLE users;
IF OBJECT_ID('trade_assets', 'U') IS NOT NULL DROP TABLE trade_assets;
IF OBJECT_ID('trade_class_pay', 'U') IS NOT NULL DROP TABLE trade_class_pay;
IF OBJECT_ID('trade_classes', 'U') IS NOT NULL DROP TABLE trade_classes;
IF OBJECT_ID('assets', 'U') IS NOT NULL DROP TABLE assets;
IF OBJECT_ID('employees', 'U') IS NOT NULL DROP TABLE employees;
IF OBJECT_ID('companies', 'U') IS NOT NULL DROP TABLE companies;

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

-- Trade Management Context
CREATE TABLE trade_classes (
    trade_class_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    trade_class_name NVARCHAR(200) NOT NULL UNIQUE,
    description NVARCHAR(MAX),
    code NVARCHAR(50) NOT NULL UNIQUE,
    is_active BIT DEFAULT 1,
    created_date DATETIME DEFAULT GETDATE(),
    updated_date DATETIME DEFAULT GETDATE()
);

CREATE TABLE trade_class_pay (
    trade_class_pay_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    trade_class_id UNIQUEIDENTIFIER NOT NULL,
    company_id UNIQUEIDENTIFIER NOT NULL,
    base_rate DECIMAL(10,2) NOT NULL,
    overtime_rate DECIMAL(10,2),
    double_time_rate DECIMAL(10,2),
    effective_date DATE NOT NULL,
    end_date DATE,
    is_active BIT DEFAULT 1,
    created_date DATETIME DEFAULT GETDATE(),
    updated_date DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_trade_class_pay_trade_class FOREIGN KEY (trade_class_id) REFERENCES trade_classes(trade_class_id),
    CONSTRAINT FK_trade_class_pay_company FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT CK_trade_class_pay_rates CHECK (base_rate > 0 AND (overtime_rate IS NULL OR overtime_rate > 0) AND (double_time_rate IS NULL OR double_time_rate > 0))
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

-- Trade Assets (depends on assets)
CREATE TABLE trade_assets (
    trade_asset_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    trade_class_id UNIQUEIDENTIFIER NOT NULL,
    asset_id UNIQUEIDENTIFIER NOT NULL,
    skill_level NVARCHAR(50) NOT NULL,
    certification NVARCHAR(200),
    minimum_experience INT DEFAULT 0,
    is_active BIT DEFAULT 1,
    created_date DATETIME DEFAULT GETDATE(),
    updated_date DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_trade_assets_trade_class FOREIGN KEY (trade_class_id) REFERENCES trade_classes(trade_class_id),
    CONSTRAINT FK_trade_assets_asset FOREIGN KEY (asset_id) REFERENCES assets(asset_id),
    CONSTRAINT CK_trade_assets_experience CHECK (minimum_experience >= 0)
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

-- User Management Context (depends on employees)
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
    hours_worked AS (CONVERT(DECIMAL(5,2), (DATEDIFF(SECOND, start_time, end_time) / 3600.0))) PERSISTED,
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
CREATE INDEX IX_trade_classes_active ON trade_classes(is_active);
CREATE INDEX IX_trade_classes_code ON trade_classes(code);
CREATE INDEX IX_trade_class_pay_trade_class ON trade_class_pay(trade_class_id);
CREATE INDEX IX_trade_class_pay_company ON trade_class_pay(company_id);
CREATE INDEX IX_trade_class_pay_effective_date ON trade_class_pay(effective_date);
CREATE INDEX IX_trade_class_pay_active ON trade_class_pay(is_active);
CREATE INDEX IX_trade_assets_trade_class ON trade_assets(trade_class_id);
CREATE INDEX IX_trade_assets_asset ON trade_assets(asset_id);
CREATE INDEX IX_trade_assets_active ON trade_assets(is_active);
CREATE INDEX IX_assets_company ON assets(company_id);
CREATE INDEX IX_assets_active ON assets(is_active);
CREATE INDEX IX_assets_rate_code ON assets(rate_code);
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

-- Triggers for updating timestamps
GO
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

CREATE OR ALTER TRIGGER TR_trade_classes_updated_date
ON trade_classes
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE trade_classes 
    SET updated_date = GETDATE()
    FROM trade_classes tc
    INNER JOIN inserted i ON tc.trade_class_id = i.trade_class_id;
END;
GO

CREATE OR ALTER TRIGGER TR_trade_class_pay_updated_date
ON trade_class_pay
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE trade_class_pay 
    SET updated_date = GETDATE()
    FROM trade_class_pay tcp
    INNER JOIN inserted i ON tcp.trade_class_pay_id = i.trade_class_pay_id;
END;
GO

CREATE OR ALTER TRIGGER TR_trade_assets_updated_date
ON trade_assets
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE trade_assets 
    SET updated_date = GETDATE()
    FROM trade_assets ta
    INNER JOIN inserted i ON ta.trade_asset_id = i.trade_asset_id;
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
    INNER JOIN inserted i ON p.project_id = i.project_id;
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
GO
CREATE VIEW trade_class_summary AS
SELECT 
    tc.trade_class_id,
    tc.trade_class_name,
    tc.description,
    tc.code,
    tc.created_date,
    COUNT(DISTINCT tcp.company_id) as companies_count,
    COUNT(DISTINCT ta.asset_id) as assets_count,
    AVG(tcp.base_rate) as average_base_rate,
    MIN(tcp.base_rate) as min_base_rate,
    MAX(tcp.base_rate) as max_base_rate,
    tc.is_active
FROM trade_classes tc
LEFT JOIN trade_class_pay tcp ON tc.trade_class_id = tcp.trade_class_id AND tcp.is_active = 1
LEFT JOIN trade_assets ta ON tc.trade_class_id = ta.trade_class_id AND ta.is_active = 1
GROUP BY tc.trade_class_id, tc.trade_class_name, tc.description, tc.code, tc.created_date, tc.is_active;
GO

CREATE VIEW trade_class_pay_summary AS
SELECT 
    tcp.trade_class_pay_id,
    tcp.base_rate,
    tcp.overtime_rate,
    tcp.double_time_rate,
    tcp.effective_date,
    tcp.end_date,
    tcp.is_active,
    tcp.created_date,
    tc.trade_class_name,
    tc.code as trade_class_code,
    c.company_name,
    c.contact_email as company_contact
FROM trade_class_pay tcp
JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
JOIN companies c ON tcp.company_id = c.company_id;
GO

CREATE VIEW trade_asset_summary AS
SELECT 
    ta.trade_asset_id,
    ta.skill_level,
    ta.certification,
    ta.minimum_experience,
    ta.is_active,
    ta.created_date,
    tc.trade_class_name,
    tc.code as trade_class_code,
    a.name as asset_name,
    a.resource,
    a.rate as asset_rate,
    a.rate_code,
    c.company_name
FROM trade_assets ta
JOIN trade_classes tc ON ta.trade_class_id = tc.trade_class_id
JOIN assets a ON ta.asset_id = a.asset_id
JOIN companies c ON a.company_id = c.company_id
WHERE ta.is_active = 1;
GO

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
LEFT JOIN companies c ON e.company_id = c.company_id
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
    COUNT(DISTINCT tc.trade_class_id) as trade_class_count,
    COUNT(te.entry_id) as total_timesheet_entries,
    ISNULL(SUM(te.hours_worked), 0) as total_hours,
    ISNULL(SUM(te.hours_worked * e.hourly_rate), 0) as total_cost,
    c.is_active
FROM companies c
LEFT JOIN employees e ON c.company_id = e.company_id AND e.is_active = 1
LEFT JOIN assets a ON c.company_id = a.company_id AND a.is_active = 1
LEFT JOIN users u ON e.employee_id = u.employee_id AND u.is_active = 1
LEFT JOIN trade_class_pay tcp ON c.company_id = tcp.company_id AND tcp.is_active = 1
LEFT JOIN trade_classes tc ON tcp.trade_class_id = tc.trade_class_id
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
    COUNT(DISTINCT ta.trade_asset_id) as trade_class_count,
    a.is_active
FROM assets a
JOIN companies c ON a.company_id = c.company_id
LEFT JOIN trade_assets ta ON a.asset_id = ta.asset_id AND ta.is_active = 1
WHERE a.is_active = 1
GROUP BY a.asset_id, a.name, a.description, a.resource, a.rate, a.rate_code, a.created_date, 
         c.company_name, c.contact_email, a.is_active;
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

-- Sample Data for Development (Updated with Trade Management)
INSERT INTO companies (company_id, company_name, contact_email, contact_phone, address) VALUES
('950e8400-e29b-41d4-a716-446655440001', 'TechCorp Solutions', 'contact@techcorp.com', '555-0101', '123 Tech Street, Silicon Valley, CA 94000'),
('950e8400-e29b-41d4-a716-446655440002', 'Design Studios Inc', 'info@designstudios.com', '555-0102', '456 Creative Ave, Design City, NY 10001'),
('950e8400-e29b-41d4-a716-446655440003', 'Consulting Group LLC', 'admin@consultinggroup.com', '555-0103', '789 Business Blvd, Consulting Town, TX 75001');

INSERT INTO trade_classes (trade_class_id, trade_class_name, description, code) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Electrician', 'Licensed electrical work and installations', 'ELEC'),
('750e8400-e29b-41d4-a716-446655440002', 'Plumber', 'Professional plumbing services and installations', 'PLUMB'),
('750e8400-e29b-41d4-a716-446655440003', 'Carpenter', 'Woodworking and construction services', 'CARP'),
('750e8400-e29b-41d4-a716-446655440004', 'HVAC Technician', 'Heating, ventilation, and air conditioning services', 'HVAC'),
('750e8400-e29b-41d4-a716-446655440005', 'Welder', 'Professional welding and fabrication services', 'WELD'),
('750e8400-e29b-41d4-a716-446655440006', 'Software Developer', 'Custom software development and programming', 'DEV');

INSERT INTO trade_class_pay (trade_class_pay_id, trade_class_id, company_id, base_rate, overtime_rate, double_time_rate, effective_date) VALUES
('850e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440001', 85.00, 127.50, 170.00, '2024-01-01'),
('850e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440001', 75.00, 112.50, 150.00, '2024-01-01'),
('850e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440001', 70.00, 105.00, 140.00, '2024-01-01'),
('850e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440006', '950e8400-e29b-41d4-a716-446655440001', 95.00, 142.50, 190.00, '2024-01-01'),
('850e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440002', 80.00, 120.00, 160.00, '2024-01-01'),
('850e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440002', 78.00, 117.00, 156.00, '2024-01-01');

INSERT INTO assets (asset_id, name, description, resource, rate, rate_code, company_id) VALUES
('950e8400-e29b-41d4-a716-446655440007', 'Master Electrician', 'Licensed master electrician with 10+ years experience', 'John Smith', 90.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440001'),
('950e8400-e29b-41d4-a716-446655440008', 'Journeyman Plumber', 'Certified journeyman plumber', 'Mike Johnson', 80.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440001'),
('950e8400-e29b-41d4-a716-446655440009', 'Senior Carpenter', 'Expert carpenter with specialty in finish work', 'David Wilson', 75.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440002'),
('950e8400-e29b-41d4-a716-446655440010', 'HVAC Specialist', 'Certified HVAC technician with refrigeration certification', 'Tom Brown', 85.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440002'),
('950e8400-e29b-41d4-a716-446655440011', 'Senior Developer', 'Full-stack developer with cloud expertise', 'Sarah Davis', 100.00, 'HOURLY', '950e8400-e29b-41d4-a716-446655440003');

INSERT INTO trade_assets (trade_asset_id, trade_class_id, asset_id, skill_level, certification, minimum_experience) VALUES
('950e8400-e29b-41d4-a716-446655440012', '750e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440007', 'Master', 'Master Electrician License', 10),
('950e8400-e29b-41d4-a716-446655440013', '750e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440008', 'Journeyman', 'Journeyman Plumber License', 5),
('950e8400-e29b-41d4-a716-446655440014', '750e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440009', 'Senior', 'Carpentry Certification', 8),
('950e8400-e29b-41d4-a716-446655440015', '750e8400-e29b-41d4-a716-446655440004', '950e8400-e29b-41d4-a716-446655440010', 'Senior', 'HVAC Certification + Refrigeration', 7),
('950e8400-e29b-41d4-a716-446655440016', '750e8400-e29b-41d4-a716-446655440006', '950e8400-e29b-41d4-a716-446655440011', 'Senior', 'AWS Certified Developer', 6);

INSERT INTO employees (employee_id, first_name, last_name, email, employee_number, employee_type, role, company_id, hire_date, end_date, hourly_rate, department) VALUES
-- Full-time employees
('550e8400-e29b-41d4-a716-446655440001', 'John', 'Smith', 'john.smith@company.com', 'EMP001', 'FullTime', 'Manager', NULL, '2023-01-15', NULL, 95.00, 'Management'),
('550e8400-e29b-41d4-a716-446655440002', 'Jane', 'Doe', 'jane.doe@company.com', 'EMP002', 'FullTime', 'Developer', NULL, '2023-02-01', NULL, 85.00, 'Engineering'),
('550e8400-e29b-41d4-a716-446655440003', 'Bob', 'Johnson', 'bob.johnson@company.com', 'EMP003', 'FullTime', 'Designer', NULL, '2022-11-20', NULL, 75.00, 'Design'),
-- Contractors
('550e8400-e29b-41d4-a716-446655440004', 'Alice', 'Brown', 'alice.brown@techcorp.com', 'CON001', 'Contractor', 'Consultant', '950e8400-e29b-41d4-a716-446655440001', '2024-01-01', NULL, 120.00, 'Consulting'),
('550e8400-e29b-41d4-a716-446655440005', 'Charlie', 'Wilson', 'charlie.wilson@designstudios.com', 'CON002', 'Contractor', 'Designer', '950e8400-e29b-41d4-a716-446655440002', '2024-02-01', NULL, 110.00, 'Design'),
-- Interns
('550e8400-e29b-41d4-a716-446655440006', 'Diana', 'Martinez', 'diana.martinez@university.edu', 'INT001', 'Intern', 'Developer', NULL, '2024-06-01', '2024-08-31', 25.00, 'Engineering');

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
