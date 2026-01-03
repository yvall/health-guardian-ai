import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting weekly wellness digest job...");

    // Get all users with email digest enabled
    const { data: usersWithDigest, error: usersError } = await supabase
      .from("user_settings")
      .select("user_id, weekly_email_digest")
      .eq("weekly_email_digest", true);

    if (usersError) throw usersError;

    console.log(`Found ${usersWithDigest?.length || 0} users with digest enabled`);

    const results = [];
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    for (const userSetting of usersWithDigest || []) {
      try {
        const { data: { user } } = await supabase.auth.admin.getUserById(userSetting.user_id);
        if (!user?.email) continue;

        const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", userSetting.user_id).maybeSingle();
        const userName = profile?.full_name || "there";

        const { data: suggestions } = await supabase.from("wellness_suggestions").select("id, status, rating").eq("user_id", userSetting.user_id).gte("created_at", oneWeekAgo.toISOString());

        const completed = suggestions?.filter(s => s.status === "completed").length || 0;
        const total = suggestions?.length || 0;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        const { data: gamificationData } = await supabase.from("user_settings").select("wellness_points, wellness_level").eq("user_id", userSetting.user_id).maybeSingle();

        const emailHtml = `
<html><body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #6366f1, #a855f7); color: white; padding: 30px; border-radius: 12px; text-align: center;">
    <h1>🌟 Weekly Wellness Digest</h1>
    <p>Hi ${userName}!</p>
  </div>
  <div style="padding: 20px; text-align: center;">
    <h2>${completed} suggestions completed (${completionRate}%)</h2>
    <p>Level ${gamificationData?.wellness_level || 1} • ${gamificationData?.wellness_points || 0} points</p>
    <p>Keep up the great work on your wellness journey!</p>
  </div>
</body></html>`;

        await resend.emails.send({
          from: "Wellness App <onboarding@resend.dev>",
          to: [user.email],
          subject: `🌟 Weekly Digest - ${completed} completed!`,
          html: emailHtml,
        });

        results.push({ userId: userSetting.user_id, success: true });
      } catch (e) {
        results.push({ userId: userSetting.user_id, success: false });
      }
    }

    return new Response(JSON.stringify({ success: true, results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: String(error) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
