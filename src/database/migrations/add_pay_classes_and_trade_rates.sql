-- Add pay_classes and trade_rates tables
-- Supports trade rate cost by Trade Class + Pay Class

IF OBJECT_ID('pay_classes', 'U') IS NULL
BEGIN
    CREATE TABLE pay_classes (
        pay_class_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
        pay_class_name NVARCHAR(200) NOT NULL,
        code NVARCHAR(50) NOT NULL,
        description NVARCHAR(MAX),
        company_id UNIQUEIDENTIFIER NOT NULL,
        is_active BIT DEFAULT 1,
        created_date DATETIME DEFAULT GETDATE(),
        updated_date DATETIME DEFAULT GETDATE(),

        CONSTRAINT FK_pay_classes_company FOREIGN KEY (company_id) REFERENCES companies(company_id),
        CONSTRAINT UQ_pay_classes_company_name UNIQUE (company_id, pay_class_name),
        CONSTRAINT UQ_pay_classes_company_code UNIQUE (company_id, code)
    );
END;
GO

IF OBJECT_ID('trade_rates', 'U') IS NULL
BEGIN
    CREATE TABLE trade_rates (
        trade_rate_id UNIQUEIDENTIFIER DEFAULT NEWID() PRIMARY KEY,
        trade_rate_name NVARCHAR(200) NOT NULL,
        trade_class_id UNIQUEIDENTIFIER NOT NULL,
        pay_class_id UNIQUEIDENTIFIER NOT NULL,
        pay_code NVARCHAR(50) NOT NULL,
        rate_cost DECIMAL(10,2) NOT NULL,
        effective_date DATE NOT NULL,
        end_date DATE NULL,
        is_active BIT DEFAULT 1,
        created_date DATETIME DEFAULT GETDATE(),
        updated_date DATETIME DEFAULT GETDATE(),

        CONSTRAINT FK_trade_rates_trade_class FOREIGN KEY (trade_class_id) REFERENCES trade_classes(trade_class_id),
        CONSTRAINT FK_trade_rates_pay_class FOREIGN KEY (pay_class_id) REFERENCES pay_classes(pay_class_id),
        CONSTRAINT CK_trade_rates_positive_rate CHECK (rate_cost > 0),
        CONSTRAINT CK_trade_rates_dates CHECK (end_date IS NULL OR end_date >= effective_date)
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_pay_classes_company' AND object_id = OBJECT_ID('pay_classes'))
BEGIN
    CREATE INDEX IX_pay_classes_company ON pay_classes(company_id);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_pay_classes_active' AND object_id = OBJECT_ID('pay_classes'))
BEGIN
    CREATE INDEX IX_pay_classes_active ON pay_classes(is_active);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_trade_rates_trade_class' AND object_id = OBJECT_ID('trade_rates'))
BEGIN
    CREATE INDEX IX_trade_rates_trade_class ON trade_rates(trade_class_id);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_trade_rates_pay_class' AND object_id = OBJECT_ID('trade_rates'))
BEGIN
    CREATE INDEX IX_trade_rates_pay_class ON trade_rates(pay_class_id);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_trade_rates_effective_date' AND object_id = OBJECT_ID('trade_rates'))
BEGIN
    CREATE INDEX IX_trade_rates_effective_date ON trade_rates(effective_date);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_trade_rates_active' AND object_id = OBJECT_ID('trade_rates'))
BEGIN
    CREATE INDEX IX_trade_rates_active ON trade_rates(is_active);
END;
GO

CREATE OR ALTER TRIGGER TR_pay_classes_updated_date
ON pay_classes
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE pay_classes
    SET updated_date = GETDATE()
    FROM pay_classes pc
    INNER JOIN inserted i ON pc.pay_class_id = i.pay_class_id;
END;
GO

CREATE OR ALTER TRIGGER TR_trade_rates_updated_date
ON trade_rates
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE trade_rates
    SET updated_date = GETDATE()
    FROM trade_rates tr
    INNER JOIN inserted i ON tr.trade_rate_id = i.trade_rate_id;
END;
GO

-- =============================================
-- Example Pay Classes
-- Three pay classes per company: Regular, Overtime, Holiday
-- Companies from seed data:
--   950e8400-e29b-41d4-a716-446655440001  TechCorp Solutions
--   950e8400-e29b-41d4-a716-446655440002  Design Studios Inc
--   950e8400-e29b-41d4-a716-446655440003  Consulting Group LLC
-- =============================================
IF NOT EXISTS (SELECT 1 FROM pay_classes WHERE pay_class_id = 'A10e8400-e29b-41d4-a716-446655440001')
BEGIN
    INSERT INTO pay_classes (pay_class_id, pay_class_name, code, description, company_id, is_active) VALUES
    -- TechCorp Solutions
    ('A10e8400-e29b-41d4-a716-446655440001', 'Regular',  'REG',  'Standard straight-time pay',          '950e8400-e29b-41d4-a716-446655440001', 1),
    ('A10e8400-e29b-41d4-a716-446655440002', 'Overtime', 'OT',   'Time-and-a-half for hours over 40/wk','950e8400-e29b-41d4-a716-446655440001', 1),
    ('A10e8400-e29b-41d4-a716-446655440003', 'Holiday',  'HOL',  'Double-time pay for statutory holidays','950e8400-e29b-41d4-a716-446655440001', 1),
    -- Design Studios Inc
    ('A10e8400-e29b-41d4-a716-446655440004', 'Regular',  'REG',  'Standard straight-time pay',          '950e8400-e29b-41d4-a716-446655440002', 1),
    ('A10e8400-e29b-41d4-a716-446655440005', 'Overtime', 'OT',   'Time-and-a-half for hours over 40/wk','950e8400-e29b-41d4-a716-446655440002', 1),
    ('A10e8400-e29b-41d4-a716-446655440006', 'Holiday',  'HOL',  'Double-time pay for statutory holidays','950e8400-e29b-41d4-a716-446655440002', 1),
    -- Consulting Group LLC
    ('A10e8400-e29b-41d4-a716-446655440007', 'Regular',  'REG',  'Standard straight-time pay',          '950e8400-e29b-41d4-a716-446655440003', 1),
    ('A10e8400-e29b-41d4-a716-446655440008', 'Overtime', 'OT',   'Time-and-a-half for hours over 40/wk','950e8400-e29b-41d4-a716-446655440003', 1),
    ('A10e8400-e29b-41d4-a716-446655440009', 'Holiday',  'HOL',  'Double-time pay for statutory holidays','950e8400-e29b-41d4-a716-446655440003', 1);
END;
GO

-- =============================================
-- Example Trade Rates
-- Trade classes from seed data:
--   750e8400-e29b-41d4-a716-446655440001  Electrician   (ELEC)
--   750e8400-e29b-41d4-a716-446655440002  Plumber       (PLUMB)
--   750e8400-e29b-41d4-a716-446655440003  Carpenter     (CARP)
--   750e8400-e29b-41d4-a716-446655440004  HVAC Tech     (HVAC)
--   750e8400-e29b-41d4-a716-446655440005  Welder        (WELD)
--   750e8400-e29b-41d4-a716-446655440006  Software Dev  (DEV)
-- Rates shown are per-hour cost for TechCorp Solutions.
-- Regular = base, Overtime = 1.5x, Holiday = 2.0x
-- =============================================
IF NOT EXISTS (SELECT 1 FROM trade_rates WHERE trade_rate_id = 'B10e8400-e29b-41d4-a716-446655440001')
BEGIN
    INSERT INTO trade_rates (trade_rate_id, trade_class_id, pay_class_id, rate_cost, effective_date, is_active) VALUES
    -- Electrician x TechCorp
    ('B10e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 'A10e8400-e29b-41d4-a716-446655440001', 85.00, '2025-01-01', 1),  -- Regular
    ('B10e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', 'A10e8400-e29b-41d4-a716-446655440002', 127.50,'2025-01-01', 1),  -- Overtime
    ('B10e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440001', 'A10e8400-e29b-41d4-a716-446655440003', 170.00,'2025-01-01', 1),  -- Holiday

    -- Plumber x TechCorp
    ('B10e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440002', 'A10e8400-e29b-41d4-a716-446655440001', 75.00, '2025-01-01', 1),  -- Regular
    ('B10e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440002', 'A10e8400-e29b-41d4-a716-446655440002', 112.50,'2025-01-01', 1),  -- Overtime
    ('B10e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440002', 'A10e8400-e29b-41d4-a716-446655440003', 150.00,'2025-01-01', 1),  -- Holiday

    -- Carpenter x TechCorp
    ('B10e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440003', 'A10e8400-e29b-41d4-a716-446655440001', 70.00, '2025-01-01', 1),  -- Regular
    ('B10e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440003', 'A10e8400-e29b-41d4-a716-446655440002', 105.00,'2025-01-01', 1),  -- Overtime
    ('B10e8400-e29b-41d4-a716-446655440009', '750e8400-e29b-41d4-a716-446655440003', 'A10e8400-e29b-41d4-a716-446655440003', 140.00,'2025-01-01', 1),  -- Holiday

    -- Software Developer x TechCorp
    ('B10e8400-e29b-41d4-a716-446655440010', '750e8400-e29b-41d4-a716-446655440006', 'A10e8400-e29b-41d4-a716-446655440001', 95.00, '2025-01-01', 1),  -- Regular
    ('B10e8400-e29b-41d4-a716-446655440011', '750e8400-e29b-41d4-a716-446655440006', 'A10e8400-e29b-41d4-a716-446655440002', 142.50,'2025-01-01', 1),  -- Overtime
    ('B10e8400-e29b-41d4-a716-446655440012', '750e8400-e29b-41d4-a716-446655440006', 'A10e8400-e29b-41d4-a716-446655440003', 190.00,'2025-01-01', 1),  -- Holiday

    -- Electrician x Design Studios
    ('B10e8400-e29b-41d4-a716-446655440013', '750e8400-e29b-41d4-a716-446655440001', 'A10e8400-e29b-41d4-a716-446655440004', 80.00, '2025-01-01', 1),  -- Regular
    ('B10e8400-e29b-41d4-a716-446655440014', '750e8400-e29b-41d4-a716-446655440001', 'A10e8400-e29b-41d4-a716-446655440005', 120.00,'2025-01-01', 1),  -- Overtime
    ('B10e8400-e29b-41d4-a716-446655440015', '750e8400-e29b-41d4-a716-446655440001', 'A10e8400-e29b-41d4-a716-446655440006', 160.00,'2025-01-01', 1),  -- Holiday

    -- Plumber x Design Studios
    ('B10e8400-e29b-41d4-a716-446655440016', '750e8400-e29b-41d4-a716-446655440002', 'A10e8400-e29b-41d4-a716-446655440004', 78.00, '2025-01-01', 1),  -- Regular
    ('B10e8400-e29b-41d4-a716-446655440017', '750e8400-e29b-41d4-a716-446655440002', 'A10e8400-e29b-41d4-a716-446655440005', 117.00,'2025-01-01', 1),  -- Overtime
    ('B10e8400-e29b-41d4-a716-446655440018', '750e8400-e29b-41d4-a716-446655440002', 'A10e8400-e29b-41d4-a716-446655440006', 156.00,'2025-01-01', 1);  -- Holiday
END;
GO
