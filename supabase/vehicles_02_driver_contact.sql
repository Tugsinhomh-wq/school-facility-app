-- Regular driver contacts for school vehicles ("ขอใช้รถ").
-- Safe to run multiple times; run once in the Supabase SQL Editor after vehicles_01.sql.

ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS driver_name TEXT,
  ADD COLUMN IF NOT EXISTS driver_phone TEXT;

UPDATE public.vehicles
SET
  driver_name = COALESCE(NULLIF(TRIM(driver_name), ''), 'นายวิศรุติ คำเอี่ยม'),
  driver_phone = COALESCE(NULLIF(TRIM(driver_phone), ''), '0810230680')
WHERE kind = 'van';

UPDATE public.vehicles
SET
  driver_name = COALESCE(NULLIF(TRIM(driver_name), ''), 'นายบัญชา คงทน'),
  driver_phone = COALESCE(NULLIF(TRIM(driver_phone), ''), '0862546156')
WHERE kind = 'songthaew';

-- =====================================================================
-- Check block: run after the file. Expect driver_name and driver_phone populated for van and songthaew.
-- =====================================================================
-- SELECT kind, name, plate, has_driver, driver_name, driver_phone
-- FROM public.vehicles
-- ORDER BY sort_order;
