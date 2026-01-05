# Technical Documentation

## Table of Contents

1. [Overview](#overview)
   - [Technology Stack](#technology-stack)
   - [Architecture Overview](#architecture-overview)
2. [Database Schema](#database-schema)
   - [Tables](#tables)
   - [Entity Relationship Diagram](#entity-relationship-diagram)
   - [Database Enums](#database-enums)
   - [Database Functions](#database-functions)
3. [Edge Functions API](#edge-functions-api)
   - [wellness-chat](#wellness-chat)
   - [parse-medical-document](#parse-medical-document)
   - [generate-journal-summary](#generate-journal-summary)
   - [analyze-journal-patterns](#analyze-journal-patterns)
   - [calculate-hd-profile](#calculate-hd-profile)
   - [send-weekly-digest](#send-weekly-digest)
   - [send-monthly-goal-digest](#send-monthly-goal-digest)
   - [weekly-summary-notification](#weekly-summary-notification)
   - [access-shared-record](#access-shared-record)
   - [send-share-notification](#send-share-notification)
   - [cleanup-expired-records](#cleanup-expired-records)
   - [cleanup-expired-journals](#cleanup-expired-journals)
   - [Edge Function Interconnections](#edge-function-interconnections)
4. [Data Flow Diagrams](#data-flow-diagrams)
   - [User Authentication Flow](#user-authentication-flow)
   - [Medical Records Flow](#medical-records-flow)
   - [Mental Wellness Flow](#mental-wellness-flow)
   - [Notification System Flow](#notification-system-flow)
5. [Application Features](#application-features)
   - [Routes and Pages](#routes-and-pages)
   - [Feature Categories](#feature-categories)
   - [React Hooks](#react-hooks)
   - [Context Providers](#context-providers)
6. [External Integrations](#external-integrations)
7. [Internationalization](#internationalization)
8. [PWA Support](#pwa-support)

---

## Overview

This application is a comprehensive health and wellness management platform that combines medical record management, mental wellness tracking, AI-powered insights, and personalized wellness coaching.

### Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend Framework | React 18.3.1 |
| Build Tool | Vite |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui (Radix UI primitives) |
| State Management | TanStack React Query |
| Routing | React Router DOM 6.x |
| Backend | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| AI Integration | Lovable AI Gateway |
| Email Service | Resend |
| Charts | Recharts |
| Forms | React Hook Form + Zod |
| i18n | i18next |

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                         │
├─────────────────────────────────────────────────────────────────┤
│  Pages → Components → Hooks → Supabase Client                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Supabase Platform                            │
├──────────────┬──────────────┬──────────────┬───────────────────┤
│   Auth       │   Database   │   Storage    │  Edge Functions   │
│  (GoTrue)    │ (PostgreSQL) │   (S3)       │    (Deno)         │
└──────────────┴──────────────┴──────────────┴───────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    External Services                             │
├─────────────────────────────┬───────────────────────────────────┤
│    Lovable AI Gateway       │         Resend (Email)            │
└─────────────────────────────┴───────────────────────────────────┘
```

---

## Database Schema

### Tables

#### profiles

User profile information linked to Supabase Auth.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Foreign key to auth.users |
| full_name | text | Yes | - | User's full name |
| avatar_url | text | Yes | - | Profile picture URL |
| date_of_birth | date | Yes | - | Birth date |
| gender | gender_type | Yes | - | User gender |
| height | numeric | Yes | - | Height in cm |
| weight | numeric | Yes | - | Weight in kg |
| blood_type | text | Yes | - | Blood type |
| language | language_type | Yes | 'en' | Preferred language |
| emergency_contact_name | text | Yes | - | Emergency contact |
| emergency_contact_phone | text | Yes | - | Emergency phone |
| birth_time | time | Yes | - | Birth time for HD |
| birth_location | text | Yes | - | Birth location for HD |
| birth_timezone | text | Yes | - | Birth timezone for HD |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:**
- Users can view own profile (SELECT)
- Users can insert own profile (INSERT)
- Users can update own profile (UPDATE)
- DELETE not allowed

---

#### user_settings

User preferences and notification settings.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Foreign key to auth.users |
| notifications_enabled | boolean | Yes | true | Master notification toggle |
| medication_reminders | boolean | Yes | true | Medication reminder toggle |
| appointment_reminders | boolean | Yes | true | Appointment reminder toggle |
| dark_mode | boolean | Yes | false | Dark mode preference |
| biometric_auth_enabled | boolean | Yes | false | Biometric auth toggle |
| data_sharing_consent | boolean | Yes | false | Data sharing consent |
| mood_predictions_enabled | boolean | Yes | true | AI mood predictions |
| wellness_points | integer | Yes | 0 | Gamification points |
| wellness_level | integer | Yes | 1 | Gamification level |
| weekly_email_digest | boolean | Yes | true | Weekly email toggle |
| goal_deadline_reminders | boolean | Yes | true | Goal deadline alerts |
| goal_streak_notifications | boolean | Yes | true | Streak notifications |
| weekly_summary_notification | boolean | Yes | true | Weekly summary toggle |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:**
- Users can view own settings (SELECT)
- Users can insert own settings (INSERT)
- Users can update own settings (UPDATE)
- DELETE not allowed

---

#### user_roles

Role-based access control for users.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Foreign key to auth.users |
| role | app_role | No | 'user' | User role |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:**
- Users can view own roles (SELECT)
- INSERT/UPDATE/DELETE not allowed (managed by system)

---

#### user_hd_profiles

Human Design profile data calculated from birth information.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Foreign key to auth.users |
| hd_type | text | No | - | HD Type (Generator, etc.) |
| authority | text | Yes | - | Decision authority |
| profile | text | Yes | - | Profile line (1/3, etc.) |
| definition | text | Yes | - | Definition type |
| strategy | text | Yes | - | Life strategy |
| raw_chart | jsonb | Yes | - | Full chart data |
| calculated_at | timestamptz | Yes | now() | Calculation timestamp |
| created_at | timestamptz | Yes | now() | Creation timestamp |
| updated_at | timestamptz | Yes | now() | Last update timestamp |

**RLS Policies:**
- Users can view own HD profile (SELECT)
- Users can insert own HD profile (INSERT)
- Users can update own HD profile (UPDATE)
- Users can delete own HD profile (DELETE)

---

#### family_profiles

Family member profiles for tracking health data of dependents.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| name | text | No | - | Family member name |
| relationship | text | Yes | - | Relationship type |
| date_of_birth | date | Yes | - | Birth date |
| gender | gender_type | Yes | - | Gender |
| height | numeric | Yes | - | Height in cm |
| weight | numeric | Yes | - | Weight in kg |
| avatar_url | text | Yes | - | Profile picture |
| is_default | boolean | Yes | false | Default profile flag |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own family profiles.

---

#### allergies

User allergy records.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| allergen | text | No | - | Allergen name |
| reaction | text | Yes | - | Reaction description |
| severity | interaction_severity | Yes | - | Severity level |
| diagnosed_date | date | Yes | - | Diagnosis date |
| notes | text | Yes | - | Additional notes |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own allergies.

---

#### medications

Medication tracking with reminders.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| name | text | No | - | Medication name |
| generic_name | text | Yes | - | Generic drug name |
| dosage | text | Yes | - | Dosage amount |
| dosage_unit | text | Yes | - | Dosage unit |
| frequency | text | Yes | - | Frequency description |
| instructions | text | Yes | - | Taking instructions |
| atc_code | text | Yes | - | ATC classification |
| intake_schedule | jsonb | Yes | - | Schedule data |
| reminder_times | jsonb | Yes | - | Reminder times |
| reminder_enabled | boolean | Yes | false | Reminder toggle |
| start_date | date | Yes | - | Start date |
| end_date | date | Yes | - | End date |
| is_active | boolean | Yes | true | Active status |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own medications.

---

#### drug_interactions

Drug interaction alerts between medications.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| medication_1_id | uuid | No | - | First medication |
| medication_2_id | uuid | No | - | Second medication |
| severity | interaction_severity | No | - | Severity level |
| description | text | Yes | - | Interaction description |
| mechanism | text | Yes | - | Interaction mechanism |
| recommendation | text | Yes | - | Recommended action |
| is_acknowledged | boolean | Yes | false | User acknowledged |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own interactions.

---

#### medical_records

Medical document storage with AI parsing.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| title | text | No | - | Record title |
| description | text | Yes | - | Description |
| record_type | record_type | No | - | Type of record |
| category | text | Yes | - | Category |
| record_date | date | Yes | - | Record date |
| doctor_name | text | Yes | - | Doctor name |
| facility_name | text | Yes | - | Facility name |
| file_url | text | Yes | - | Storage file URL |
| extracted_data | jsonb | Yes | - | AI-extracted data |
| tags | text[] | Yes | - | Tags array |
| deleted_at | timestamptz | Yes | - | Soft delete timestamp |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own records.

---

#### medical_record_shares

Secure sharing links for medical records.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| record_id | uuid | No | - | Single record ID (legacy) |
| record_ids | uuid[] | Yes | - | Multiple record IDs |
| share_token | text | No | - | Unique access token |
| recipient_name | text | Yes | - | Recipient name |
| recipient_email | text | Yes | - | Recipient email |
| owner_email | text | Yes | - | Owner's email |
| expires_at | timestamptz | No | - | Expiration time |
| max_accesses | integer | Yes | - | Max access count |
| access_count | integer | No | 0 | Current access count |
| last_accessed_at | timestamptz | Yes | - | Last access time |
| is_revoked | boolean | No | false | Revocation status |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** 
- Full CRUD for own shares
- INSERT requires ownership of referenced records

---

#### health_metrics

Health measurement tracking.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| metric_type | metric_type | No | - | Type of metric |
| value | numeric | No | - | Primary value |
| secondary_value | numeric | Yes | - | Secondary value (e.g., diastolic) |
| unit | text | Yes | - | Measurement unit |
| measured_at | timestamptz | No | now() | Measurement time |
| notes | text | Yes | - | Additional notes |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own metrics.

---

#### vaccinations

Vaccination record tracking.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| vaccine_name | text | No | - | Vaccine name |
| disease | text | Yes | - | Disease prevented |
| administered_date | date | No | - | Administration date |
| next_dose_date | date | Yes | - | Next dose date |
| dose_number | integer | Yes | 1 | Dose number |
| batch_number | text | Yes | - | Batch/lot number |
| administered_by | text | Yes | - | Administrator name |
| facility_name | text | Yes | - | Facility name |
| notes | text | Yes | - | Additional notes |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own vaccinations.

---

#### appointments

Medical appointment scheduling.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| title | text | No | - | Appointment title |
| doctor_name | text | Yes | - | Doctor name |
| facility_name | text | Yes | - | Facility name |
| specialty | text | Yes | - | Medical specialty |
| appointment_date | timestamptz | No | - | Appointment time |
| duration_minutes | integer | Yes | 30 | Duration |
| status | appointment_status | Yes | 'scheduled' | Status |
| reminder_enabled | boolean | Yes | true | Reminder toggle |
| reminder_minutes_before | integer | Yes | 60 | Reminder advance |
| notes | text | Yes | - | Additional notes |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own appointments.

---

#### journals

Journal entries for mental wellness tracking.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| title | text | No | - | Journal title |
| content | text | No | - | Journal content |
| mood | text | Yes | - | Associated mood |
| tags | text[] | Yes | - | Tags array |
| deleted_at | timestamptz | Yes | - | Soft delete timestamp |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own journals.

---

#### journal_summaries

AI-generated journal summaries.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| content | text | No | - | Summary content |
| period_start | date | No | - | Period start date |
| period_end | date | No | - | Period end date |
| journal_count | integer | No | 0 | Journals summarized |
| is_read | boolean | No | false | Read status |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own summaries.

---

#### journal_summary_settings

User preferences for journal summaries.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| opt_in | boolean | No | true | Summary opt-in |
| frequency | text | No | 'monthly' | Summary frequency |
| last_summary_date | timestamptz | Yes | - | Last summary date |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** SELECT, INSERT, UPDATE only.

---

#### mood_entries

Mood tracking entries.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| family_profile_id | uuid | Yes | - | Optional family member |
| mood | text | No | - | Mood value |
| notes | text | Yes | - | Additional notes |
| recorded_at | timestamptz | No | now() | Recording time |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own entries.

---

#### mood_insights

AI-generated mood insights and predictions.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| insight_type | text | No | - | Type (trigger/pattern/prediction) |
| content | text | No | - | Insight content |
| confidence | numeric | Yes | 0.7 | Confidence score |
| metadata | jsonb | Yes | '{}' | Additional data |
| expires_at | timestamptz | Yes | - | Expiration time |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** SELECT, INSERT, DELETE only.

---

#### chat_history

AI chat conversation history.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| session_id | uuid | No | - | Chat session ID |
| role | text | No | - | Message role |
| content | text | No | - | Message content |
| metadata | jsonb | Yes | - | Additional data |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** SELECT, INSERT, DELETE only.

---

#### wellness_conversations

Wellness chat conversation sessions.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| title | text | Yes | - | Conversation title |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own conversations.

---

#### wellness_messages

Individual messages in wellness conversations.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| conversation_id | uuid | No | - | Parent conversation |
| role | text | No | - | Message role |
| content | text | No | - | Message content |
| metadata | jsonb | Yes | '{}' | Additional data |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** SELECT, INSERT, DELETE only.

---

#### wellness_suggestions

AI-generated wellness suggestions.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| conversation_id | uuid | Yes | - | Source conversation |
| suggestion_text | text | No | - | Suggestion content |
| category | text | No | - | Category |
| status | text | No | 'pending' | Status |
| accepted_at | timestamptz | Yes | - | Acceptance time |
| declined_at | timestamptz | Yes | - | Decline time |
| completed_at | timestamptz | Yes | - | Completion time |
| decline_reason | text | Yes | - | Decline reason |
| rating | integer | Yes | - | User rating (1-5) |
| feedback_comment | text | Yes | - | User feedback |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own suggestions.

---

#### suggestion_followups

Follow-up tracking for suggestions.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| suggestion_id | uuid | No | - | Parent suggestion |
| scheduled_for | timestamptz | No | - | Scheduled time |
| completed | boolean | No | false | Completion status |
| response | text | Yes | - | User response |
| created_at | timestamptz | No | now() | Creation timestamp |

**RLS Policies:** Full CRUD for own followups.

---

#### wellness_goals

User wellness goals with progress tracking.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner's user ID |
| title | text | No | - | Goal title |
| category | text | No | - | Goal category |
| period | text | No | 'weekly' | Goal period |
| target_count | integer | No | 1 | Target count |
| current_count | integer | No | 0 | Current count |
| is_completed | boolean | No | false | Completion status |
| start_date | timestamptz | No | now() | Start date |
| end_date | timestamptz | Yes | - | End date |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**RLS Policies:** Full CRUD for own goals.

---

### Entity Relationship Diagram

```mermaid
erDiagram
    auth_users ||--|| profiles : "has one"
    auth_users ||--|| user_settings : "has one"
    auth_users ||--o{ user_roles : "has many"
    auth_users ||--o| user_hd_profiles : "has one optional"
    auth_users ||--o{ family_profiles : "owns many"
    
    auth_users ||--o{ allergies : "owns"
    family_profiles ||--o{ allergies : "has"
    
    auth_users ||--o{ medications : "owns"
    family_profiles ||--o{ medications : "has"
    medications ||--o{ drug_interactions : "medication_1"
    medications ||--o{ drug_interactions : "medication_2"
    
    auth_users ||--o{ medical_records : "owns"
    family_profiles ||--o{ medical_records : "has"
    medical_records ||--o{ medical_record_shares : "shared via"
    
    auth_users ||--o{ health_metrics : "owns"
    family_profiles ||--o{ health_metrics : "has"
    
    auth_users ||--o{ vaccinations : "owns"
    family_profiles ||--o{ vaccinations : "has"
    
    auth_users ||--o{ appointments : "owns"
    family_profiles ||--o{ appointments : "has"
    
    auth_users ||--o{ journals : "owns"
    family_profiles ||--o{ journals : "has"
    auth_users ||--o{ journal_summaries : "has"
    auth_users ||--o| journal_summary_settings : "has one"
    
    auth_users ||--o{ mood_entries : "owns"
    family_profiles ||--o{ mood_entries : "has"
    auth_users ||--o{ mood_insights : "has"
    
    auth_users ||--o{ chat_history : "owns"
    
    auth_users ||--o{ wellness_conversations : "owns"
    wellness_conversations ||--o{ wellness_messages : "contains"
    wellness_conversations ||--o{ wellness_suggestions : "generates"
    
    auth_users ||--o{ wellness_suggestions : "has"
    wellness_suggestions ||--o{ suggestion_followups : "has"
    
    auth_users ||--o{ wellness_goals : "owns"
```

---

### Database Enums

#### app_role
```sql
CREATE TYPE app_role AS ENUM ('admin', 'user');
```

#### appointment_status
```sql
CREATE TYPE appointment_status AS ENUM ('scheduled', 'completed', 'cancelled', 'no_show');
```

#### gender_type
```sql
CREATE TYPE gender_type AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
```

#### interaction_severity
```sql
CREATE TYPE interaction_severity AS ENUM ('mild', 'moderate', 'severe', 'contraindicated');
```

#### language_type
```sql
CREATE TYPE language_type AS ENUM ('en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ar');
```

#### metric_type
```sql
CREATE TYPE metric_type AS ENUM (
  'blood_pressure', 'heart_rate', 'weight', 'height', 
  'temperature', 'blood_sugar', 'oxygen_saturation', 
  'bmi', 'steps', 'sleep_hours'
);
```

#### record_type
```sql
CREATE TYPE record_type AS ENUM (
  'lab_result', 'prescription', 'imaging', 'clinical_note', 
  'vaccination', 'surgery', 'discharge_summary', 'other'
);
```

---

### Database Functions

#### has_role

Checks if a user has a specific role.

```sql
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;
```

#### update_updated_at_column

Trigger function to automatically update `updated_at` timestamps.

```sql
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

#### handle_new_user

Trigger function that runs when a new user signs up. Creates profile, assigns role, and initializes settings.

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (user_id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  -- Create default settings
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$;
```

---

## Edge Functions API

### wellness-chat

AI-powered wellness coaching chatbot with streaming responses.

**Endpoint:** `POST /functions/v1/wellness-chat`

**Authentication:** Required (JWT Bearer Token)

**Request Headers:**
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "messages": [
    { "role": "user", "content": "I'm feeling anxious today" }
  ],
  "conversationId": "uuid-optional"
}
```

**Response:** Server-Sent Events (SSE) stream

```
data: {"choices":[{"delta":{"content":"I understand"}}]}

data: {"choices":[{"delta":{"content":" you're feeling"}}]}

data: [DONE]
```

**Context Data Fetched:**
- User's HD profile (for personalization)
- Recent mood entries (last 7 days)
- Recent journal entries (last 7 days)
- Active wellness suggestions
- Previous conversation messages

**Side Effects:**
- Saves messages to `wellness_messages` table
- May create wellness suggestions in `wellness_suggestions` table

---

### parse-medical-document

Parses medical documents (prescriptions, lab results) using AI vision.

**Endpoint:** `POST /functions/v1/parse-medical-document`

**Authentication:** Required (JWT Bearer Token)

**Request Body:**
```json
{
  "imageBase64": "base64_encoded_image_data",
  "mimeType": "image/jpeg",
  "fileName": "prescription.jpg"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "document_type": "prescription",
    "medications": [
      {
        "name": "Amoxicillin",
        "dosage": "500mg",
        "frequency": "3 times daily",
        "duration": "7 days"
      }
    ],
    "doctor_name": "Dr. Smith",
    "date": "2024-01-15",
    "facility": "City Hospital"
  }
}
```

**Error Response:**
```json
{
  "error": "Failed to parse document",
  "details": "Could not extract text from image"
}
```

---

### generate-journal-summary

Generates AI summaries of journal entries for a specified period.

**Endpoint:** `POST /functions/v1/generate-journal-summary`

**Authentication:** Required (JWT Bearer Token)

**Request Body:**
```json
{
  "periodStart": "2024-01-01",
  "periodEnd": "2024-01-31"
}
```

**Response:**
```json
{
  "success": true,
  "summary": {
    "id": "uuid",
    "content": "This month you've shown...",
    "period_start": "2024-01-01",
    "period_end": "2024-01-31",
    "journal_count": 15
  }
}
```

**Context Data Fetched:**
- User's journals in date range
- User's HD profile (for personalization)

**Side Effects:**
- Inserts summary into `journal_summaries` table
- Updates `last_summary_date` in `journal_summary_settings`

---

### analyze-journal-patterns

Analyzes mood and journal patterns to generate insights and predictions.

**Endpoint:** `POST /functions/v1/analyze-journal-patterns`

**Authentication:** Required (JWT Bearer Token)

**Request Body:**
```json
{}
```

**Response:**
```json
{
  "success": true,
  "analysis": {
    "triggers": ["work stress", "sleep quality"],
    "patterns": ["mood dips on Mondays", "better mood after exercise"],
    "predictions": [
      {
        "type": "prediction",
        "content": "Based on patterns, tomorrow may be challenging",
        "confidence": 0.75
      }
    ]
  }
}
```

**Context Data Fetched:**
- User's journals (last 30 days)
- User's mood entries (last 30 days)
- User's HD profile (for personalization)

**Side Effects:**
- Clears existing insights for user
- Inserts new insights into `mood_insights` table

---

### calculate-hd-profile

Calculates Human Design profile from birth data.

**Endpoint:** `POST /functions/v1/calculate-hd-profile`

**Authentication:** Required (JWT Bearer Token)

**Request Body:**
```json
{
  "birth_date": "1990-05-15",
  "birth_time": "14:30",
  "birth_location": "New York, USA",
  "birth_timezone": "America/New_York"
}
```

**Response:**
```json
{
  "success": true,
  "profile": {
    "hd_type": "Generator",
    "authority": "Sacral",
    "profile": "3/5",
    "definition": "Single Definition",
    "strategy": "Wait to Respond"
  }
}
```

**Side Effects:**
- Updates `profiles` table with birth data
- Upserts HD profile into `user_hd_profiles` table
- Sends admin notification email (if Resend configured)

---

### send-weekly-digest

Sends weekly wellness digest emails to opted-in users.

**Endpoint:** `POST /functions/v1/send-weekly-digest`

**Authentication:** Public (designed for cron jobs)

**Request Body:**
```json
{}
```

**Response:**
```json
{
  "success": true,
  "sent": 25,
  "failed": 2
}
```

**Context Data Fetched:**
- Users with `weekly_email_digest` enabled
- User profiles and emails
- Wellness suggestions from last week
- Gamification data

**Side Effects:**
- Sends emails via Resend API

---

### send-monthly-goal-digest

Sends monthly goal progress digest emails.

**Endpoint:** `POST /functions/v1/send-monthly-goal-digest`

**Authentication:** Public (designed for cron jobs)

**Request Body:**
```json
{}
```

**Response:**
```json
{
  "success": true,
  "sent": 20,
  "failed": 1
}
```

**Context Data Fetched:**
- Users with email digests enabled
- User profiles and emails
- Goals from last month
- Gamification statistics

**Side Effects:**
- Sends emails via Resend API

---

### weekly-summary-notification

Calculates weekly summary statistics for notifications.

**Endpoint:** `POST /functions/v1/weekly-summary-notification`

**Authentication:** Public (designed for cron jobs)

**Request Body:**
```json
{}
```

**Response:**
```json
{
  "success": true,
  "summaries": [
    {
      "user_id": "uuid",
      "goals_completed": 5,
      "goals_total": 8,
      "suggestions_completed": 12,
      "suggestions_total": 15,
      "completion_rate": 0.73
    }
  ]
}
```

**Context Data Fetched:**
- Users with `weekly_summary_notification` enabled
- Goals completed/created in last week
- Suggestions completed/created in last week

---

### access-shared-record

Provides public access to shared medical records via token.

**Endpoint:** `GET /functions/v1/access-shared-record?token=<share_token>`

**Authentication:** Not required (public endpoint)

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| token | string | Yes | Unique share token |

**Response:**
```json
{
  "success": true,
  "records": [
    {
      "id": "uuid",
      "title": "Blood Test Results",
      "record_type": "lab_result",
      "record_date": "2024-01-15",
      "file_url": "signed_url_here",
      "extracted_data": {}
    }
  ],
  "share_info": {
    "recipient_name": "Dr. Smith",
    "expires_at": "2024-02-15T00:00:00Z",
    "access_count": 1,
    "max_accesses": 5
  }
}
```

**Error Responses:**
```json
{ "error": "Share link has been revoked" }
{ "error": "Share link has expired" }
{ "error": "Maximum access limit reached" }
```

**Side Effects:**
- Increments `access_count` in `medical_record_shares`
- Updates `last_accessed_at` timestamp
- Triggers `send-share-notification` on first access

---

### send-share-notification

Sends email notifications for shared record events.

**Endpoint:** `POST /functions/v1/send-share-notification`

**Authentication:** Internal (called by other edge functions)

**Request Body:**
```json
{
  "type": "share_created",
  "recipientEmail": "doctor@example.com",
  "recipientName": "Dr. Smith",
  "ownerName": "John Doe",
  "recordCount": 3,
  "shareUrl": "https://app.example.com/shared/token123",
  "expiresAt": "2024-02-15T00:00:00Z"
}
```

Or for first access notification:
```json
{
  "type": "first_access",
  "ownerEmail": "patient@example.com",
  "recipientName": "Dr. Smith",
  "recordCount": 3
}
```

**Response:**
```json
{
  "success": true,
  "messageId": "resend_message_id"
}
```

**Side Effects:**
- Sends email via Resend API

---

### cleanup-expired-records

Permanently deletes soft-deleted medical records older than 90 days.

**Endpoint:** `POST /functions/v1/cleanup-expired-records`

**Authentication:** Public (designed for cron jobs)

**Request Body:**
```json
{}
```

**Response:**
```json
{
  "message": "Cleanup completed successfully",
  "deleted": 15,
  "filesDeleted": 12
}
```

**Side Effects:**
- Permanently deletes records from `medical_records` table
- Deletes associated files from `medical-records` storage bucket

---

### cleanup-expired-journals

Permanently deletes soft-deleted journals older than 90 days.

**Endpoint:** `POST /functions/v1/cleanup-expired-journals`

**Authentication:** Public (designed for cron jobs)

**Request Body:**
```json
{}
```

**Response:**
```json
{
  "message": "Cleanup completed successfully",
  "deleted": 8
}
```

**Side Effects:**
- Permanently deletes journals from `journals` table

---

### Edge Function Interconnections

```mermaid
graph TD
    subgraph "User-Triggered Functions"
        WC[wellness-chat]
        PMD[parse-medical-document]
        GJS[generate-journal-summary]
        AJP[analyze-journal-patterns]
        CHP[calculate-hd-profile]
    end
    
    subgraph "Cron/Scheduled Functions"
        SWD[send-weekly-digest]
        SMG[send-monthly-goal-digest]
        WSN[weekly-summary-notification]
        CER[cleanup-expired-records]
        CEJ[cleanup-expired-journals]
    end
    
    subgraph "Internal Functions"
        ASR[access-shared-record]
        SSN[send-share-notification]
    end
    
    subgraph "External Services"
        AI[Lovable AI Gateway]
        RS[Resend Email]
        SB[(Supabase DB)]
        ST[(Supabase Storage)]
    end
    
    WC --> AI
    WC --> SB
    
    PMD --> AI
    
    GJS --> AI
    GJS --> SB
    
    AJP --> AI
    AJP --> SB
    
    CHP --> SB
    CHP --> RS
    
    SWD --> SB
    SWD --> RS
    
    SMG --> SB
    SMG --> RS
    
    WSN --> SB
    
    ASR --> SB
    ASR --> ST
    ASR --> SSN
    
    SSN --> RS
    
    CER --> SB
    CER --> ST
    
    CEJ --> SB
```

---

## Data Flow Diagrams

### User Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant SA as Supabase Auth
    participant DB as Database
    participant T as Trigger

    U->>FE: Sign Up (email/password)
    FE->>SA: createUser()
    SA->>SA: Create auth.users record
    SA->>T: Trigger: handle_new_user()
    T->>DB: INSERT profiles
    T->>DB: INSERT user_roles (role: 'user')
    T->>DB: INSERT user_settings
    SA-->>FE: Session + JWT
    FE-->>U: Redirect to Dashboard

    Note over U,DB: Subsequent Logins
    
    U->>FE: Sign In
    FE->>SA: signInWithPassword()
    SA-->>FE: Session + JWT
    FE->>DB: Fetch profile, settings
    FE-->>U: Display Dashboard
```

### Medical Records Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant ST as Supabase Storage
    participant EF as Edge Function
    participant AI as AI Gateway
    participant DB as Database
    participant RS as Resend

    U->>FE: Upload Medical Document
    FE->>ST: Upload to medical-records bucket
    ST-->>FE: File URL
    
    FE->>EF: parse-medical-document (base64)
    EF->>AI: Vision API Request
    AI-->>EF: Extracted Data (JSON)
    EF-->>FE: Parsed Document Data
    
    FE->>DB: INSERT medical_records
    DB-->>FE: Record Created
    FE-->>U: Display Record

    Note over U,RS: Sharing Flow
    
    U->>FE: Share Record
    FE->>DB: INSERT medical_record_shares
    FE->>EF: send-share-notification
    EF->>RS: Send Email
    RS-->>EF: Email Sent
    FE-->>U: Share Link Generated

    Note over U,RS: Access Flow
    
    participant R as Recipient
    R->>EF: access-shared-record?token=xxx
    EF->>DB: Validate share token
    EF->>DB: Fetch medical_records
    EF->>ST: Generate signed URLs
    EF->>DB: Update access_count
    EF->>EF: send-share-notification (first_access)
    EF-->>R: Records + Signed URLs
```

### Mental Wellness Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant DB as Database
    participant EF as Edge Function
    participant AI as AI Gateway

    Note over U,AI: Mood Entry Flow
    
    U->>FE: Log Mood
    FE->>DB: INSERT mood_entries
    DB-->>FE: Entry Created
    FE-->>U: Mood Logged

    Note over U,AI: Journal Flow
    
    U->>FE: Write Journal Entry
    FE->>DB: INSERT journals
    DB-->>FE: Journal Created
    FE-->>U: Journal Saved

    Note over U,AI: AI Analysis Flow
    
    U->>FE: Request AI Analysis
    FE->>EF: analyze-journal-patterns
    EF->>DB: Fetch journals, mood_entries
    EF->>DB: Fetch user_hd_profiles
    EF->>AI: Analysis Request
    AI-->>EF: Insights (JSON)
    EF->>DB: DELETE old mood_insights
    EF->>DB: INSERT new mood_insights
    EF-->>FE: Analysis Results
    FE-->>U: Display Insights

    Note over U,AI: Wellness Chat Flow
    
    U->>FE: Send Message
    FE->>EF: wellness-chat (streaming)
    EF->>DB: Fetch context (moods, journals, HD)
    EF->>AI: Chat Request (SSE)
    AI-->>EF: Stream Response
    EF-->>FE: Stream to Client
    EF->>DB: INSERT wellness_messages
    EF->>DB: INSERT wellness_suggestions (if any)
    FE-->>U: Display Response

    Note over U,AI: Suggestion Flow
    
    U->>FE: Accept Suggestion
    FE->>DB: UPDATE wellness_suggestions (accepted_at)
    FE->>DB: INSERT suggestion_followups
    
    U->>FE: Complete Suggestion
    FE->>DB: UPDATE wellness_suggestions (completed_at)
    FE->>DB: UPDATE user_settings (wellness_points++)
    FE-->>U: Points Awarded!
```

### Notification System Flow

```mermaid
sequenceDiagram
    participant CR as Cron Job
    participant EF as Edge Functions
    participant DB as Database
    participant RS as Resend
    participant U as User Email

    Note over CR,U: Weekly Digest
    
    CR->>EF: send-weekly-digest
    EF->>DB: SELECT users (weekly_email_digest=true)
    loop For Each User
        EF->>DB: Fetch suggestions, points
        EF->>RS: Send Email
        RS->>U: Weekly Digest Email
    end

    Note over CR,U: Monthly Goal Digest
    
    CR->>EF: send-monthly-goal-digest
    EF->>DB: SELECT users (email digest enabled)
    loop For Each User
        EF->>DB: Fetch goals, statistics
        EF->>RS: Send Email
        RS->>U: Monthly Goal Email
    end

    Note over CR,U: Cleanup Jobs
    
    CR->>EF: cleanup-expired-records
    EF->>DB: SELECT expired records (deleted_at < 90 days ago)
    EF->>DB: DELETE records
    EF->>EF: Delete storage files

    CR->>EF: cleanup-expired-journals
    EF->>DB: SELECT expired journals
    EF->>DB: DELETE journals
```

---

## Application Features

### Routes and Pages

| Route | Component | Description | Auth Required |
|-------|-----------|-------------|---------------|
| `/` | Index | Dashboard/Home page | Yes |
| `/auth` | Auth | Login/Signup page | No |
| `/health` | HealthOverview | Health metrics overview | Yes |
| `/medical` | Medical | Medical management hub | Yes |
| `/medications` | Medications | Medication tracking | Yes |
| `/records` | Records | Medical records | Yes |
| `/records/recycle-bin` | RecordsRecycleBin | Deleted records | Yes |
| `/appointments` | Appointments | Appointment scheduling | Yes |
| `/journals` | Journals | Journal entries | Yes |
| `/journals/all` | AllJournals | All journals view | Yes |
| `/journals/recycle-bin` | JournalRecycleBin | Deleted journals | Yes |
| `/journals/summaries` | AllJournalSummaries | Journal summaries | Yes |
| `/mental-wellness` | MentalWellness | Mental health hub | Yes |
| `/mood` | MoodTracking | Mood tracking | Yes |
| `/mindfulness` | Mindfulness | Mindfulness exercises | Yes |
| `/wellness-chat` | WellnessChat | AI wellness coach | Yes |
| `/ai-chat` | AIChat | General AI assistant | Yes |
| `/ai-insights` | AIInsights | AI-generated insights | Yes |
| `/suggestions` | AllSuggestions | All suggestions | Yes |
| `/suggestion-history` | SuggestionHistory | Suggestion history | Yes |
| `/goal-history` | GoalHistory | Goal history | Yes |
| `/settings` | Settings | User settings | Yes |
| `/shared/:token` | SharedRecord | Public shared record | No |

### Feature Categories

#### Authentication & User Management
- Email/password authentication
- OAuth providers (Google, GitHub, Twitter)
- Password reset flow
- Profile management
- Avatar upload
- Emergency contact information
- Family member profiles

#### Medical Records Management
- Document upload (images, PDFs)
- AI-powered document parsing
- Record categorization and tagging
- Secure sharing with expiration
- Access tracking and revocation
- Soft delete with recycle bin
- Automatic cleanup after 90 days

#### Medication Management
- Medication tracking
- Dosage and frequency logging
- Reminder scheduling
- Drug interaction checking
- Active/inactive status
- Family member medications

#### Allergy Management
- Allergen tracking
- Severity levels
- Reaction documentation
- Diagnosis date tracking

#### Health Metrics Tracking
- Blood pressure (systolic/diastolic)
- Heart rate
- Weight/Height/BMI
- Blood sugar
- Oxygen saturation
- Temperature
- Steps
- Sleep hours
- Trend visualization

#### Vaccination Records
- Vaccine name and disease
- Dose tracking
- Next dose reminders
- Facility and administrator logging

#### Appointments
- Appointment scheduling
- Doctor and facility tracking
- Reminder system
- Status tracking (scheduled, completed, cancelled)
- Duration management

#### Mental Wellness

**Mood Tracking:**
- Daily mood logging
- Mood notes
- Historical mood view
- Mood trends visualization

**Journaling:**
- Rich text journal entries
- Mood tagging
- Tag categorization
- Soft delete with recovery
- AI-generated summaries

**AI Insights:**
- Pattern detection
- Trigger identification
- Mood predictions
- Personalized recommendations

**Wellness Chat:**
- Streaming AI responses
- Conversation history
- Suggestion extraction
- HD-personalized coaching

**Wellness Goals:**
- Goal creation with targets
- Progress tracking
- Period-based goals (daily, weekly, monthly)
- Category organization
- Completion celebration

**Gamification:**
- Points system
- Level progression
- Streak tracking
- Achievement badges

**Mood Correlation:**
- Mood-to-activity correlation
- Weekly pattern analysis
- Trend insights

**This Week Cards:**
- Weekly goal progress
- Suggestion completion
- Quick actions

**Mindfulness Page:**
- Breathing exercises
- Meditation timer
- Body scan guide
- Grounding exercises
- Personalized recommendations

#### Human Design Integration
- Birth data collection
- HD profile calculation
- Type, Authority, Profile display
- Personalized AI responses
- Strategy recommendations

#### Notifications System
- Push notifications
- Medication reminders
- Appointment reminders
- Goal deadline alerts
- Streak notifications
- Weekly summary notifications
- Mood prediction alerts
- Suggestion follow-ups

#### Monthly Wellness Report
- Mood statistics
- Goal completion rates
- Suggestion engagement
- Trend analysis
- PDF export capability

#### Emergency Info QR Code
- Quick access QR generation
- Emergency contact display
- Critical health information

#### Settings & Personalization
- Dark/Light mode
- Language selection (8 languages)
- Notification preferences
- Privacy settings
- Data export
- Account management

### React Hooks

| Hook | Purpose |
|------|---------|
| `useAuth` | Authentication state and methods |
| `useProfile` | User profile data and mutations |
| `useUserSettings` | User settings and preferences |
| `useMedications` | Medication CRUD operations |
| `useMedicalRecords` | Medical record management |
| `useMedicalRecordShares` | Record sharing functionality |
| `useJournals` | Journal CRUD operations |
| `useJournalSummaries` | Journal summary management |
| `useMoodEntries` | Mood entry management |
| `useMoodInsights` | AI-generated insights |
| `useMoodCorrelation` | Mood correlation analysis |
| `useWellnessChat` | Wellness chat functionality |
| `useWellnessSuggestions` | Suggestion management |
| `useWellnessGamification` | Points and levels |
| `useGoalStreak` | Streak tracking |
| `useHdProfile` | Human Design profile |
| `useHealthMetrics` | Health metrics CRUD |
| `useAppointments` | Appointment management |
| `useAllergies` | Allergy tracking |
| `useDrugInteractions` | Interaction checking |
| `useDocumentParser` | AI document parsing |
| `useFileUpload` | File upload handling |
| `usePushNotifications` | Push notification setup |
| `useMedicationReminders` | Medication reminder logic |
| `useAppointmentReminders` | Appointment reminder logic |
| `usePredictionNotifications` | Mood prediction alerts |
| `useWeeklySummary` | Weekly summary data |
| `useSpeechRecognition` | Voice input |
| `useSessionRefresh` | Token refresh |
| `useRTL` | Right-to-left support |
| `useMobile` | Mobile detection |

### Context Providers

| Provider | Purpose |
|----------|---------|
| `AuthProvider` | Authentication context |
| `RTLProvider` | Right-to-left layout support |
| `MedicationReminderProvider` | Medication reminder scheduling |
| `AppointmentReminderProvider` | Appointment reminder scheduling |
| `PredictionNotificationProvider` | Mood prediction notifications |
| `SuggestionFollowupProvider` | Suggestion follow-up reminders |
| `GoalDeadlineReminderProvider` | Goal deadline notifications |
| `GoalStreakNotificationProvider` | Streak milestone alerts |
| `WeeklySummaryNotificationProvider` | Weekly summary triggers |

---

## External Integrations

### Supabase

**Authentication:**
- Email/password authentication
- OAuth providers (Google, GitHub, Twitter)
- JWT token management
- Session handling

**Database:**
- PostgreSQL with RLS policies
- Real-time subscriptions
- Stored procedures and triggers

**Storage:**
- `medical-records` bucket (private)
- Signed URL generation
- File upload/download

**Edge Functions:**
- Deno runtime
- CORS handling
- Service role access

### Lovable AI Gateway

**Endpoint:** `https://ai.gateway.lovable.dev/v1/chat/completions`

**Used By:**
- `wellness-chat` - Streaming chat responses
- `parse-medical-document` - Vision-based document parsing
- `generate-journal-summary` - Journal summarization
- `analyze-journal-patterns` - Pattern analysis

**Features:**
- GPT-4 compatible API
- Streaming support
- Vision capabilities
- Rate limiting

### Resend

**Used For:**
- Weekly digest emails
- Monthly goal digest emails
- Share notification emails
- Admin notification emails

**Configuration:**
- API key stored as Supabase secret
- HTML email templates
- From address: `onboarding@resend.dev`

### Client Libraries

| Library | Purpose |
|---------|---------|
| jsPDF | PDF generation for reports |
| QRCode.react | QR code generation |
| Recharts | Data visualization |
| date-fns | Date manipulation |
| canvas-confetti | Celebration animations |

---

## Internationalization

### Supported Languages

| Code | Language | Direction |
|------|----------|-----------|
| en | English | LTR |
| es | Spanish | LTR |
| fr | French | LTR |
| de | German | LTR |
| it | Italian | LTR |
| pt | Portuguese | LTR |
| zh | Chinese | LTR |
| ar | Arabic | RTL |

### Configuration

**Library:** i18next with react-i18next

**Features:**
- Browser language detection
- Fallback to English
- Namespace support
- RTL layout support for Arabic

**File Structure:**
```
src/i18n/
├── index.ts           # i18n configuration
└── locales/
    ├── en.json
    ├── es.json
    ├── fr.json
    ├── de.json
    ├── it.json
    ├── pt.json
    ├── zh.json
    └── ar.json
```

---

## PWA Support

### Configuration

**Plugin:** vite-plugin-pwa

**Features:**
- Service worker generation
- Offline support
- App manifest
- Install prompts

### Manifest

```json
{
  "name": "Health & Wellness App",
  "short_name": "Wellness",
  "theme_color": "#000000",
  "background_color": "#ffffff",
  "display": "standalone",
  "icons": [
    { "src": "/pwa-192x192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/pwa-512x512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### Assets

- `/pwa-192x192.png` - Small icon
- `/pwa-512x512.png` - Large icon
- `/robots.txt` - SEO configuration

---

## Storage Buckets

| Bucket | Public | Purpose |
|--------|--------|---------|
| `medical-records` | No | Medical document storage |

### Storage Policies

**medical-records bucket:**
- Users can upload to their own folder
- Users can read their own files
- Signed URLs for temporary access
- Files organized by user_id

---

*Last Updated: January 2026*
