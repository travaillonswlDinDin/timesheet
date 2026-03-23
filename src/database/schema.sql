-- Timesheet Database Schema for SQL Server
-- Generated from DBML model: timesheet-domain.dbml

-- Drop existing tables if they exist (for development)
IF OBJECT_ID('timesheet_entries', 'U') IS NOT NULL DROP TABLE timesheet_entries;
IF OBJECT_ID('project_assignments', 'U') IS NOT NULL DROP TABLE project_assignments;
IF OBJECT_ID('projects', 'U') IS NOT NULL DROP TABLE projects;
IF OBJECT_ID('employees', 'U') IS NOT NULL DROP TABLE employees;

-- Employee Management Context
CREATE TABLE employees (
    employee_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
    first_name NVARCHAR(100) NOT NULL,
    last_name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) NOT NULL UNIQUE,
    employee_number NVARCHAR(50) NOT NULL UNIQUE,
    hire_date DATE NOT NULL,
    is_active BIT DEFAULT 1,
    hourly_rate DECIMAL(10,2) NOT NULL,
    department NVARCHAR(100),
    manager_id UNIQUEIDENTIFIER,
    created_at DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE(),
    
    CONSTRAINT FK_employees_manager FOREIGN KEY (manager_id) REFERENCES employees(employee_id)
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
    entry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    work_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    hours_worked DECIMAL(5,2) GENERATED ALWAYS AS (
        EXTRACT(EPOCH FROM (end_time - start_time)) / 3600
    ) STORED,
    description TEXT,
    task_type task_type NOT NULL,
    is_billable BOOLEAN DEFAULT true,
    status entry_status DEFAULT 'Draft',
    submitted_date TIMESTAMP,
    approved_date TIMESTAMP,
    approved_by UUID REFERENCES employees(employee_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_time_range CHECK (start_time < end_time),
    CONSTRAINT reasonable_hours CHECK (hours_worked > 0 AND hours_worked <= 24),
    CONSTRAINT no_future_dates CHECK (work_date <= CURRENT_DATE),
    UNIQUE(employee_id, work_date, project_id)
);

-- Indexes for performance
CREATE INDEX idx_timesheet_entries_employee ON timesheet_entries(employee_id);
CREATE INDEX idx_timesheet_entries_project ON timesheet_entries(project_id);
CREATE INDEX idx_timesheet_entries_date ON timesheet_entries(work_date);
CREATE INDEX idx_timesheet_entries_status ON timesheet_entries(status);
CREATE INDEX idx_project_assignments_employee ON project_assignments(employee_id);
CREATE INDEX idx_project_assignments_project ON project_assignments(project_id);
CREATE INDEX idx_employees_manager ON employees(manager_id);
CREATE INDEX idx_projects_active ON projects(is_active);

-- Triggers for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_assignments_updated_at BEFORE UPDATE ON project_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timesheet_entries_updated_at BEFORE UPDATE ON timesheet_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Views for common queries
CREATE VIEW employee_summary AS
SELECT 
    e.employee_id,
    e.first_name,
    e.last_name,
    e.email,
    e.employee_number,
    e.department,
    e.hourly_rate,
    COUNT(te.entry_id) as total_entries,
    COALESCE(SUM(te.hours_worked), 0) as total_hours,
    e.is_active
FROM employees e
LEFT JOIN timesheet_entries te ON e.employee_id = te.employee_id
GROUP BY e.employee_id, e.first_name, e.last_name, e.email, e.employee_number, e.department, e.hourly_rate, e.is_active;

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
    COALESCE(SUM(te.hours_worked), 0) as total_hours,
    COALESCE(SUM(te.hours_worked * e.hourly_rate), 0) as total_cost,
    p.is_active
FROM projects p
LEFT JOIN project_assignments pa ON p.project_id = pa.project_id
LEFT JOIN timesheet_entries te ON p.project_id = te.project_id
LEFT JOIN employees e ON te.employee_id = e.employee_id
GROUP BY p.project_id, p.project_name, p.project_code, p.client_name, p.start_date, p.end_date, p.budget, p.is_active;

