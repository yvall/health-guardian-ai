import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting cleanup of expired journals...');

    // Calculate the date 90 days ago
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const cutoffDate = ninetyDaysAgo.toISOString();

    console.log(`Cutoff date: ${cutoffDate}`);

    // Get expired journals
    const { data: expiredJournals, error: fetchError } = await supabase
      .from('journals')
      .select('id, title')
      .not('deleted_at', 'is', null)
      .lt('deleted_at', cutoffDate);

    if (fetchError) {
      console.error('Error fetching expired journals:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${expiredJournals?.length || 0} expired journals to delete`);

    if (!expiredJournals || expiredJournals.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No expired journals to clean up', deleted: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Permanently delete the journals
    const journalIds = expiredJournals.map(j => j.id);
    const { error: deleteError } = await supabase
      .from('journals')
      .delete()
      .in('id', journalIds);

    if (deleteError) {
      console.error('Error deleting journals:', deleteError);
      throw deleteError;
    }

    console.log(`Successfully deleted ${journalIds.length} expired journals`);

    return new Response(
      JSON.stringify({ 
        message: 'Cleanup completed successfully', 
        deleted: journalIds.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Cleanup error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
