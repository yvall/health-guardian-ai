import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@4.0.0";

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

// Send notification email to admin
async function sendAdminNotification(
  resend: Resend,
  userId: string,
  hdData: Record<string, unknown>,
  birthData: { birth_date: string; birth_time: string; birth_location: string; birth_timezone: string }
) {
  const emailHtml = `
    <h2>New Human Design Profile Calculated</h2>
    <p><strong>User ID:</strong> ${userId}</p>
    <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
    
    <h3>Birth Data</h3>
    <ul>
      <li><strong>Date:</strong> ${birthData.birth_date}</li>
      <li><strong>Time:</strong> ${birthData.birth_time}</li>
      <li><strong>Location:</strong> ${birthData.birth_location}</li>
      <li><strong>Timezone:</strong> ${birthData.birth_timezone}</li>
    </ul>
    
    <h3>Calculated Results</h3>
    <ul>
      <li><strong>Type:</strong> ${hdData.hd_type}</li>
      <li><strong>Authority:</strong> ${hdData.authority}</li>
      <li><strong>Profile:</strong> ${hdData.profile}</li>
      <li><strong>Definition:</strong> ${hdData.definition}</li>
      <li><strong>Strategy:</strong> ${hdData.strategy}</li>
    </ul>
    
    <h3>Raw Chart Data</h3>
    <pre>${JSON.stringify(hdData.raw_chart, null, 2)}</pre>
    
    <hr>
    <p style="color: #666; font-size: 12px;">
      This is an automated notification for admin verification purposes.
      Calculation method: simplified_v1
    </p>
  `;

  try {
    const adminEmail = Deno.env.get('ADMIN_NOTIFICATION_EMAIL');
    if (!adminEmail) {
      console.warn("ADMIN_NOTIFICATION_EMAIL not configured - skipping admin email");
      return null;
    }
    
    const result = await resend.emails.send({
      from: "HD Notifications <onboarding@resend.dev>",
      to: [adminEmail],
      subject: `[HD Calc] New profile: ${hdData.hd_type} - ${hdData.profile}`,
      html: emailHtml,
    });
    console.log("Admin notification email sent:", result);
    return result;
  } catch (error) {
    console.error("Failed to send admin notification email:", error);
    // Don't throw - email failure shouldn't block HD calculation
    return null;
  }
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

    // Validate required fields
    if (!birth_date) {
      return new Response(JSON.stringify({ error: 'Birth date is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    
    if (!birth_time) {
      return new Response(JSON.stringify({ error: 'Birth time is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    
    // Validate birth location - must be at least 2 characters and contain actual location info
    if (!birth_location || typeof birth_location !== 'string' || birth_location.trim().length < 2) {
      return new Response(JSON.stringify({ error: 'Valid birth location is required (city, country)' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const cleanedBirthLocation = birth_location.trim();

    // ========================================
    // ADMIN LOG: HD Calculation Request
    // ========================================
    console.log("========================================");
    console.log("[HD-CALC] NEW CALCULATION REQUEST");
    console.log("========================================");
    console.log(`[HD-CALC] User ID: ${user.id}`);
    console.log(`[HD-CALC] User Email: ${user.email}`);
    console.log(`[HD-CALC] Timestamp: ${new Date().toISOString()}`);
    console.log("[HD-CALC] Birth Data:");
    console.log(`  - Date: ${birth_date}`);
    console.log(`  - Time: ${birth_time}`);
    console.log(`  - Location: ${cleanedBirthLocation}`);
    console.log(`  - Timezone: ${birth_timezone || 'UTC'}`);
    console.log("----------------------------------------");

    // Calculate Human Design profile
    const hdData = calculateHumanDesign(birth_date, birth_time, cleanedBirthLocation);

    // ========================================
    // ADMIN LOG: Calculation Results
    // ========================================
    console.log("[HD-CALC] CALCULATION RESULTS:");
    console.log(`  - Type: ${hdData.hd_type}`);
    console.log(`  - Authority: ${hdData.authority}`);
    console.log(`  - Profile: ${hdData.profile}`);
    console.log(`  - Definition: ${hdData.definition}`);
    console.log(`  - Strategy: ${hdData.strategy}`);
    console.log(`  - Personality Sun Gate: ${hdData.raw_chart.personality_sun_gate}`);
    console.log("========================================");

    // Update profile with birth details
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        birth_time,
        birth_location: cleanedBirthLocation,
        birth_timezone: birth_timezone || 'UTC'
      })
      .eq('user_id', user.id);

    if (profileError) {
      console.error('[HD-CALC] Error updating profile:', profileError);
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
      console.error('[HD-CALC] Error saving HD profile:', error);
      return new Response(JSON.stringify({ error: 'Failed to save profile' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`[HD-CALC] Profile saved successfully for user ${user.id}`);

    // Send admin notification email
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (resendApiKey) {
      const resend = new Resend(resendApiKey);
      await sendAdminNotification(resend, user.id, hdData, {
        birth_date,
        birth_time,
        birth_location: cleanedBirthLocation,
        birth_timezone: birth_timezone || 'UTC'
      });
      console.log("[HD-CALC] Admin notification email dispatched");
    } else {
      console.warn("[HD-CALC] RESEND_API_KEY not configured - skipping admin email");
    }

    console.log("========================================");
    console.log("[HD-CALC] REQUEST COMPLETED SUCCESSFULLY");
    console.log("========================================");

    return new Response(JSON.stringify({ 
      success: true, 
      profile: data 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('[HD-CALC] Unexpected error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
