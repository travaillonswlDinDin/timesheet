-- Add pay_code to trade_rates for contractor accounting integration
IF COL_LENGTH('trade_rates', 'pay_code') IS NULL
BEGIN
    ALTER TABLE trade_rates
    ADD pay_code NVARCHAR(50) NULL;

    PRINT 'Added trade_rates.pay_code';
END
ELSE
BEGIN
    PRINT 'trade_rates.pay_code already exists';
END;

-- Backfill existing rows from pay class code where possible.
-- Use dynamic SQL so this script works even before pay_code exists at compile time.
EXEC sp_executesql N'
UPDATE tr
SET tr.pay_code = pc.code
FROM trade_rates tr
JOIN pay_classes pc ON tr.pay_class_id = pc.pay_class_id
WHERE tr.pay_code IS NULL;
';

-- Fill any remaining blanks so column can be made required.
EXEC sp_executesql N'
UPDATE trade_rates
SET pay_code = ''UNSPECIFIED''
WHERE pay_code IS NULL OR LTRIM(RTRIM(pay_code)) = '''';
';

-- Enforce required field at database level.
IF EXISTS (
    SELECT 1
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'trade_rates'
      AND COLUMN_NAME = 'pay_code'
      AND IS_NULLABLE = 'YES'
)
BEGIN
    ALTER TABLE trade_rates ALTER COLUMN pay_code NVARCHAR(50) NOT NULL;
    PRINT 'Made trade_rates.pay_code NOT NULL';
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE name = 'CK_trade_rates_pay_code_not_blank'
      AND parent_object_id = OBJECT_ID('trade_rates')
)
BEGIN
    ALTER TABLE trade_rates
    ADD CONSTRAINT CK_trade_rates_pay_code_not_blank
    CHECK (LEN(LTRIM(RTRIM(pay_code))) > 0);
    PRINT 'Added CK_trade_rates_pay_code_not_blank';
END;

PRINT 'Backfilled pay_code from pay_classes.code where null';
