IF COL_LENGTH('companies', 'reporting_department') IS NULL
BEGIN
    ALTER TABLE companies
    ADD reporting_department NVARCHAR(100) NULL;
END;