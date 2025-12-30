import { useState } from "react";
import { Send, Mic, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatInputProps {
  onSend: (message: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ChatInput({
  onSend,
  placeholder = "Ask about your medications...",
  disabled,
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (message.trim()) {
      onSend(message.trim());
      setMessage("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex items-center gap-2 p-4 bg-card border-t border-border/50">
      <Button
        variant="ghost"
        size="icon"
        className="w-10 h-10 rounded-full flex-shrink-0"
      >
        <Paperclip className="w-5 h-5 text-muted-foreground" />
      </Button>

      <div className="flex-1 relative">
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={placeholder}
          disabled={disabled}
          className="pr-12 h-11 rounded-full bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-primary"
        />
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full"
        >
          <Mic className="w-4 h-4 text-muted-foreground" />
        </Button>
      </div>

      <Button
        onClick={handleSend}
        disabled={!message.trim() || disabled}
        size="icon"
        className="w-10 h-10 rounded-full flex-shrink-0"
      >
        <Send className="w-5 h-5" />
      </Button>
    </div>
  );
}
