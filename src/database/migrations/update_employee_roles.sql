-- Migration: Update employee roles to 'Timesheet Submitter' and 'Timesheet Approver'
-- Date: 2026-03-24

-- Step 1: Drop the old constraint
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_employees_role')
BEGIN
    ALTER TABLE employees DROP CONSTRAINT CK_employees_role;
END;

-- Step 2: Migrate existing role values
UPDATE employees SET role = 'Timesheet Submitter' WHERE role NOT IN ('Timesheet Submitter', 'Timesheet Approver');

-- Step 3: Add updated constraint
ALTER TABLE employees ADD CONSTRAINT CK_employees_role CHECK (role IN ('Timesheet Submitter', 'Timesheet Approver'));
