export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      active_challenge_instances: {
        Row: {
          end_date: string
          id: string
          is_active: boolean | null
          start_date: string
          template_id: string | null
        }
        Insert: {
          end_date: string
          id?: string
          is_active?: boolean | null
          start_date: string
          template_id?: string | null
        }
        Update: {
          end_date?: string
          id?: string
          is_active?: boolean | null
          start_date?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "active_challenge_instances_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "challenge_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      allergies: {
        Row: {
          allergen: string
          created_at: string
          diagnosed_date: string | null
          family_profile_id: string | null
          id: string
          notes: string | null
          reaction: string | null
          severity: Database["public"]["Enums"]["interaction_severity"] | null
          user_id: string
        }
        Insert: {
          allergen: string
          created_at?: string
          diagnosed_date?: string | null
          family_profile_id?: string | null
          id?: string
          notes?: string | null
          reaction?: string | null
          severity?: Database["public"]["Enums"]["interaction_severity"] | null
          user_id: string
        }
        Update: {
          allergen?: string
          created_at?: string
          diagnosed_date?: string | null
          family_profile_id?: string | null
          id?: string
          notes?: string | null
          reaction?: string | null
          severity?: Database["public"]["Enums"]["interaction_severity"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "allergies_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_date: string
          created_at: string
          doctor_name: string | null
          duration_minutes: number | null
          facility_name: string | null
          family_profile_id: string | null
          id: string
          notes: string | null
          reminder_enabled: boolean | null
          reminder_minutes_before: number | null
          specialty: string | null
          status: Database["public"]["Enums"]["appointment_status"] | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          appointment_date: string
          created_at?: string
          doctor_name?: string | null
          duration_minutes?: number | null
          facility_name?: string | null
          family_profile_id?: string | null
          id?: string
          notes?: string | null
          reminder_enabled?: boolean | null
          reminder_minutes_before?: number | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["appointment_status"] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          appointment_date?: string
          created_at?: string
          doctor_name?: string | null
          duration_minutes?: number | null
          facility_name?: string | null
          family_profile_id?: string | null
          id?: string
          notes?: string | null
          reminder_enabled?: boolean | null
          reminder_minutes_before?: number | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["appointment_status"] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_schedules: {
        Row: {
          backup_type: string
          created_at: string | null
          day_of_month: number | null
          day_of_week: number | null
          frequency: string
          id: string
          include_attachments: boolean | null
          is_active: boolean | null
          last_backup_at: string | null
          next_backup_at: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          backup_type: string
          created_at?: string | null
          day_of_month?: number | null
          day_of_week?: number | null
          frequency: string
          id?: string
          include_attachments?: boolean | null
          is_active?: boolean | null
          last_backup_at?: string | null
          next_backup_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          backup_type?: string
          created_at?: string | null
          day_of_month?: number | null
          day_of_week?: number | null
          frequency?: string
          id?: string
          include_attachments?: boolean | null
          is_active?: boolean | null
          last_backup_at?: string | null
          next_backup_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          completed_at: string | null
          current_progress: number | null
          display_name: string | null
          id: string
          joined_at: string | null
          rank: number | null
          user_id: string
        }
        Insert: {
          challenge_id: string
          completed_at?: string | null
          current_progress?: number | null
          display_name?: string | null
          id?: string
          joined_at?: string | null
          rank?: number | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          current_progress?: number | null
          display_name?: string | null
          id?: string
          joined_at?: string | null
          rank?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "community_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_templates: {
        Row: {
          badge_reward: string | null
          category: string
          created_at: string | null
          description: string | null
          difficulty: string | null
          duration_type: string
          id: string
          is_featured: boolean | null
          target_count: number
          target_unit: string
          title: string
        }
        Insert: {
          badge_reward?: string | null
          category: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          duration_type: string
          id?: string
          is_featured?: boolean | null
          target_count: number
          target_unit: string
          title: string
        }
        Update: {
          badge_reward?: string | null
          category?: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          duration_type?: string
          id?: string
          is_featured?: boolean | null
          target_count?: number
          target_unit?: string
          title?: string
        }
        Relationships: []
      }
      chat_history: {
        Row: {
          content: string
          created_at: string
          id: string
          metadata: Json | null
          role: string
          session_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          metadata?: Json | null
          role: string
          session_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          role?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      community_challenges: {
        Row: {
          badge_reward: string | null
          category: string
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string
          id: string
          is_active: boolean | null
          is_official: boolean | null
          max_participants: number | null
          start_date: string
          target_count: number
          target_unit: string
          title: string
        }
        Insert: {
          badge_reward?: string | null
          category: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date: string
          id?: string
          is_active?: boolean | null
          is_official?: boolean | null
          max_participants?: number | null
          start_date: string
          target_count: number
          target_unit: string
          title: string
        }
        Update: {
          badge_reward?: string | null
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string
          id?: string
          is_active?: boolean | null
          is_official?: boolean | null
          max_participants?: number | null
          start_date?: string
          target_count?: number
          target_unit?: string
          title?: string
        }
        Relationships: []
      }
      drug_interactions: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_acknowledged: boolean | null
          mechanism: string | null
          medication_1_id: string
          medication_2_id: string
          recommendation: string | null
          severity: Database["public"]["Enums"]["interaction_severity"]
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_acknowledged?: boolean | null
          mechanism?: string | null
          medication_1_id: string
          medication_2_id: string
          recommendation?: string | null
          severity: Database["public"]["Enums"]["interaction_severity"]
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_acknowledged?: boolean | null
          mechanism?: string | null
          medication_1_id?: string
          medication_2_id?: string
          recommendation?: string | null
          severity?: Database["public"]["Enums"]["interaction_severity"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drug_interactions_medication_1_id_fkey"
            columns: ["medication_1_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drug_interactions_medication_2_id_fkey"
            columns: ["medication_2_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_shares: {
        Row: {
          created_at: string
          id: string
          share_token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          share_token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          share_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      family_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          height: number | null
          id: string
          is_default: boolean | null
          name: string
          relationship: string | null
          updated_at: string
          user_id: string
          weight: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          height?: number | null
          id?: string
          is_default?: boolean | null
          name: string
          relationship?: string | null
          updated_at?: string
          user_id: string
          weight?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          height?: number | null
          id?: string
          is_default?: boolean | null
          name?: string
          relationship?: string | null
          updated_at?: string
          user_id?: string
          weight?: number | null
        }
        Relationships: []
      }
      health_metrics: {
        Row: {
          created_at: string
          family_profile_id: string | null
          id: string
          measured_at: string
          metric_type: Database["public"]["Enums"]["metric_type"]
          notes: string | null
          secondary_value: number | null
          unit: string | null
          user_id: string
          value: number
        }
        Insert: {
          created_at?: string
          family_profile_id?: string | null
          id?: string
          measured_at?: string
          metric_type: Database["public"]["Enums"]["metric_type"]
          notes?: string | null
          secondary_value?: number | null
          unit?: string | null
          user_id: string
          value: number
        }
        Update: {
          created_at?: string
          family_profile_id?: string | null
          id?: string
          measured_at?: string
          metric_type?: Database["public"]["Enums"]["metric_type"]
          notes?: string | null
          secondary_value?: number | null
          unit?: string | null
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "health_metrics_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_summaries: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          journal_count: number
          period_end: string
          period_start: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          journal_count?: number
          period_end: string
          period_start: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          journal_count?: number
          period_end?: string
          period_start?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_summary_settings: {
        Row: {
          created_at: string
          frequency: string
          id: string
          last_summary_date: string | null
          opt_in: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          frequency?: string
          id?: string
          last_summary_date?: string | null
          opt_in?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          frequency?: string
          id?: string
          last_summary_date?: string | null
          opt_in?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      journals: {
        Row: {
          content: string
          created_at: string
          deleted_at: string | null
          family_profile_id: string | null
          id: string
          mood: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          deleted_at?: string | null
          family_profile_id?: string | null
          id?: string
          mood?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          deleted_at?: string | null
          family_profile_id?: string | null
          id?: string
          mood?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journals_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_record_predictions: {
        Row: {
          created_at: string
          id: string
          prediction: string
          record_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          prediction: string
          record_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          prediction?: string
          record_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_record_predictions_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "medical_records"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_record_shares: {
        Row: {
          access_count: number
          created_at: string
          expires_at: string
          id: string
          is_revoked: boolean
          last_accessed_at: string | null
          max_accesses: number | null
          owner_email: string | null
          recipient_email: string | null
          recipient_name: string | null
          record_id: string
          record_ids: string[] | null
          share_token: string
          user_id: string
        }
        Insert: {
          access_count?: number
          created_at?: string
          expires_at: string
          id?: string
          is_revoked?: boolean
          last_accessed_at?: string | null
          max_accesses?: number | null
          owner_email?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          record_id: string
          record_ids?: string[] | null
          share_token: string
          user_id: string
        }
        Update: {
          access_count?: number
          created_at?: string
          expires_at?: string
          id?: string
          is_revoked?: boolean
          last_accessed_at?: string | null
          max_accesses?: number | null
          owner_email?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          record_id?: string
          record_ids?: string[] | null
          share_token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_record_shares_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "medical_records"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_records: {
        Row: {
          ai_prediction: string | null
          ai_prediction_generated_at: string | null
          category: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          doctor_name: string | null
          extracted_data: Json | null
          facility_name: string | null
          family_profile_id: string | null
          file_url: string | null
          id: string
          record_date: string | null
          record_type: Database["public"]["Enums"]["record_type"]
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_prediction?: string | null
          ai_prediction_generated_at?: string | null
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          doctor_name?: string | null
          extracted_data?: Json | null
          facility_name?: string | null
          family_profile_id?: string | null
          file_url?: string | null
          id?: string
          record_date?: string | null
          record_type: Database["public"]["Enums"]["record_type"]
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_prediction?: string | null
          ai_prediction_generated_at?: string | null
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          doctor_name?: string | null
          extracted_data?: Json | null
          facility_name?: string | null
          family_profile_id?: string | null
          file_url?: string | null
          id?: string
          record_date?: string | null
          record_type?: Database["public"]["Enums"]["record_type"]
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_records_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      medications: {
        Row: {
          atc_code: string | null
          created_at: string
          dosage: string | null
          dosage_unit: string | null
          end_date: string | null
          family_profile_id: string | null
          frequency: string | null
          generic_name: string | null
          id: string
          instructions: string | null
          intake_schedule: Json | null
          is_active: boolean | null
          medical_record_id: string | null
          name: string
          reminder_enabled: boolean | null
          reminder_times: Json | null
          start_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          atc_code?: string | null
          created_at?: string
          dosage?: string | null
          dosage_unit?: string | null
          end_date?: string | null
          family_profile_id?: string | null
          frequency?: string | null
          generic_name?: string | null
          id?: string
          instructions?: string | null
          intake_schedule?: Json | null
          is_active?: boolean | null
          medical_record_id?: string | null
          name: string
          reminder_enabled?: boolean | null
          reminder_times?: Json | null
          start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          atc_code?: string | null
          created_at?: string
          dosage?: string | null
          dosage_unit?: string | null
          end_date?: string | null
          family_profile_id?: string | null
          frequency?: string | null
          generic_name?: string | null
          id?: string
          instructions?: string | null
          intake_schedule?: Json | null
          is_active?: boolean | null
          medical_record_id?: string | null
          name?: string
          reminder_enabled?: boolean | null
          reminder_times?: Json | null
          start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medications_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medications_medical_record_id_fkey"
            columns: ["medical_record_id"]
            isOneToOne: false
            referencedRelation: "medical_records"
            referencedColumns: ["id"]
          },
        ]
      }
      mindfulness_sessions: {
        Row: {
          ambient_sound: string | null
          completed_at: string
          created_at: string
          duration_seconds: number
          id: string
          notes: string | null
          session_type: string
          user_id: string
        }
        Insert: {
          ambient_sound?: string | null
          completed_at?: string
          created_at?: string
          duration_seconds: number
          id?: string
          notes?: string | null
          session_type: string
          user_id: string
        }
        Update: {
          ambient_sound?: string | null
          completed_at?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          notes?: string | null
          session_type?: string
          user_id?: string
        }
        Relationships: []
      }
      mindfulness_streaks: {
        Row: {
          badges_earned: string[] | null
          created_at: string
          current_streak: number
          id: string
          last_practice_date: string | null
          longest_streak: number
          total_minutes: number
          total_sessions: number
          updated_at: string
          user_id: string
        }
        Insert: {
          badges_earned?: string[] | null
          created_at?: string
          current_streak?: number
          id?: string
          last_practice_date?: string | null
          longest_streak?: number
          total_minutes?: number
          total_sessions?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          badges_earned?: string[] | null
          created_at?: string
          current_streak?: number
          id?: string
          last_practice_date?: string | null
          longest_streak?: number
          total_minutes?: number
          total_sessions?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mood_entries: {
        Row: {
          created_at: string
          family_profile_id: string | null
          id: string
          mood: string
          notes: string | null
          recorded_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          family_profile_id?: string | null
          id?: string
          mood: string
          notes?: string | null
          recorded_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          family_profile_id?: string | null
          id?: string
          mood?: string
          notes?: string | null
          recorded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mood_entries_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mood_insights: {
        Row: {
          confidence: number | null
          content: string
          created_at: string
          expires_at: string | null
          id: string
          insight_type: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          confidence?: number | null
          content: string
          created_at?: string
          expires_at?: string | null
          id?: string
          insight_type: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          confidence?: number | null
          content?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          insight_type?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birth_location: string | null
          birth_time: string | null
          birth_timezone: string | null
          blood_type: string | null
          created_at: string
          date_of_birth: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          full_name: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          height: number | null
          id: string
          language: Database["public"]["Enums"]["language_type"] | null
          updated_at: string
          user_id: string
          weight: number | null
        }
        Insert: {
          avatar_url?: string | null
          birth_location?: string | null
          birth_time?: string | null
          birth_timezone?: string | null
          blood_type?: string | null
          created_at?: string
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          height?: number | null
          id?: string
          language?: Database["public"]["Enums"]["language_type"] | null
          updated_at?: string
          user_id: string
          weight?: number | null
        }
        Update: {
          avatar_url?: string | null
          birth_location?: string | null
          birth_time?: string | null
          birth_timezone?: string | null
          blood_type?: string | null
          created_at?: string
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          height?: number | null
          id?: string
          language?: Database["public"]["Enums"]["language_type"] | null
          updated_at?: string
          user_id?: string
          weight?: number | null
        }
        Relationships: []
      }
      shared_achievements: {
        Row: {
          achievement_data: Json | null
          achievement_type: string
          created_at: string | null
          id: string
          user_id: string
          visibility: string | null
        }
        Insert: {
          achievement_data?: Json | null
          achievement_type: string
          created_at?: string | null
          id?: string
          user_id: string
          visibility?: string | null
        }
        Update: {
          achievement_data?: Json | null
          achievement_type?: string
          created_at?: string | null
          id?: string
          user_id?: string
          visibility?: string | null
        }
        Relationships: []
      }
      social_settings: {
        Row: {
          created_at: string | null
          display_name: string | null
          id: string
          share_achievements: boolean | null
          show_on_leaderboard: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          display_name?: string | null
          id?: string
          share_achievements?: boolean | null
          show_on_leaderboard?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          id?: string
          share_achievements?: boolean | null
          show_on_leaderboard?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      suggestion_followups: {
        Row: {
          completed: boolean
          created_at: string
          id: string
          response: string | null
          scheduled_for: string
          suggestion_id: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          id?: string
          response?: string | null
          scheduled_for: string
          suggestion_id: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          id?: string
          response?: string | null
          scheduled_for?: string
          suggestion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestion_followups_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: false
            referencedRelation: "wellness_suggestions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_connections: {
        Row: {
          created_at: string | null
          friend_id: string
          id: string
          status: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          friend_id: string
          id?: string
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          friend_id?: string
          id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_hd_profiles: {
        Row: {
          authority: string | null
          calculated_at: string | null
          created_at: string | null
          definition: string | null
          hd_type: string
          id: string
          profile: string | null
          raw_chart: Json | null
          strategy: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          authority?: string | null
          calculated_at?: string | null
          created_at?: string | null
          definition?: string | null
          hd_type: string
          id?: string
          profile?: string | null
          raw_chart?: Json | null
          strategy?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          authority?: string | null
          calculated_at?: string | null
          created_at?: string | null
          definition?: string | null
          hd_type?: string
          id?: string
          profile?: string | null
          raw_chart?: Json | null
          strategy?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          appointment_reminders: boolean | null
          biometric_auth_enabled: boolean | null
          created_at: string
          dark_mode: boolean | null
          data_sharing_consent: boolean | null
          goal_deadline_reminders: boolean | null
          goal_streak_notifications: boolean | null
          id: string
          medication_reminders: boolean | null
          mood_predictions_enabled: boolean | null
          notifications_enabled: boolean | null
          records_view_mode: string | null
          updated_at: string
          user_id: string
          weekly_email_digest: boolean | null
          weekly_summary_notification: boolean | null
          wellness_level: number | null
          wellness_points: number | null
        }
        Insert: {
          appointment_reminders?: boolean | null
          biometric_auth_enabled?: boolean | null
          created_at?: string
          dark_mode?: boolean | null
          data_sharing_consent?: boolean | null
          goal_deadline_reminders?: boolean | null
          goal_streak_notifications?: boolean | null
          id?: string
          medication_reminders?: boolean | null
          mood_predictions_enabled?: boolean | null
          notifications_enabled?: boolean | null
          records_view_mode?: string | null
          updated_at?: string
          user_id: string
          weekly_email_digest?: boolean | null
          weekly_summary_notification?: boolean | null
          wellness_level?: number | null
          wellness_points?: number | null
        }
        Update: {
          appointment_reminders?: boolean | null
          biometric_auth_enabled?: boolean | null
          created_at?: string
          dark_mode?: boolean | null
          data_sharing_consent?: boolean | null
          goal_deadline_reminders?: boolean | null
          goal_streak_notifications?: boolean | null
          id?: string
          medication_reminders?: boolean | null
          mood_predictions_enabled?: boolean | null
          notifications_enabled?: boolean | null
          records_view_mode?: string | null
          updated_at?: string
          user_id?: string
          weekly_email_digest?: boolean | null
          weekly_summary_notification?: boolean | null
          wellness_level?: number | null
          wellness_points?: number | null
        }
        Relationships: []
      }
      user_wellness_plans: {
        Row: {
          completed_at: string | null
          completed_days: number[] | null
          current_day: number | null
          id: string
          is_active: boolean | null
          plan_id: string
          started_at: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          completed_days?: number[] | null
          current_day?: number | null
          id?: string
          is_active?: boolean | null
          plan_id: string
          started_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completed_days?: number[] | null
          current_day?: number | null
          id?: string
          is_active?: boolean | null
          plan_id?: string
          started_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_wellness_plans_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "wellness_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      vaccinations: {
        Row: {
          administered_by: string | null
          administered_date: string
          batch_number: string | null
          created_at: string
          disease: string | null
          dose_number: number | null
          facility_name: string | null
          family_profile_id: string | null
          id: string
          next_dose_date: string | null
          notes: string | null
          user_id: string
          vaccine_name: string
        }
        Insert: {
          administered_by?: string | null
          administered_date: string
          batch_number?: string | null
          created_at?: string
          disease?: string | null
          dose_number?: number | null
          facility_name?: string | null
          family_profile_id?: string | null
          id?: string
          next_dose_date?: string | null
          notes?: string | null
          user_id: string
          vaccine_name: string
        }
        Update: {
          administered_by?: string | null
          administered_date?: string
          batch_number?: string | null
          created_at?: string
          disease?: string | null
          dose_number?: number | null
          facility_name?: string | null
          family_profile_id?: string | null
          id?: string
          next_dose_date?: string | null
          notes?: string | null
          user_id?: string
          vaccine_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vaccinations_family_profile_id_fkey"
            columns: ["family_profile_id"]
            isOneToOne: false
            referencedRelation: "family_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_conversations: {
        Row: {
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wellness_goals: {
        Row: {
          category: string
          created_at: string
          current_count: number
          end_date: string | null
          id: string
          is_completed: boolean
          period: string
          start_date: string
          target_count: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          current_count?: number
          end_date?: string | null
          id?: string
          is_completed?: boolean
          period?: string
          start_date?: string
          target_count?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          current_count?: number
          end_date?: string | null
          id?: string
          is_completed?: boolean
          period?: string
          start_date?: string
          target_count?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wellness_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          metadata: Json | null
          role: string
          user_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: Json | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "wellness_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_plan_days: {
        Row: {
          created_at: string | null
          day_number: number
          description: string | null
          id: string
          plan_id: string
          tasks: Json
          title: string
        }
        Insert: {
          created_at?: string | null
          day_number: number
          description?: string | null
          id?: string
          plan_id: string
          tasks: Json
          title: string
        }
        Update: {
          created_at?: string | null
          day_number?: number
          description?: string | null
          id?: string
          plan_id?: string
          tasks?: Json
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_plan_days_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "wellness_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_plan_progress: {
        Row: {
          completed_at: string | null
          day_number: number
          id: string
          notes: string | null
          task_index: number
          user_plan_id: string
        }
        Insert: {
          completed_at?: string | null
          day_number: number
          id?: string
          notes?: string | null
          task_index: number
          user_plan_id: string
        }
        Update: {
          completed_at?: string | null
          day_number?: number
          id?: string
          notes?: string | null
          task_index?: number
          user_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_plan_progress_user_plan_id_fkey"
            columns: ["user_plan_id"]
            isOneToOne: false
            referencedRelation: "user_wellness_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_plans: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          difficulty: string | null
          duration_days: number
          id: string
          image_url: string | null
          is_official: boolean | null
          title: string
        }
        Insert: {
          category: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          duration_days: number
          id?: string
          image_url?: string | null
          is_official?: boolean | null
          title: string
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          duration_days?: number
          id?: string
          image_url?: string | null
          is_official?: boolean | null
          title?: string
        }
        Relationships: []
      }
      wellness_suggestions: {
        Row: {
          accepted_at: string | null
          category: string
          completed_at: string | null
          conversation_id: string | null
          created_at: string
          decline_reason: string | null
          declined_at: string | null
          feedback_comment: string | null
          id: string
          rating: number | null
          status: string
          suggestion_text: string
          user_id: string
        }
        Insert: {
          accepted_at?: string | null
          category: string
          completed_at?: string | null
          conversation_id?: string | null
          created_at?: string
          decline_reason?: string | null
          declined_at?: string | null
          feedback_comment?: string | null
          id?: string
          rating?: number | null
          status?: string
          suggestion_text: string
          user_id: string
        }
        Update: {
          accepted_at?: string | null
          category?: string
          completed_at?: string | null
          conversation_id?: string | null
          created_at?: string
          decline_reason?: string | null
          declined_at?: string | null
          feedback_comment?: string | null
          id?: string
          rating?: number | null
          status?: string
          suggestion_text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_suggestions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "wellness_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      appointment_status: "scheduled" | "completed" | "cancelled" | "missed"
      gender_type: "male" | "female" | "other" | "prefer_not_to_say"
      interaction_severity: "mild" | "moderate" | "severe"
      language_type: "en" | "fr" | "ar" | "de" | "es" | "it" | "pt" | "zh"
      metric_type:
        | "weight"
        | "height"
        | "blood_pressure"
        | "blood_sugar"
        | "temperature"
        | "oxygen_saturation"
        | "heart_rate"
        | "bmi"
      record_type:
        | "prescription"
        | "lab_result"
        | "imaging"
        | "report"
        | "other"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      appointment_status: ["scheduled", "completed", "cancelled", "missed"],
      gender_type: ["male", "female", "other", "prefer_not_to_say"],
      interaction_severity: ["mild", "moderate", "severe"],
      language_type: ["en", "fr", "ar", "de", "es", "it", "pt", "zh"],
      metric_type: [
        "weight",
        "height",
        "blood_pressure",
        "blood_sugar",
        "temperature",
        "oxygen_saturation",
        "heart_rate",
        "bmi",
      ],
      record_type: ["prescription", "lab_result", "imaging", "report", "other"],
    },
  },
} as const
