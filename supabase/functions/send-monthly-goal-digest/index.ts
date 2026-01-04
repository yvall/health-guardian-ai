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

    console.log("Starting monthly goal summary digest job...");

    // Get all users with email digest enabled
    const { data: usersWithDigest, error: usersError } = await supabase
      .from("user_settings")
      .select("user_id, weekly_email_digest")
      .eq("weekly_email_digest", true);

    if (usersError) throw usersError;

    console.log(`Found ${usersWithDigest?.length || 0} users with digest enabled`);

    const results = [];
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    for (const userSetting of usersWithDigest || []) {
      try {
        const { data: { user } } = await supabase.auth.admin.getUserById(userSetting.user_id);
        if (!user?.email) continue;

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", userSetting.user_id)
          .maybeSingle();

        const userName = profile?.full_name || "there";

        // Get all goals from the past month
        const { data: goals } = await supabase
          .from("wellness_goals")
          .select("id, title, category, target_count, current_count, is_completed, created_at")
          .eq("user_id", userSetting.user_id)
          .gte("created_at", oneMonthAgo.toISOString());

        const totalGoals = goals?.length || 0;
        const completedGoals = goals?.filter(g => g.is_completed).length || 0;
        const completionRate = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

        // Group goals by category
        const categoryStats: Record<string, { total: number; completed: number }> = {};
        goals?.forEach(g => {
          if (!categoryStats[g.category]) {
            categoryStats[g.category] = { total: 0, completed: 0 };
          }
          categoryStats[g.category].total++;
          if (g.is_completed) {
            categoryStats[g.category].completed++;
          }
        });

        // Get gamification data
        const { data: gamificationData } = await supabase
          .from("user_settings")
          .select("wellness_points, wellness_level")
          .eq("user_id", userSetting.user_id)
          .maybeSingle();

        // Generate category breakdown HTML
        const categoryHtml = Object.entries(categoryStats)
          .map(([cat, stats]) => `
            <tr>
              <td style="padding: 8px; text-transform: capitalize;">${cat}</td>
              <td style="padding: 8px; text-align: center;">${stats.completed}/${stats.total}</td>
              <td style="padding: 8px; text-align: center;">${stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}%</td>
            </tr>
          `)
          .join("");

        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f5f5f5;">
  <div style="background: linear-gradient(135deg, #6366f1, #a855f7); color: white; padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
    <h1 style="margin: 0 0 10px 0; font-size: 24px;">🎯 Monthly Goal Summary</h1>
    <p style="margin: 0; opacity: 0.9;">Hi ${userName}! Here's your progress this month</p>
  </div>
  
  <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px;">
    <!-- Main Stats -->
    <div style="display: flex; justify-content: space-around; text-align: center; margin-bottom: 30px;">
      <div style="padding: 15px;">
        <div style="font-size: 36px; font-weight: bold; color: #6366f1;">${completedGoals}</div>
        <div style="color: #666; font-size: 14px;">Goals Completed</div>
      </div>
      <div style="padding: 15px;">
        <div style="font-size: 36px; font-weight: bold; color: #22c55e;">${completionRate}%</div>
        <div style="color: #666; font-size: 14px;">Success Rate</div>
      </div>
    </div>

    ${totalGoals > 0 ? `
    <!-- Category Breakdown -->
    <h3 style="color: #333; margin-bottom: 15px;">📊 By Category</h3>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
      <thead>
        <tr style="background: #f8f9fa;">
          <th style="padding: 10px; text-align: left; border-bottom: 2px solid #eee;">Category</th>
          <th style="padding: 10px; text-align: center; border-bottom: 2px solid #eee;">Completed</th>
          <th style="padding: 10px; text-align: center; border-bottom: 2px solid #eee;">Rate</th>
        </tr>
      </thead>
      <tbody>
        ${categoryHtml}
      </tbody>
    </table>
    ` : `
    <p style="text-align: center; color: #666; padding: 20px;">
      No goals tracked this month. Start setting goals to see your progress!
    </p>
    `}

    <!-- Level & Points -->
    <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); padding: 20px; border-radius: 12px; text-align: center;">
      <div style="font-size: 14px; color: #92400e;">Your Wellness Journey</div>
      <div style="font-size: 24px; font-weight: bold; color: #92400e; margin: 5px 0;">
        Level ${gamificationData?.wellness_level || 1} • ${gamificationData?.wellness_points || 0} points
      </div>
    </div>

    <!-- Encouragement -->
    <p style="text-align: center; color: #666; margin-top: 25px; font-size: 15px;">
      ${completionRate >= 75 ? "🌟 Amazing work! You're crushing your wellness goals!" :
        completionRate >= 50 ? "💪 Great progress! Keep up the momentum!" :
        completionRate >= 25 ? "👍 Good start! Every step counts on your wellness journey." :
        "🌱 Remember: small consistent actions lead to big changes. You've got this!"}
    </p>
  </div>
</body>
</html>`;

        await resend.emails.send({
          from: "Wellness App <onboarding@resend.dev>",
          to: [user.email],
          subject: `🎯 Monthly Goal Summary: ${completedGoals} goals completed!`,
          html: emailHtml,
        });

        results.push({ userId: userSetting.user_id, success: true });
        console.log(`Sent monthly goal digest to user ${userSetting.user_id}`);
      } catch (e) {
        console.error(`Error processing user ${userSetting.user_id}:`, e);
        results.push({ userId: userSetting.user_id, success: false, error: String(e) });
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in send-monthly-goal-digest:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
