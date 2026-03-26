-- Migration: Create employee_role_companies junction table
-- Maps Timesheet Submitter employees to companies they can submit timesheets for

IF OBJECT_ID('employee_role_companies', 'U') IS NULL
BEGIN
    CREATE TABLE employee_role_companies (
        employee_id UNIQUEIDENTIFIER NOT NULL,
        company_id UNIQUEIDENTIFIER NOT NULL,
        created_at DATETIME DEFAULT GETDATE(),

        CONSTRAINT PK_employee_role_companies PRIMARY KEY (employee_id, company_id),
        CONSTRAINT FK_erc_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE CASCADE,
        CONSTRAINT FK_erc_company FOREIGN KEY (company_id) REFERENCES companies(company_id) ON DELETE CASCADE
    );

    CREATE INDEX IX_erc_employee ON employee_role_companies(employee_id);
    CREATE INDEX IX_erc_company ON employee_role_companies(company_id);

    PRINT 'Created employee_role_companies table';
END
GO
