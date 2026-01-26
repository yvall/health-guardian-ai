import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { recordId } = await req.json();

    if (!recordId) {
      return new Response(
        JSON.stringify({ error: "Record ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authorization required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // Get user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      console.error("User auth error:", userError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the medical record
    const { data: record, error: recordError } = await supabaseClient
      .from("medical_records")
      .select("*")
      .eq("id", recordId)
      .eq("user_id", user.id)
      .single();

    if (recordError || !record) {
      console.error("Record fetch error:", recordError);
      return new Response(
        JSON.stringify({ error: "Record not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user's medications linked to this record or active medications
    const { data: medications, error: medError } = await supabaseClient
      .from("medications")
      .select("*")
      .eq("user_id", user.id)
      .or(`medical_record_id.eq.${recordId},is_active.eq.true`);

    if (medError) {
      console.error("Medications fetch error:", medError);
    }

    // Get user profile for context
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (profileError) {
      console.error("Profile fetch error:", profileError);
    }

    // Get recent health metrics
    const { data: healthMetrics, error: metricsError } = await supabaseClient
      .from("health_metrics")
      .select("*")
      .eq("user_id", user.id)
      .order("measured_at", { ascending: false })
      .limit(10);

    if (metricsError) {
      console.error("Health metrics fetch error:", metricsError);
    }

    // Get user's allergies
    const { data: allergies, error: allergiesError } = await supabaseClient
      .from("allergies")
      .select("*")
      .eq("user_id", user.id);

    if (allergiesError) {
      console.error("Allergies fetch error:", allergiesError);
    }

    // Build context for AI
    const medicationsList = medications?.map(m => 
      `- ${m.name}${m.dosage ? ` (${m.dosage})` : ""}${m.frequency ? `, ${m.frequency}` : ""}`
    ).join("\n") || "No medications on record";

    const healthContext = healthMetrics?.map(m => 
      `- ${m.metric_type}: ${m.value}${m.secondary_value ? `/${m.secondary_value}` : ""} ${m.unit || ""} (${new Date(m.measured_at).toLocaleDateString()})`
    ).join("\n") || "No recent health metrics";

    const allergiesList = allergies?.map(a => 
      `- ${a.allergen}${a.severity ? ` (${a.severity})` : ""}${a.reaction ? `: ${a.reaction}` : ""}`
    ).join("\n") || "No known allergies";

    const patientContext = profile ? 
      `Patient age: ${profile.date_of_birth ? Math.floor((Date.now() - new Date(profile.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : "Unknown"}, Gender: ${profile.gender || "Not specified"}` :
      "Patient demographics: Not available";

    const prompt = `You are a medical AI assistant providing educational health insights. Based on the following medical record and patient context, provide a recovery prediction analysis.

IMPORTANT DISCLAIMER: This is for educational purposes only and should not replace professional medical advice. Always consult with healthcare professionals for medical decisions.

Medical Record:
- Title: ${record.title}
- Description: ${record.description || "Not provided"}
- Type: ${record.record_type}
- Category: ${record.category || "General"}
- Date: ${record.record_date || "Not specified"}
- Doctor: ${record.doctor_name || "Not specified"}

Current Medications:
${medicationsList}

Known Allergies:
${allergiesList}

Recent Health Metrics:
${healthContext}

${patientContext}

Please provide:
1. **Recovery Outlook** (1-5 scale with explanation)
2. **Key Factors Affecting Recovery**
3. **Positive Indicators**
4. **Areas of Concern** (if any, including any allergy-related considerations with current treatments)
5. **General Recommendations**
6. **Expected Timeline** (general estimate based on typical cases)

Format your response in a clear, empathetic, and supportive manner. Be realistic but encouraging.`;

    console.log("Calling AI for recovery prediction...");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { 
            role: "system", 
            content: "You are a supportive medical AI assistant providing educational health insights. Always include appropriate disclaimers and encourage consulting healthcare professionals." 
          },
          { role: "user", content: prompt }
        ],
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await aiResponse.text();
      console.error("AI API error:", aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const prediction = aiData.choices?.[0]?.message?.content;

    if (!prediction) {
      throw new Error("No prediction generated");
    }

    console.log("Recovery prediction generated successfully");

    return new Response(
      JSON.stringify({ 
        prediction,
        recordTitle: record.title,
        generatedAt: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in predict-recovery:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Failed to generate prediction" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
