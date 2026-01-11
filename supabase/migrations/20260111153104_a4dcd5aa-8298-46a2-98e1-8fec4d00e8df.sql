-- Fix 1: Remove the overly permissive public read policy on emergency_shares
-- The get-emergency-info edge function uses service_role_key to bypass RLS
DROP POLICY IF EXISTS "Anyone can read emergency shares by token" ON public.emergency_shares;

-- Fix 2: Update has_role function to raise an exception for unauthorized access
-- This prevents role enumeration attacks
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow users to check their own roles or service_role
  IF _user_id != auth.uid() AND (auth.jwt()->>'role') != 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized: can only check own roles';
  END IF;
  
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
END;
$$;