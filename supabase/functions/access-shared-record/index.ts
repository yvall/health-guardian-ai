import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Missing share token" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with service role for bypassing RLS
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find the share record
    const { data: share, error: shareError } = await supabase
      .from("medical_record_shares")
      .select("*")
      .eq("share_token", token)
      .maybeSingle();

    if (shareError) {
      console.error("Error fetching share:", shareError);
      return new Response(
        JSON.stringify({ error: "Failed to validate share link" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!share) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired share link" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if revoked
    if (share.is_revoked) {
      return new Response(
        JSON.stringify({ error: "This share link has been revoked" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check expiration
    if (new Date(share.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: "This share link has expired" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check access count limit
    if (share.max_accesses !== null && share.access_count >= share.max_accesses) {
      return new Response(
        JSON.stringify({ error: "This share link has reached its access limit" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch the medical record
    const { data: record, error: recordError } = await supabase
      .from("medical_records")
      .select("id, title, record_type, record_date, description, doctor_name, facility_name, file_url, category, tags")
      .eq("id", share.record_id)
      .maybeSingle();

    if (recordError || !record) {
      console.error("Error fetching record:", recordError);
      return new Response(
        JSON.stringify({ error: "Medical record not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate signed URL if file exists
    let signedFileUrl = null;
    if (record.file_url) {
      const { data: signedData, error: signedError } = await supabase.storage
        .from("medical-records")
        .createSignedUrl(record.file_url, 3600); // 1 hour validity

      if (!signedError && signedData) {
        signedFileUrl = signedData.signedUrl;
      }
    }

    // Update access count and last accessed time
    await supabase
      .from("medical_record_shares")
      .update({
        access_count: share.access_count + 1,
        last_accessed_at: new Date().toISOString(),
      })
      .eq("id", share.id);

    console.log(`Share token ${token} accessed successfully. Access count: ${share.access_count + 1}`);

    return new Response(
      JSON.stringify({
        record: {
          ...record,
          signed_file_url: signedFileUrl,
        },
        share_info: {
          recipient_name: share.recipient_name,
          expires_at: share.expires_at,
          access_count: share.access_count + 1,
          max_accesses: share.max_accesses,
        },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in access-shared-record:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
