import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting weekly summary notification job...");

    // Get all users with weekly summary notification enabled
    const { data: usersWithNotification, error: usersError } = await supabase
      .from("user_settings")
      .select("user_id, weekly_summary_notification, notifications_enabled")
      .eq("weekly_summary_notification", true)
      .eq("notifications_enabled", true);

    if (usersError) throw usersError;

    console.log(`Found ${usersWithNotification?.length || 0} users with weekly summary notification enabled`);

    const results = [];
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    for (const userSetting of usersWithNotification || []) {
      try {
        // Get goals completed in the past week
        const { data: completedGoals } = await supabase
          .from("wellness_goals")
          .select("id")
          .eq("user_id", userSetting.user_id)
          .eq("is_completed", true)
          .gte("updated_at", oneWeekAgo.toISOString());

        // Get suggestions completed in the past week
        const { data: completedSuggestions } = await supabase
          .from("wellness_suggestions")
          .select("id")
          .eq("user_id", userSetting.user_id)
          .eq("status", "completed")
          .gte("completed_at", oneWeekAgo.toISOString());

        // Get total goals and suggestions from the past week
        const { data: totalGoals } = await supabase
          .from("wellness_goals")
          .select("id")
          .eq("user_id", userSetting.user_id)
          .gte("created_at", oneWeekAgo.toISOString());

        const { data: totalSuggestions } = await supabase
          .from("wellness_suggestions")
          .select("id")
          .eq("user_id", userSetting.user_id)
          .gte("created_at", oneWeekAgo.toISOString());

        const goalsCompleted = completedGoals?.length || 0;
        const suggestionsCompleted = completedSuggestions?.length || 0;
        const totalGoalsCount = totalGoals?.length || 0;
        const totalSuggestionsCount = totalSuggestions?.length || 0;

        const totalItems = totalGoalsCount + totalSuggestionsCount;
        const totalCompleted = goalsCompleted + suggestionsCompleted;
        const completionRate = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;

        // Store the summary for the frontend to pick up (using a simple approach via mood_insights as a notification store)
        // In a real app, you might have a dedicated notifications table
        // For now, we'll just log and the frontend can poll for this data
        
        results.push({
          userId: userSetting.user_id,
          success: true,
          summary: {
            goalsCompleted,
            suggestionsCompleted,
            totalGoals: totalGoalsCount,
            totalSuggestions: totalSuggestionsCount,
            completionRate,
          },
        });

        console.log(`Processed weekly summary for user ${userSetting.user_id}: ${completionRate}% completion rate`);
      } catch (e) {
        console.error(`Error processing user ${userSetting.user_id}:`, e);
        results.push({ userId: userSetting.user_id, success: false, error: String(e) });
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in weekly-summary-notification:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
