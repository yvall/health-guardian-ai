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

    console.log('Starting cleanup of expired medical records...');

    // Calculate the date 90 days ago
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const cutoffDate = ninetyDaysAgo.toISOString();

    console.log(`Cutoff date: ${cutoffDate}`);

    // Get expired records with file URLs
    const { data: expiredRecords, error: fetchError } = await supabase
      .from('medical_records')
      .select('id, file_url')
      .not('deleted_at', 'is', null)
      .lt('deleted_at', cutoffDate);

    if (fetchError) {
      console.error('Error fetching expired records:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${expiredRecords?.length || 0} expired records to delete`);

    if (!expiredRecords || expiredRecords.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No expired records to clean up', deleted: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete files from storage
    const filesToDelete: string[] = [];
    for (const record of expiredRecords) {
      if (record.file_url) {
        // Extract the file path from the URL
        const path = record.file_url.replace(/^.*\/medical-records\//, '');
        filesToDelete.push(path);
      }
    }

    if (filesToDelete.length > 0) {
      console.log(`Deleting ${filesToDelete.length} files from storage...`);
      const { error: storageError } = await supabase.storage
        .from('medical-records')
        .remove(filesToDelete);

      if (storageError) {
        console.error('Error deleting files from storage:', storageError);
        // Continue with record deletion even if file deletion fails
      } else {
        console.log('Files deleted successfully');
      }
    }

    // Permanently delete the records
    const recordIds = expiredRecords.map(r => r.id);
    const { error: deleteError } = await supabase
      .from('medical_records')
      .delete()
      .in('id', recordIds);

    if (deleteError) {
      console.error('Error deleting records:', deleteError);
      throw deleteError;
    }

    console.log(`Successfully deleted ${recordIds.length} expired records`);

    return new Response(
      JSON.stringify({ 
        message: 'Cleanup completed successfully', 
        deleted: recordIds.length,
        filesDeleted: filesToDelete.length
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
