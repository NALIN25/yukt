-- Social media managers and agencies are a third kind of account.
-- Kept in its own file: a new enum value cannot be used in the transaction that adds it.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'manager';
