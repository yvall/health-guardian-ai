import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ShareNotificationRequest {
  type: "share_created" | "first_access";
  recipientEmail: string;
  recipientName: string;
  shareUrl: string;
  recordTitles: string[];
  ownerName?: string;
  expiresAt: string;
  // For first_access notification
  ownerEmail?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      type, 
      recipientEmail, 
      recipientName, 
      shareUrl, 
      recordTitles, 
      ownerName,
      expiresAt,
      ownerEmail 
    }: ShareNotificationRequest = await req.json();

    console.log(`Processing ${type} notification request`);

    if (type === "share_created") {
      // Email to recipient when share is created
      const recordList = recordTitles.length === 1 
        ? `<p style="margin: 10px 0; padding: 10px; background: #f5f5f5; border-radius: 4px;">${recordTitles[0]}</p>`
        : `<ul style="margin: 10px 0; padding: 10px 10px 10px 30px; background: #f5f5f5; border-radius: 4px;">${recordTitles.map(t => `<li>${t}</li>`).join("")}</ul>`;

      const expiryDate = new Date(expiresAt).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short"
      });

      const emailResponse = await resend.emails.send({
        from: "Medical Records <onboarding@resend.dev>",
        to: [recipientEmail],
        subject: `${ownerName || "A patient"} has shared medical records with you`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a1a;">Medical Records Shared With You</h2>
            <p>Dear ${recipientName},</p>
            <p>${ownerName || "A patient"} has securely shared the following medical record${recordTitles.length > 1 ? "s" : ""} with you:</p>
            ${recordList}
            <p style="margin: 20px 0;">
              <a href="${shareUrl}" style="display: inline-block; padding: 12px 24px; background: #0066cc; color: white; text-decoration: none; border-radius: 6px; font-weight: 500;">
                View Medical Record${recordTitles.length > 1 ? "s" : ""}
              </a>
            </p>
            <p style="color: #666; font-size: 14px;">
              ⏰ This link will expire on <strong>${expiryDate}</strong>
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #888; font-size: 12px;">
              This is a secure, temporary link. Please do not share it with others.
            </p>
          </div>
        `,
      });

      console.log("Share notification email sent:", emailResponse);

      return new Response(JSON.stringify({ success: true, emailResponse }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });

    } else if (type === "first_access") {
      // Email to owner when record is first accessed
      if (!ownerEmail) {
        throw new Error("Owner email is required for first_access notification");
      }

      const recordList = recordTitles.length === 1 
        ? recordTitles[0]
        : recordTitles.join(", ");

      const emailResponse = await resend.emails.send({
        from: "Medical Records <onboarding@resend.dev>",
        to: [ownerEmail],
        subject: `${recipientName || "Someone"} has accessed your shared medical records`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a1a;">Shared Records Accessed</h2>
            <p>Hello,</p>
            <p><strong>${recipientName || "The recipient"}</strong>${recipientEmail ? ` (${recipientEmail})` : ""} has just accessed the medical records you shared:</p>
            <p style="margin: 10px 0; padding: 10px; background: #f5f5f5; border-radius: 4px;">${recordList}</p>
            <p style="color: #666; font-size: 14px;">
              This is the first time these records have been viewed through this share link.
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #888; font-size: 12px;">
              If you did not share these records or wish to revoke access, please visit your app settings.
            </p>
          </div>
        `,
      });

      console.log("First access notification email sent:", emailResponse);

      return new Response(JSON.stringify({ success: true, emailResponse }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid notification type" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });

  } catch (error: any) {
    console.error("Error in send-share-notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
