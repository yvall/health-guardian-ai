-- Fix RLS Policies: Change from RESTRICTIVE to PERMISSIVE
-- This fixes the "new row violates row-level security policy" errors

-- allergies table
DROP POLICY IF EXISTS "Users can insert own allergies" ON allergies;
DROP POLICY IF EXISTS "Users can view own allergies" ON allergies;
DROP POLICY IF EXISTS "Users can update own allergies" ON allergies;
DROP POLICY IF EXISTS "Users can delete own allergies" ON allergies;

CREATE POLICY "Users can insert own allergies" ON allergies FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own allergies" ON allergies FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own allergies" ON allergies FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own allergies" ON allergies FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- medications table
DROP POLICY IF EXISTS "Users can insert own medications" ON medications;
DROP POLICY IF EXISTS "Users can view own medications" ON medications;
DROP POLICY IF EXISTS "Users can update own medications" ON medications;
DROP POLICY IF EXISTS "Users can delete own medications" ON medications;

CREATE POLICY "Users can insert own medications" ON medications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own medications" ON medications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own medications" ON medications FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own medications" ON medications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- medical_records table
DROP POLICY IF EXISTS "Users can insert own records" ON medical_records;
DROP POLICY IF EXISTS "Users can view own records" ON medical_records;
DROP POLICY IF EXISTS "Users can update own records" ON medical_records;
DROP POLICY IF EXISTS "Users can delete own records" ON medical_records;

CREATE POLICY "Users can insert own records" ON medical_records FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own records" ON medical_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own records" ON medical_records FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own records" ON medical_records FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- health_metrics table
DROP POLICY IF EXISTS "Users can insert own metrics" ON health_metrics;
DROP POLICY IF EXISTS "Users can view own metrics" ON health_metrics;
DROP POLICY IF EXISTS "Users can update own metrics" ON health_metrics;
DROP POLICY IF EXISTS "Users can delete own metrics" ON health_metrics;

CREATE POLICY "Users can insert own metrics" ON health_metrics FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own metrics" ON health_metrics FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own metrics" ON health_metrics FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own metrics" ON health_metrics FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- appointments table
DROP POLICY IF EXISTS "Users can insert own appointments" ON appointments;
DROP POLICY IF EXISTS "Users can view own appointments" ON appointments;
DROP POLICY IF EXISTS "Users can update own appointments" ON appointments;
DROP POLICY IF EXISTS "Users can delete own appointments" ON appointments;

CREATE POLICY "Users can insert own appointments" ON appointments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own appointments" ON appointments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own appointments" ON appointments FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own appointments" ON appointments FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- mood_entries table
DROP POLICY IF EXISTS "Users can insert own mood entries" ON mood_entries;
DROP POLICY IF EXISTS "Users can view own mood entries" ON mood_entries;
DROP POLICY IF EXISTS "Users can update own mood entries" ON mood_entries;
DROP POLICY IF EXISTS "Users can delete own mood entries" ON mood_entries;

CREATE POLICY "Users can insert own mood entries" ON mood_entries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own mood entries" ON mood_entries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own mood entries" ON mood_entries FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own mood entries" ON mood_entries FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- journals table
DROP POLICY IF EXISTS "Users can insert own journals" ON journals;
DROP POLICY IF EXISTS "Users can view own journals" ON journals;
DROP POLICY IF EXISTS "Users can update own journals" ON journals;
DROP POLICY IF EXISTS "Users can delete own journals" ON journals;

CREATE POLICY "Users can insert own journals" ON journals FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own journals" ON journals FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own journals" ON journals FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own journals" ON journals FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- vaccinations table
DROP POLICY IF EXISTS "Users can insert own vaccinations" ON vaccinations;
DROP POLICY IF EXISTS "Users can view own vaccinations" ON vaccinations;
DROP POLICY IF EXISTS "Users can update own vaccinations" ON vaccinations;
DROP POLICY IF EXISTS "Users can delete own vaccinations" ON vaccinations;

CREATE POLICY "Users can insert own vaccinations" ON vaccinations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own vaccinations" ON vaccinations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own vaccinations" ON vaccinations FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own vaccinations" ON vaccinations FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- drug_interactions table
DROP POLICY IF EXISTS "Users can insert own interactions" ON drug_interactions;
DROP POLICY IF EXISTS "Users can view own interactions" ON drug_interactions;
DROP POLICY IF EXISTS "Users can update own interactions" ON drug_interactions;
DROP POLICY IF EXISTS "Users can delete own interactions" ON drug_interactions;

CREATE POLICY "Users can insert own interactions" ON drug_interactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own interactions" ON drug_interactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own interactions" ON drug_interactions FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own interactions" ON drug_interactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- profiles table
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- family_profiles table
DROP POLICY IF EXISTS "Users can insert own family profiles" ON family_profiles;
DROP POLICY IF EXISTS "Users can view own family profiles" ON family_profiles;
DROP POLICY IF EXISTS "Users can update own family profiles" ON family_profiles;
DROP POLICY IF EXISTS "Users can delete own family profiles" ON family_profiles;

CREATE POLICY "Users can insert own family profiles" ON family_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own family profiles" ON family_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own family profiles" ON family_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own family profiles" ON family_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- chat_history table
DROP POLICY IF EXISTS "Users can insert own chat history" ON chat_history;
DROP POLICY IF EXISTS "Users can view own chat history" ON chat_history;
DROP POLICY IF EXISTS "Users can delete own chat history" ON chat_history;

CREATE POLICY "Users can insert own chat history" ON chat_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own chat history" ON chat_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own chat history" ON chat_history FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- user_settings table
DROP POLICY IF EXISTS "Users can insert own settings" ON user_settings;
DROP POLICY IF EXISTS "Users can view own settings" ON user_settings;
DROP POLICY IF EXISTS "Users can update own settings" ON user_settings;

CREATE POLICY "Users can insert own settings" ON user_settings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own settings" ON user_settings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own settings" ON user_settings FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- user_roles table (keep as is - already correct)
-- No changes needed for user_roles