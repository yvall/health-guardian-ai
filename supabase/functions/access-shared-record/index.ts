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

    // Determine which records to fetch - support both single and bundle
    const recordIds: string[] = share.record_ids && share.record_ids.length > 0 
      ? share.record_ids 
      : [share.record_id];

    // Fetch all medical records
    const { data: records, error: recordError } = await supabase
      .from("medical_records")
      .select("id, title, record_type, record_date, description, doctor_name, facility_name, file_url, category, tags")
      .in("id", recordIds);

    if (recordError || !records || records.length === 0) {
      console.error("Error fetching records:", recordError);
      return new Response(
        JSON.stringify({ error: "Medical record(s) not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate signed URLs for all files
    const recordsWithSignedUrls = await Promise.all(
      records.map(async (record) => {
        let signedFileUrl = null;
        if (record.file_url) {
          const { data: signedData, error: signedError } = await supabase.storage
            .from("medical-records")
            .createSignedUrl(record.file_url, 3600); // 1 hour validity

          if (!signedError && signedData) {
            signedFileUrl = signedData.signedUrl;
          }
        }
        return {
          ...record,
          signed_file_url: signedFileUrl,
        };
      })
    );

    // Check if this is the first access and send notification
    const isFirstAccess = share.access_count === 0;
    if (isFirstAccess && share.owner_email) {
      console.log("First access detected, sending notification to owner:", share.owner_email);
      
      try {
        // Call the notification edge function
        const notificationResponse = await fetch(
          `${supabaseUrl}/functions/v1/send-share-notification`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify({
              type: "first_access",
              recipientEmail: share.recipient_email || "",
              recipientName: share.recipient_name || "Someone",
              shareUrl: "",
              recordTitles: records.map(r => r.title),
              ownerEmail: share.owner_email,
            }),
          }
        );

        if (!notificationResponse.ok) {
          console.error("Failed to send first access notification:", await notificationResponse.text());
        } else {
          console.log("First access notification sent successfully");
        }
      } catch (notifError) {
        console.error("Error sending first access notification:", notifError);
        // Don't fail the request if notification fails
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

    // Return response - support both single record (backward compat) and bundle
    const isBundle = recordsWithSignedUrls.length > 1;
    
    return new Response(
      JSON.stringify({
        // For backward compatibility
        record: recordsWithSignedUrls[0],
        // New: array of all records for bundles
        records: recordsWithSignedUrls,
        is_bundle: isBundle,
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
