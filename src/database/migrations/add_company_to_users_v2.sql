-- Migration: Add company_id to users table and create default company
-- This ensures every user has a company association

-- Add company_id column to users table
ALTER TABLE users ADD company_id UNIQUEIDENTIFIER NULL;

-- Create default company for internal employees if it doesn't exist
IF NOT EXISTS (SELECT 1 FROM companies WHERE company_id = '00000000-0000-0000-0000-000000000001')
BEGIN
    INSERT INTO companies (company_id, company_name, contact_email, contact_phone, address, is_active, created_date, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000001', 'ANCHours Internal', 'internal@anchours.com', '555-0000', 'Internal Company', 1, GETDATE(), GETDATE());
END;

-- Update existing employees without company to use default company
UPDATE employees SET company_id = '00000000-0000-0000-0000-000000000001'
WHERE company_id IS NULL;

-- Update existing users to have company_id based on their employee association
UPDATE u SET company_id = e.company_id
FROM users u
INNER JOIN employees e ON u.employee_id = e.employee_id
WHERE u.company_id IS NULL;

-- Update admin users to use default company
UPDATE users SET company_id = '00000000-0000-0000-0000-000000000001'
WHERE user_type = 'Admin' AND company_id IS NULL;

-- Add foreign key constraint for users.company_id
ALTER TABLE users ADD CONSTRAINT FK_users_company FOREIGN KEY (company_id) REFERENCES companies(company_id);

-- Add constraint to ensure all users have company_id
ALTER TABLE users ADD CONSTRAINT CK_users_company_required CHECK (company_id IS NOT NULL);

-- Update employee constraint to require company for all employees (not just contractors)
ALTER TABLE employees DROP CONSTRAINT IF EXISTS CK_contractor_requires_company;
ALTER TABLE employees ADD CONSTRAINT CK_employees_company_required CHECK (company_id IS NOT NULL);

-- Add index for users.company_id
CREATE INDEX IX_users_company ON users(company_id);

-- Add trigger to update company_id when employee company changes
GO
CREATE OR ALTER TRIGGER TR_users_sync_company
ON employees
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Update users when their associated employee's company changes
    UPDATE u 
    SET company_id = i.company_id,
        updated_date = GETDATE()
    FROM users u
    INNER JOIN inserted i ON u.employee_id = i.employee_id
    WHERE u.employee_id = i.employee_id;
END;
GO

PRINT 'Migration completed: All users now have company associations';
