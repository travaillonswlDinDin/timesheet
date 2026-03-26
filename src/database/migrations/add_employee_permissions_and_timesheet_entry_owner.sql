IF COL_LENGTH('employees', 'can_enter_contractor_timesheets') IS NULL
BEGIN
    ALTER TABLE employees
    ADD can_enter_contractor_timesheets BIT NOT NULL CONSTRAINT DF_employees_can_enter_contractor_timesheets DEFAULT 0;
END;

IF COL_LENGTH('employees', 'can_approve_timesheets') IS NULL
BEGIN
    ALTER TABLE employees
    ADD can_approve_timesheets BIT NOT NULL CONSTRAINT DF_employees_can_approve_timesheets DEFAULT 0;
END;

IF COL_LENGTH('timesheet_entries', 'entered_by_employee_id') IS NULL
BEGIN
    ALTER TABLE timesheet_entries
    ADD entered_by_employee_id UNIQUEIDENTIFIER NULL;
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'FK_timesheet_entries_entered_by_employee'
      AND parent_object_id = OBJECT_ID('timesheet_entries')
)
BEGIN
    ALTER TABLE timesheet_entries
    ADD CONSTRAINT FK_timesheet_entries_entered_by_employee
    FOREIGN KEY (entered_by_employee_id) REFERENCES employees(employee_id);
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_timesheet_entries_entered_by_employee'
      AND object_id = OBJECT_ID('timesheet_entries')
)
BEGIN
    CREATE INDEX IX_timesheet_entries_entered_by_employee ON timesheet_entries(entered_by_employee_id);
END;

UPDATE employees
SET can_enter_contractor_timesheets = CASE WHEN employee_type <> 'Contractor' THEN 1 ELSE 0 END,
    can_approve_timesheets = CASE WHEN employee_type <> 'Contractor' AND role IN ('Manager', 'Administrator') THEN 1 ELSE 0 END
WHERE can_enter_contractor_timesheets = 0 AND can_approve_timesheets = 0;