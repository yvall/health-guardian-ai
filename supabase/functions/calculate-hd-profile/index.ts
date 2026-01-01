import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Human Design calculation based on birth data
// This is a simplified implementation - for production, consider using a specialized HD API
function calculateHumanDesign(birthDate: string, birthTime: string, birthLocation: string) {
  // Parse birth datetime
  const dateTime = new Date(`${birthDate}T${birthTime}`);
  const day = dateTime.getDate();
  const month = dateTime.getMonth() + 1;
  const hour = dateTime.getHours();
  const minute = dateTime.getMinutes();
  
  // Calculate personality sun gate (simplified - based on date in solar year)
  const dayOfYear = Math.floor((dateTime.getTime() - new Date(dateTime.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
  const personalitySunGate = ((dayOfYear * 64) / 365) % 64 + 1;
  
  // Determine Type based on defined centers (simplified algorithm)
  // In real HD, this requires precise planetary positions and gate activations
  const typeIndex = (day + month + hour) % 5;
  const types = ['Generator', 'Manifesting Generator', 'Projector', 'Manifestor', 'Reflector'];
  const hdType = types[typeIndex];
  
  // Determine Strategy based on Type
  const strategyMap: Record<string, string> = {
    'Generator': 'To Respond',
    'Manifesting Generator': 'To Respond',
    'Projector': 'Wait for Invitation',
    'Manifestor': 'Inform',
    'Reflector': 'Wait Lunar Cycle'
  };
  const strategy = strategyMap[hdType];
  
  // Determine Authority (simplified based on birth hour and type)
  let authority: string;
  if (hdType === 'Reflector') {
    authority = 'Lunar';
  } else if (hdType === 'Manifestor') {
    authority = hour < 12 ? 'Emotional' : 'Splenic';
  } else if (hdType === 'Projector') {
    const authIndex = (hour + minute) % 4;
    authority = ['Self-Projected', 'Mental', 'Splenic', 'Ego'][authIndex];
  } else {
    // Generator / MG
    authority = hour < 8 ? 'Sacral' : hour < 16 ? 'Emotional' : 'Splenic';
  }
  
  // Calculate Profile (simplified)
  const line1 = ((day + month) % 6) + 1;
  const line2 = ((hour + minute) % 6) + 1;
  const profile = `${line1}/${line2}`;
  
  // Calculate Definition (simplified)
  const defIndex = (day + hour) % 5;
  const definitions = ['Single', 'Split', 'Triple Split', 'Quadruple Split', 'None'];
  const definition = definitions[defIndex];
  
  return {
    hd_type: hdType,
    authority,
    profile,
    definition,
    strategy,
    raw_chart: {
      personality_sun_gate: Math.floor(personalitySunGate),
      birth_date: birthDate,
      birth_time: birthTime,
      birth_location: birthLocation,
      calculation_method: 'simplified_v1'
    }
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { birth_date, birth_time, birth_location, birth_timezone } = await req.json();

    if (!birth_date || !birth_time || !birth_location) {
      return new Response(JSON.stringify({ error: 'Missing required birth data' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`Calculating HD profile for user ${user.id}`);
    console.log(`Birth data: ${birth_date} ${birth_time} at ${birth_location}`);

    // Calculate Human Design profile
    const hdData = calculateHumanDesign(birth_date, birth_time, birth_location);

    // Update profile with birth details
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        birth_time,
        birth_location,
        birth_timezone: birth_timezone || 'UTC'
      })
      .eq('user_id', user.id);

    if (profileError) {
      console.error('Error updating profile:', profileError);
    }

    // Upsert HD profile
    const { data, error } = await supabase
      .from('user_hd_profiles')
      .upsert({
        user_id: user.id,
        ...hdData,
        calculated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving HD profile:', error);
      return new Response(JSON.stringify({ error: 'Failed to save profile' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`HD profile calculated: Type=${hdData.hd_type}, Authority=${hdData.authority}`);

    return new Response(JSON.stringify({ 
      success: true, 
      profile: data 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error in calculate-hd-profile:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
