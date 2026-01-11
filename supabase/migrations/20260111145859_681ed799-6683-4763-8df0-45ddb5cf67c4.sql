-- Remove the overly permissive policy that exposes all emergency shares
DROP POLICY IF EXISTS "Anyone can read emergency shares by token" ON public.emergency_shares;