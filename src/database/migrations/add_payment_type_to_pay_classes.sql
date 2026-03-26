-- Add payment_type and fixed_amount columns to pay_classes
-- payment_type: 'Hourly' (default, cost = hours × rate) or 'Fixed' (cost = fixed_amount regardless of hours)
IF COL_LENGTH('pay_classes', 'payment_type') IS NULL
BEGIN
    ALTER TABLE pay_classes ADD payment_type NVARCHAR(20) NOT NULL CONSTRAINT DF_pay_classes_payment_type DEFAULT 'Hourly';
END;
GO

IF COL_LENGTH('pay_classes', 'fixed_amount') IS NULL
BEGIN
    ALTER TABLE pay_classes ADD fixed_amount DECIMAL(10,2) NULL;
END;
GO
