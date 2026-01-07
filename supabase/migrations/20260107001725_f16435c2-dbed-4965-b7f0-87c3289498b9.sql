-- Add new language values to the language_type enum
ALTER TYPE public.language_type ADD VALUE IF NOT EXISTS 'es';
ALTER TYPE public.language_type ADD VALUE IF NOT EXISTS 'it';
ALTER TYPE public.language_type ADD VALUE IF NOT EXISTS 'pt';
ALTER TYPE public.language_type ADD VALUE IF NOT EXISTS 'zh';