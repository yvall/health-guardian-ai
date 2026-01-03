import { Bot, User, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { SuggestionCard } from "./SuggestionCard";

interface WellnessChatBubbleProps {
  message: string;
  isUser: boolean;
  timestamp?: string;
  isStreaming?: boolean;
  onSuggestionParsed?: (suggestion: { text: string; category: string }) => void;
}

// Parse suggestion from message content
function parseSuggestion(content: string): { text: string; category: string } | null {
  const match = content.match(/\[SUGGESTION:\s*category="([^"]+)"\]([\s\S]*?)\[\/SUGGESTION\]/);
  if (match) {
    return {
      category: match[1],
      text: match[2].trim(),
    };
  }
  return null;
}

// Remove suggestion tags from message for display
function cleanMessage(content: string): string {
  return content.replace(/\[SUGGESTION:\s*category="[^"]+"\][\s\S]*?\[\/SUGGESTION\]/g, '').trim();
}

export function WellnessChatBubble({ 
  message, 
  isUser, 
  timestamp,
  isStreaming = false,
}: WellnessChatBubbleProps) {
  const suggestion = !isUser ? parseSuggestion(message) : null;
  const cleanedMessage = !isUser ? cleanMessage(message) : message;

  return (
    <div
      className={cn(
        "flex gap-3 mb-4",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
          isUser ? "bg-primary" : "bg-gradient-to-br from-primary/80 to-purple-500/80"
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-primary-foreground" />
        ) : (
          <Sparkles className="w-4 h-4 text-white" />
        )}
      </div>

      <div className={cn("flex flex-col max-w-[85%]", isUser ? "items-end" : "items-start")}>
        <div className={cn(
          "rounded-2xl px-4 py-2.5",
          isUser 
            ? "bg-primary text-primary-foreground rounded-tr-sm" 
            : "bg-muted text-foreground rounded-tl-sm"
        )}>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {cleanedMessage}
            {isStreaming && (
              <span className="inline-block w-1.5 h-4 ml-1 bg-current animate-pulse rounded-full" />
            )}
          </p>
        </div>
        
        {/* Render suggestion card if present */}
        {suggestion && !isStreaming && (
          <div className="mt-2 w-full">
            <SuggestionCard
              suggestionText={suggestion.text}
              category={suggestion.category as 'mindfulness' | 'activity' | 'social' | 'rest' | 'reflection' | 'other'}
            />
          </div>
        )}
        
        {timestamp && (
          <span className="text-xs text-muted-foreground mt-1 px-2">
            {timestamp}
          </span>
        )}
      </div>
    </div>
  );
}
