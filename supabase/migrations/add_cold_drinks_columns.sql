-- Migration: Add Cold Kitchen and Drinks columns to public.cooking_projects
-- Existing columns are preserved without modification.

ALTER TABLE public.cooking_projects
  ADD COLUMN IF NOT EXISTS preparation_method text NULL,
  ADD COLUMN IF NOT EXISTS serving_temperature text NULL,
  ADD COLUMN IF NOT EXISTS drink_type text NULL;
