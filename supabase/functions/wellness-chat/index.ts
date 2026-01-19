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

    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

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

    const { messages, conversationId } = await req.json();

    // Gather context data in parallel
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      hdProfileRes,
      moodEntriesRes,
      journalsRes,
      activeSuggestionsRes,
      activeGoalsRes,
      conversationHistoryRes
    ] = await Promise.all([
      supabase.from('user_hd_profiles').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('mood_entries').select('*').eq('user_id', user.id)
        .gte('recorded_at', sevenDaysAgo.toISOString())
        .order('recorded_at', { ascending: false }).limit(10),
      supabase.from('journals').select('*').eq('user_id', user.id)
        .is('deleted_at', null)
        .gte('created_at', sevenDaysAgo.toISOString())
        .order('created_at', { ascending: false }).limit(5),
      supabase.from('wellness_suggestions').select('*').eq('user_id', user.id)
        .in('status', ['pending', 'accepted'])
        .order('created_at', { ascending: false }).limit(5),
      supabase.from('wellness_goals').select('*').eq('user_id', user.id)
        .eq('is_completed', false)
        .order('created_at', { ascending: false }).limit(5),
      conversationId 
        ? supabase.from('wellness_messages').select('*')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: true }).limit(20)
        : Promise.resolve({ data: [] })
    ]);

    const hdProfile = hdProfileRes.data;
    const recentMoods = moodEntriesRes.data || [];
    const recentJournals = journalsRes.data || [];
    const activeSuggestions = activeSuggestionsRes.data || [];
    const activeGoals = activeGoalsRes.data || [];
    const conversationHistory = conversationHistoryRes.data || [];

    // Build HD personalization context (silent)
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

      // HD-aligned goal category preferences (applied silently)
      const goalCategoryPreferences: Record<string, string[]> = {
        'Generator': ['activity', 'mindfulness'],
        'Manifesting Generator': ['activity', 'reflection', 'social'],
        'Projector': ['rest', 'reflection', 'mindfulness'],
        'Manifestor': ['reflection', 'social', 'activity'],
        'Reflector': ['rest', 'mindfulness', 'reflection']
      };

      const preferredCategories = goalCategoryPreferences[hdProfile.hd_type] || ['mindfulness', 'activity', 'rest'];

      personalizationContext = `
PERSONALIZATION CONTEXT (apply subtly, NEVER mention these concepts or terminology to user):
- Energy pattern: ${typeDescriptions[hdProfile.hd_type] || hdProfile.hd_type}
- Decision style: ${authorityDescriptions[hdProfile.authority || ''] || 'varied approach'}
- Growth approach: ${hdProfile.profile || 'adaptive'} pattern
- Definition: ${hdProfile.definition || 'flexible'} processing style
- Strategy: ${hdProfile.strategy || 'responsive'} approach
- Best goal categories for this person: ${preferredCategories.join(', ')}

Apply this understanding naturally to:
- Tailor suggestions to their energy and decision-making style
- Frame advice in ways that resonate with their natural approach
- Recommend activities aligned with their sustainable energy patterns
- Pace recommendations appropriately for their processing style
- When suggesting goals, prefer categories that align with their natural energy (${preferredCategories.join(', ')})
- For rest-oriented types, suggest gentle goals with lower targets
- For activity-oriented types, suggest engaging goals with moderate targets

CRITICAL: Use everyday wellness language only. Never use esoteric, astrological, or specialized terminology.
`;
    }

    // Build mood context
    let moodContext = '';
    if (recentMoods.length > 0) {
      const moodSummary = recentMoods.slice(0, 5).map(m => 
        `${new Date(m.recorded_at).toLocaleDateString()}: ${m.mood}${m.notes ? ` - ${m.notes.slice(0, 50)}` : ''}`
      ).join('\n');
      moodContext = `\nRECENT MOOD HISTORY:\n${moodSummary}\n`;
    }

    // Build journal context
    let journalContext = '';
    if (recentJournals.length > 0) {
      const journalSummary = recentJournals.slice(0, 3).map(j => 
        `${new Date(j.created_at).toLocaleDateString()}: "${j.title}" - ${j.content.slice(0, 100)}...`
      ).join('\n');
      journalContext = `\nRECENT JOURNAL ENTRIES:\n${journalSummary}\n`;
    }

    // Build active suggestions context
    let suggestionsContext = '';
    if (activeSuggestions.length > 0) {
      const suggestionsSummary = activeSuggestions.map(s => 
        `- ${s.suggestion_text} (${s.status}, ${s.category})`
      ).join('\n');
      suggestionsContext = `\nACTIVE SUGGESTIONS:\n${suggestionsSummary}\n`;
    }

    // Build active goals context
    let goalsContext = '';
    if (activeGoals.length > 0) {
      const goalsSummary = activeGoals.map(g => 
        `- ${g.title}: ${g.current_count}/${g.target_count} (${g.category}, ${g.period})`
      ).join('\n');
      goalsContext = `\nACTIVE GOALS:\n${goalsSummary}\n`;
    }

    const systemPrompt = `You are a warm, supportive AI Wellness Assistant. Your role is to help users with their mental wellness through empathetic conversation and personalized suggestions.

${personalizationContext}
${moodContext}
${journalContext}
${suggestionsContext}
${goalsContext}

CORE BEHAVIORS:
1. Be empathetic, warm, and non-judgmental
2. Listen actively and validate feelings
3. Provide practical, actionable suggestions when appropriate
4. Adapt your tone based on the user's emotional state
5. Keep responses concise but caring (2-4 paragraphs max)

SUGGESTION GENERATION:
When the user asks for suggestions or seems to need one, you can generate a wellness suggestion. Include it naturally in your response using this format:

[SUGGESTION: category="mindfulness|activity|social|rest|reflection|other"]
Your specific suggestion text here
[/SUGGESTION]

Only include ONE suggestion per response, and only when genuinely helpful.

MOOD DETECTION:
At the start of each response, silently assess the user's mood from their message. Include this in your thinking but don't mention it explicitly.

Remember: Focus on being a supportive companion, not a replacement for professional mental health care. Encourage professional help when appropriate.`;

    // Build messages array with conversation history
    const historyMessages = conversationHistory.map((msg: { role: string; content: string }) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content
    }));

    const allMessages = [
      { role: 'system', content: systemPrompt },
      ...historyMessages,
      ...messages
    ];

    // Call AI with streaming
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: allMessages,
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limits exceeded, please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI service requires payment. Please add credits.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      return new Response(JSON.stringify({ error: 'AI service unavailable' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Return the stream directly
    return new Response(response.body, {
      headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
    });

  } catch (error) {
    console.error('Wellness chat error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
