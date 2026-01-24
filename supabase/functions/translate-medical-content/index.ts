import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TranslationRequest {
  items: Array<{
    id: string;
    title: string;
    description?: string;
  }>;
  targetLanguage: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { items, targetLanguage }: TranslationRequest = await req.json();
    
    if (!items || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "No items to translate" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Language names for the prompt
    const languageNames: Record<string, string> = {
      en: "English",
      de: "German",
      fr: "French",
      es: "Spanish",
      it: "Italian",
      pt: "Portuguese",
      ar: "Arabic",
      zh: "Chinese",
    };

    const targetLangName = languageNames[targetLanguage] || "English";

    // Build the content to translate
    const contentToTranslate = items.map((item, index) => 
      `[${index}]\nTitle: ${item.title}\nDescription: ${item.description || "(none)"}`
    ).join("\n\n");

    console.log(`Translating ${items.length} items to ${targetLangName}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are a professional medical translator. Translate the following medical record titles and descriptions to ${targetLangName}. 
Maintain medical accuracy and terminology.
Return ONLY a valid JSON array in this exact format, with no additional text or markdown:
[{"id": "original_id", "title": "translated title", "description": "translated description or null if original was (none)"}]

IMPORTANT:
- Keep the same order as the input
- Use proper medical terminology in the target language
- If description is "(none)", set description to null in the output
- Do not add any explanations, just the JSON array`
          },
          {
            role: "user",
            content: `Translate these medical records to ${targetLangName}:\n\n${contentToTranslate}\n\nOriginal IDs in order: ${items.map(i => i.id).join(", ")}`
          },
        ],
        temperature: 0.1, // Low temperature for consistent translations
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Translation credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No response from AI");
    }

    console.log("AI response:", content);

    // Parse the JSON response
    let translations;
    try {
      // Clean up potential markdown formatting
      const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      translations = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      throw new Error("Failed to parse translation response");
    }

    // Map translations back to original IDs
    const translationMap: Record<string, { title: string; description: string | null }> = {};
    items.forEach((item, index) => {
      if (translations[index]) {
        translationMap[item.id] = {
          title: translations[index].title || item.title,
          description: translations[index].description,
        };
      } else {
        // Fallback to original if translation missing
        translationMap[item.id] = {
          title: item.title,
          description: item.description || null,
        };
      }
    });

    console.log("Translation complete for", Object.keys(translationMap).length, "items");

    return new Response(
      JSON.stringify({ translations: translationMap }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Translation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Translation failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
