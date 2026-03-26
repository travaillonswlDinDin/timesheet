-- Migration: Create weekly timesheet tables (header/line pattern)
-- Replaces flat timesheet_entries with Timesheet (header) + TimesheetLine (child)

-- Create timesheets header table
IF OBJECT_ID('timesheets', 'U') IS NULL
BEGIN
    CREATE TABLE timesheets (
        timesheet_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NOT NULL,
        project_id UNIQUEIDENTIFIER NOT NULL,
        week_start_date DATE NOT NULL,
        status NVARCHAR(20) NOT NULL DEFAULT 'Draft',
        submitted_date DATETIME,
        approved_date DATETIME,
        approved_by UNIQUEIDENTIFIER,
        entered_by_employee_id UNIQUEIDENTIFIER,
        notes NVARCHAR(MAX),
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE(),

        CONSTRAINT FK_timesheets_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
        CONSTRAINT FK_timesheets_project FOREIGN KEY (project_id) REFERENCES projects(project_id),
        CONSTRAINT FK_timesheets_approver FOREIGN KEY (approved_by) REFERENCES employees(employee_id),
        CONSTRAINT FK_timesheets_entered_by FOREIGN KEY (entered_by_employee_id) REFERENCES employees(employee_id),
        CONSTRAINT CK_timesheets_status CHECK (status IN ('Draft', 'Submitted', 'Approved', 'Rejected', 'Billed')),
        CONSTRAINT CK_timesheets_week_start_monday CHECK (DATEPART(WEEKDAY, week_start_date) = 2),
        CONSTRAINT UQ_timesheets_employee_project_week UNIQUE (employee_id, project_id, week_start_date)
    );
    PRINT 'Created timesheets table';
END
GO

-- Create timesheet_lines child table
IF OBJECT_ID('timesheet_lines', 'U') IS NULL
BEGIN
    CREATE TABLE timesheet_lines (
        line_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
        timesheet_id UNIQUEIDENTIFIER NOT NULL,
        work_order_number NVARCHAR(100) NOT NULL,
        pay_class_id UNIQUEIDENTIFIER NOT NULL,
        monday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        tuesday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        wednesday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        thursday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        friday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        saturday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        sunday_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
        total_hours AS (monday_hours + tuesday_hours + wednesday_hours + thursday_hours + friday_hours + saturday_hours + sunday_hours) PERSISTED,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE(),

        CONSTRAINT FK_timesheet_lines_timesheet FOREIGN KEY (timesheet_id) REFERENCES timesheets(timesheet_id) ON DELETE CASCADE,
        CONSTRAINT FK_timesheet_lines_pay_class FOREIGN KEY (pay_class_id) REFERENCES pay_classes(pay_class_id),
        CONSTRAINT CK_timesheet_lines_hours_nonneg CHECK (
            monday_hours >= 0 AND tuesday_hours >= 0 AND wednesday_hours >= 0 AND
            thursday_hours >= 0 AND friday_hours >= 0 AND saturday_hours >= 0 AND sunday_hours >= 0
        ),
        CONSTRAINT CK_timesheet_lines_hours_max CHECK (
            monday_hours <= 24 AND tuesday_hours <= 24 AND wednesday_hours <= 24 AND
            thursday_hours <= 24 AND friday_hours <= 24 AND saturday_hours <= 24 AND sunday_hours <= 24
        )
    );
    PRINT 'Created timesheet_lines table';
END
GO
