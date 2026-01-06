import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { token } = await req.json();

    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Token is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find the emergency share by token
    const { data: share, error: shareError } = await supabase
      .from('emergency_shares')
      .select('user_id')
      .eq('share_token', token)
      .single();

    if (shareError || !share) {
      console.error('Share lookup error:', shareError);
      return new Response(
        JSON.stringify({ error: 'Invalid or expired link' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = share.user_id;

    // Fetch profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, date_of_birth, gender, height, weight, blood_type, emergency_contact_name, emergency_contact_phone')
      .eq('user_id', userId)
      .single();

    // Fetch allergies
    const { data: allergies } = await supabase
      .from('allergies')
      .select('allergen, severity, reaction')
      .eq('user_id', userId);

    // Fetch active medications
    const { data: medications } = await supabase
      .from('medications')
      .select('name, dosage, frequency')
      .eq('user_id', userId)
      .eq('is_active', true);

    const emergencyInfo = {
      name: profile?.full_name || 'Not set',
      dateOfBirth: profile?.date_of_birth || null,
      gender: profile?.gender || null,
      height: profile?.height || null,
      weight: profile?.weight || null,
      bloodType: profile?.blood_type || null,
      emergencyContact: {
        name: profile?.emergency_contact_name || null,
        phone: profile?.emergency_contact_phone || null,
      },
      allergies: allergies?.map(a => ({
        allergen: a.allergen,
        severity: a.severity,
        reaction: a.reaction,
      })) || [],
      medications: medications?.map(m => ({
        name: m.name,
        dosage: m.dosage,
        frequency: m.frequency,
      })) || [],
    };

    console.log(`Emergency info retrieved for user: ${userId}`);

    return new Response(
      JSON.stringify(emergencyInfo),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
