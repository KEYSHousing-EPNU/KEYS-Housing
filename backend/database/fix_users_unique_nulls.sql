/*
  Fix: "Violation of UNIQUE KEY constraint ... The duplicate key value is (<NULL>)"
  when a second user registers without a phone number.

  Why: a plain UNIQUE constraint on a column that allows NULL accepts only ONE
  NULL in SQL Server. The fix is a "filtered" unique index: still unique for real
  values, but any number of rows may be empty.

  How to use (SQL Server Management Studio, on the KEYS_Housing database):
    1. Run STEP 1 and read the result.
    2. Run STEP 2. It only PRINTS the commands it would run.
    3. If they look right, remove the two dashes in front of EXEC and run again.
*/

-- STEP 1: unique constraints on Users that allow NULL (single column)
SELECT kc.name AS constraint_name, c.name AS column_name
FROM sys.key_constraints kc
JOIN sys.index_columns ic
  ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
JOIN sys.columns c
  ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE kc.parent_object_id = OBJECT_ID('dbo.Users')
  AND kc.type = 'UQ'
  AND c.is_nullable = 1
  AND (SELECT COUNT(*) FROM sys.index_columns x
       WHERE x.object_id = kc.parent_object_id
         AND x.index_id = kc.unique_index_id) = 1;
GO

-- STEP 2: build (and print) the replacement commands
DECLARE @sql nvarchar(max) = N'';

SELECT @sql += N'ALTER TABLE dbo.Users DROP CONSTRAINT ' + QUOTENAME(kc.name) + N'; '
            + N'CREATE UNIQUE INDEX ' + QUOTENAME(N'UX_Users_' + c.name)
            + N' ON dbo.Users(' + QUOTENAME(c.name) + N') WHERE '
            + QUOTENAME(c.name) + N' IS NOT NULL; '
FROM sys.key_constraints kc
JOIN sys.index_columns ic
  ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
JOIN sys.columns c
  ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE kc.parent_object_id = OBJECT_ID('dbo.Users')
  AND kc.type = 'UQ'
  AND c.is_nullable = 1
  AND (SELECT COUNT(*) FROM sys.index_columns x
       WHERE x.object_id = kc.parent_object_id
         AND x.index_id = kc.unique_index_id) = 1;

PRINT @sql;
-- EXEC sp_executesql @sql;
GO
