import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    if (!lovableApiKey) {
      console.error('LOVABLE_API_KEY is not configured');
      return new Response(JSON.stringify({ error: 'AI service not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { periodStart, periodEnd } = await req.json();

    // Fetch journals within the period
    const { data: journals, error: journalsError } = await supabase
      .from('journals')
      .select('title, content, mood, created_at')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .gte('created_at', periodStart)
      .lte('created_at', periodEnd)
      .order('created_at', { ascending: true });

    if (journalsError) {
      console.error('Error fetching journals:', journalsError);
      return new Response(JSON.stringify({ error: 'Failed to fetch journals' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!journals || journals.length === 0) {
      return new Response(JSON.stringify({ error: 'No journals found in this period', noJournals: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Prepare journal entries for AI
    const journalTexts = journals.map((j, i) => 
      `Entry ${i + 1} (${new Date(j.created_at).toLocaleDateString()})${j.mood ? ` - Mood: ${j.mood}` : ''}:\nTitle: ${j.title}\n${j.content}`
    ).join('\n\n---\n\n');

    const systemPrompt = `You are a compassionate mental wellness assistant. Analyze the following journal entries and provide a thoughtful summary that:
1. Identifies key themes and patterns in the user's thoughts and feelings
2. Highlights positive moments and achievements
3. Notes any recurring concerns or challenges
4. Offers gentle, encouraging insights
5. Suggests areas for reflection or self-care

Keep the summary warm, supportive, and constructive. Format it in clear sections with headers.`;

    const userPrompt = `Please summarize these ${journals.length} journal entries from ${new Date(periodStart).toLocaleDateString()} to ${new Date(periodEnd).toLocaleDateString()}:\n\n${journalTexts}`;

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please add credits to continue.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      console.error('AI API error:', aiResponse.status);
      return new Response(JSON.stringify({ error: 'Failed to generate summary' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiData = await aiResponse.json();
    const summaryContent = aiData.choices?.[0]?.message?.content;

    if (!summaryContent) {
      return new Response(JSON.stringify({ error: 'No summary generated' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Save the summary
    const { data: summary, error: saveError } = await supabase
      .from('journal_summaries')
      .insert({
        user_id: user.id,
        content: summaryContent,
        period_start: periodStart.split('T')[0],
        period_end: periodEnd.split('T')[0],
        journal_count: journals.length,
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving summary:', saveError);
      return new Response(JSON.stringify({ error: 'Failed to save summary' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Update last_summary_date in settings
    await supabase
      .from('journal_summary_settings')
      .upsert({
        user_id: user.id,
        last_summary_date: new Date().toISOString(),
      }, { onConflict: 'user_id' });

    console.log('Summary generated successfully for user:', user.id);

    return new Response(JSON.stringify({ summary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-journal-summary:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
