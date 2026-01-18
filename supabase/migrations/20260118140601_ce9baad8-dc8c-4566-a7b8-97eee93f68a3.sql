-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own journals" ON public.journals;
DROP POLICY IF EXISTS "Users can insert own journals" ON public.journals;
DROP POLICY IF EXISTS "Users can update own journals" ON public.journals;
DROP POLICY IF EXISTS "Users can delete own journals" ON public.journals;

-- Recreate with explicit authentication check
CREATE POLICY "Users can view own journals" 
ON public.journals 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own journals" 
ON public.journals 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own journals" 
ON public.journals 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own journals" 
ON public.journals 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);