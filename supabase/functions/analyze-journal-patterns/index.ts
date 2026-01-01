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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const userClient = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Fetch journals, mood entries, and HD profile
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [journalsRes, moodsRes, hdProfileRes] = await Promise.all([
      supabase.from('journals').select('*').eq('user_id', user.id)
        .is('deleted_at', null).gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: false }),
      supabase.from('mood_entries').select('*').eq('user_id', user.id)
        .gte('recorded_at', thirtyDaysAgo.toISOString())
        .order('recorded_at', { ascending: false }),
      supabase.from('user_hd_profiles').select('*').eq('user_id', user.id).maybeSingle()
    ]);

    const journals = journalsRes.data || [];
    const moods = moodsRes.data || [];
    const hdProfile = hdProfileRes.data;

    if (journals.length < 3 && moods.length < 3) {
      return new Response(JSON.stringify({ 
        error: 'Not enough data',
        message: 'Need at least 3 journal entries or mood records for analysis'
      }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Prepare data for AI analysis
    const analysisData = {
      journals: journals.slice(0, 20).map(j => ({
        date: j.created_at, title: j.title, content: j.content.slice(0, 500), mood: j.mood
      })),
      moods: moods.slice(0, 30).map(m => ({
        date: m.recorded_at, mood: m.mood, notes: m.notes?.slice(0, 200)
      }))
    };

    // Build personalization context if HD profile exists
    let personalizationContext = '';
    if (hdProfile) {
      const typeDescriptions: Record<string, string> = {
        'Generator': 'sustained work energy, thrives when responding to life rather than initiating, needs satisfaction from activities',
        'Manifesting Generator': 'multi-passionate energy, thrives when responding then taking quick action, needs variety and efficiency',
        'Projector': 'focused guiding energy, thrives when recognized and invited, needs significant rest and downtime',
        'Manifestor': 'initiating impact energy, thrives when informing others before acting, independent nature',
        'Reflector': 'reflective sampling energy, deeply influenced by environment and others, benefits from waiting periods'
      };
      
      const authorityDescriptions: Record<string, string> = {
        'Emotional': 'benefits from sleeping on decisions, clarity comes with time, avoid impulsive choices',
        'Sacral': 'can trust gut responses, in-the-moment knowing, responds with energy or not',
        'Splenic': 'immediate instinctual knowing, trust first impressions, body-based awareness',
        'Ego': 'willpower-driven, needs to honor commitments to self, heart-centered decisions',
        'Self-Projected': 'finds clarity through talking things out, needs to hear own voice',
        'Mental': 'benefits from discussing with trusted others, environmental awareness',
        'Lunar': 'major decisions benefit from a full waiting period, deeply influenced by cycles',
        'None': 'open to multiple inputs, flexible decision-making approach'
      };

      personalizationContext = `
PERSONALIZATION CONTEXT (apply subtly, NEVER mention these terms or concepts to user):
- Energy pattern: ${typeDescriptions[hdProfile.hd_type] || hdProfile.hd_type}
- Decision style: ${authorityDescriptions[hdProfile.authority || ''] || 'varied approach'}
- Growth approach: ${hdProfile.profile || 'adaptive'} pattern

Apply this understanding when:
- Identifying triggers (consider their energy style and what drains vs. energizes them)
- Recognizing patterns (align with their natural rhythm and decision style)
- Making predictions (account for their sustainable energy patterns)
- Framing insights (use language that resonates with their approach)

CRITICAL: Use everyday wellness language only. Never use esoteric, astrological, or specialized terminology.
`;
    }

    const prompt = `Analyze this mental wellness data and provide insights in JSON format:

${JSON.stringify(analysisData, null, 2)}

Return a JSON object with:
1. "triggers": Array of {trigger: string, mood_impact: "positive"|"negative", frequency: "high"|"medium"|"low"}
2. "patterns": Array of {pattern: string, description: string}
3. "prediction": {mood: string, confidence: number 0-1, reasoning: string}

Focus on actionable insights. Be concise but helpful.`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: `You are a mental wellness analyst. Provide supportive, actionable insights. Always respond with valid JSON only.${personalizationContext}` },
          { role: 'user', content: prompt }
        ],
      }),
    });

    if (!aiResponse.ok) {
      console.error('AI API error:', await aiResponse.text());
      throw new Error('Failed to analyze patterns');
    }

    const aiData = await aiResponse.json();
    let insights;
    try {
      const content = aiData.choices[0].message.content;
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/\{[\s\S]*\}/);
      insights = JSON.parse(jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content);
    } catch (e) {
      console.error('Failed to parse AI response:', aiData.choices[0]?.message?.content);
      throw new Error('Failed to parse analysis');
    }

    // Save insights to database
    const insightsToSave = [];
    
    for (const trigger of (insights.triggers || []).slice(0, 5)) {
      insightsToSave.push({
        user_id: user.id, insight_type: 'trigger', content: trigger.trigger,
        metadata: { mood_impact: trigger.mood_impact, frequency: trigger.frequency }
      });
    }
    
    for (const pattern of (insights.patterns || []).slice(0, 3)) {
      insightsToSave.push({
        user_id: user.id, insight_type: 'pattern', content: pattern.pattern,
        metadata: { description: pattern.description }
      });
    }

    if (insights.prediction) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      insightsToSave.push({
        user_id: user.id, insight_type: 'prediction', content: insights.prediction.mood,
        confidence: insights.prediction.confidence,
        metadata: { reasoning: insights.prediction.reasoning },
        expires_at: tomorrow.toISOString()
      });
    }

    // Clear old insights and save new ones
    await supabase.from('mood_insights').delete().eq('user_id', user.id);
    if (insightsToSave.length > 0) {
      await supabase.from('mood_insights').insert(insightsToSave);
    }

    return new Response(JSON.stringify({ success: true, insights }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
