-- Add optional trade class reference to employees

IF COL_LENGTH('employees', 'trade_class_id') IS NULL
BEGIN
    ALTER TABLE employees
    ADD trade_class_id UNIQUEIDENTIFIER NULL;
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'FK_employees_trade_class'
)
BEGIN
    ALTER TABLE employees
    ADD CONSTRAINT FK_employees_trade_class
    FOREIGN KEY (trade_class_id) REFERENCES trade_classes(trade_class_id);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_employees_trade_class'
      AND object_id = OBJECT_ID('employees')
)
BEGIN
    CREATE INDEX IX_employees_trade_class ON employees(trade_class_id);
END;
GO
