-- Add name field to identify trade rates (e.g., CSV first column values)
IF COL_LENGTH('trade_rates', 'trade_rate_name') IS NULL
BEGIN
    ALTER TABLE trade_rates
    ADD trade_rate_name NVARCHAR(200) NULL;

    PRINT 'Added trade_rates.trade_rate_name';
END
ELSE
BEGIN
    PRINT 'trade_rates.trade_rate_name already exists';
END;

-- Provide a temporary fallback so NOT NULL can be enforced.
UPDATE trade_rates
SET trade_rate_name = 'UNSPECIFIED'
WHERE trade_rate_name IS NULL OR LTRIM(RTRIM(trade_rate_name)) = '';

-- Enforce required field.
IF EXISTS (
    SELECT 1
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'trade_rates'
      AND COLUMN_NAME = 'trade_rate_name'
      AND IS_NULLABLE = 'YES'
)
BEGIN
    ALTER TABLE trade_rates ALTER COLUMN trade_rate_name NVARCHAR(200) NOT NULL;
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE name = 'CK_trade_rates_name_not_blank'
      AND parent_object_id = OBJECT_ID('trade_rates')
)
BEGIN
    ALTER TABLE trade_rates
    ADD CONSTRAINT CK_trade_rates_name_not_blank
    CHECK (LEN(LTRIM(RTRIM(trade_rate_name))) > 0);
END;
