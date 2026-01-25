-- Drop the existing SELECT policy
DROP POLICY IF EXISTS "Users can view own records" ON public.medical_records;

-- Create updated SELECT policy that excludes soft-deleted records
CREATE POLICY "Users can view own records" 
ON public.medical_records 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id AND deleted_at IS NULL);

-- Also update the UPDATE policy to prevent updating soft-deleted records
DROP POLICY IF EXISTS "Users can update own records" ON public.medical_records;

CREATE POLICY "Users can update own records" 
ON public.medical_records 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id AND deleted_at IS NULL);