-- Stored Procedures for business logic
CREATE OR REPLACE FUNCTION calculate_weekly_hours(
    p_employee_id UUID,
    p_start_date DATE,
    p_end_date DATE
) RETURNS DECIMAL(5,2) AS $$
DECLARE
    total_hours DECIMAL(5,2);
BEGIN
    SELECT COALESCE(SUM(hours_worked), 0) 
    INTO total_hours
    FROM timesheet_entries 
    WHERE employee_id = p_employee_id 
    AND work_date BETWEEN p_start_date AND p_end_date;
    
    RETURN total_hours;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION validate_time_entry(
    p_employee_id UUID,
    p_project_id UUID,
    p_work_date DATE,
    p_start_time TIME,
    p_end_time TIME
) RETURNS BOOLEAN AS $$
DECLARE
    is_assigned BOOLEAN;
    project_active BOOLEAN;
    entry_exists BOOLEAN;
BEGIN
    -- Check if employee is assigned to project
    SELECT EXISTS(
        SELECT 1 FROM project_assignments 
        WHERE employee_id = p_employee_id 
        AND project_id = p_project_id
    ) INTO is_assigned;
    
    -- Check if project is active
    SELECT is_active INTO project_active 
    FROM projects 
    WHERE project_id = p_project_id;
    
    -- Check for duplicate entry
    SELECT EXISTS(
        SELECT 1 FROM timesheet_entries 
        WHERE employee_id = p_employee_id 
        AND project_id = p_project_id 
        AND work_date = p_work_date
    ) INTO entry_exists;
    
    RETURN is_assigned 
        AND COALESCE(project_active, false) 
        AND NOT entry_exists
        AND p_start_time < p_end_time
        AND p_work_date <= CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- Sample Data for Development
INSERT INTO employees (employee_id, first_name, last_name, email, employee_number, hire_date, hourly_rate, department) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'John', 'Smith', 'john.smith@company.com', 'EMP001', '2023-01-15', 75.00, 'Engineering'),
('550e8400-e29b-41d4-a716-446655440002', 'Jane', 'Doe', 'jane.doe@company.com', 'EMP002', '2023-02-01', 85.00, 'Engineering'),
('550e8400-e29b-41d4-a716-446655440003', 'Bob', 'Johnson', 'bob.johnson@company.com', 'EMP003', '2022-11-20', 65.00, 'Design'),
('550e8400-e29b-41d4-a716-446655440004', 'Alice', 'Brown', 'alice.brown@company.com', 'EMP004', '2023-03-10', 95.00, 'Management');

INSERT INTO projects (project_id, project_name, project_code, description, start_date, end_date, budget, client_name) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Website Redesign', 'PROJ001', 'Complete redesign of company website', '2024-01-01', '2024-06-30', 50000.00, 'ABC Corp'),
('750e8400-e29b-41d4-a716-446655440002', 'Mobile App Development', 'PROJ002', 'Native mobile app for iOS and Android', '2024-02-01', '2024-12-31', 120000.00, 'XYZ Inc'),
('750e8400-e29b-41d4-a716-446655440003', 'Database Migration', 'PROJ003', 'Migrate legacy database to cloud', '2024-03-01', '2024-08-31', 80000.00, 'Internal');

INSERT INTO project_assignments (assignment_id, employee_id, project_id, assigned_date, role) VALUES
('850e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', '2024-01-01', 'Lead Developer'),
('850e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', '2024-01-01', 'Developer'),
('850e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440001', '2024-01-01', 'UI Designer'),
('850e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440002', '2024-02-01', 'Tech Lead'),
('850e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440002', '2024-02-01', 'Developer');

-- Update manager relationships
UPDATE employees SET manager_id = '550e8400-e29b-41d4-a716-446655440004' 
WHERE employee_id IN ('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003');
