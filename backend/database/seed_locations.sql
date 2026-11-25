-- KEYS Housing: add the areas served by East Port Said National University.
-- Safe to run more than once: a row is inserted only if it does not exist yet.
-- Values match the area names used by the AI recommendations (backend/app/main.py).
-- Latitude / Longitude are left empty (add them later if you want a map).
-- If SQL Server says a column cannot be NULL, send me the error.

DECLARE @areas TABLE (Governorate NVARCHAR(100), City NVARCHAR(100), District NVARCHAR(100));

INSERT INTO @areas (Governorate, City, District) VALUES
 (N'بورسعيد',    N'بورسعيد', N'حي الشرق'),
 (N'بورسعيد',    N'بورسعيد', N'حي العرب'),
 (N'شمال سيناء', N'رمانة',   N'مركز رمانة'),
 (N'شمال سيناء', N'القنطرة', N'القنطرة'),
 (N'شمال سيناء', N'بالوظة',  N'بالوظة'),
 (N'شمال سيناء', N'الشهداء', N'الشهداء');

INSERT INTO Locations (Governorate, City, District)
SELECT a.Governorate, a.City, a.District
FROM @areas a
WHERE NOT EXISTS (
    SELECT 1 FROM Locations l
    WHERE l.City = a.City AND l.District = a.District
);

SELECT LocationID, Governorate, City, District FROM Locations ORDER BY Governorate, City, District;
