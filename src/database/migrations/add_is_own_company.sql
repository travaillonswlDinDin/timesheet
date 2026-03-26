-- Migration: Add is_own_company flag to companies table
-- Distinguishes your own company from contractor companies

IF COL_LENGTH('companies', 'is_own_company') IS NULL
BEGIN
    ALTER TABLE companies ADD is_own_company BIT NOT NULL DEFAULT 0;
    PRINT 'Added is_own_company column to companies table';
END
GO
