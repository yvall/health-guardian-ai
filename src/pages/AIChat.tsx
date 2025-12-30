import { useState, useRef, useEffect } from "react";
import { Bot, ArrowLeft, Sparkles, Pill, AlertTriangle, Stethoscope } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { AIChatBubble } from "@/components/chat/AIChatBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  id: number;
  text: string;
  isUser: boolean;
  timestamp: string;
}

const AIChat = () => {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: "Hello! I'm your AI health assistant. I can help you with questions about your medications, potential drug interactions, side effects, and general health information. How can I help you today?",
      isUser: false,
      timestamp: "Just now",
    },
  ]);

  const suggestedQuestions = [
    { icon: Pill, text: "What are the side effects of Lisinopril?" },
    { icon: AlertTriangle, text: "Can I take ibuprofen with my current meds?" },
    { icon: Stethoscope, text: "When should I take my blood pressure?" },
  ];

  const handleSend = (message: string) => {
    const userMessage: Message = {
      id: messages.length + 1,
      text: message,
      isUser: true,
      timestamp: "Just now",
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const responses: Record<string, string> = {
        default: "I understand your concern. Based on your current medication profile, I'd recommend discussing this with your healthcare provider. Would you like me to provide more specific information about any of your medications?",
        lisinopril: "Lisinopril is an ACE inhibitor commonly used to treat high blood pressure. Common side effects include:\n\n• Dry cough (most common)\n• Dizziness\n• Headache\n• Fatigue\n• Nausea\n\nSerious side effects are rare but may include swelling of the face, lips, or throat. If you experience any severe symptoms, contact your doctor immediately.",
        ibuprofen: "⚠️ Based on your medication profile, I see you're taking Lisinopril. Taking ibuprofen with Lisinopril can:\n\n• Reduce the blood pressure lowering effect\n• Increase risk of kidney problems\n\n**Recommendation:** Consider using acetaminophen (Tylenol) instead for pain relief. Always consult your doctor before making changes to your medication routine.",
      };

      let responseText = responses.default;
      const lowerMessage = message.toLowerCase();
      
      if (lowerMessage.includes("lisinopril") || lowerMessage.includes("side effect")) {
        responseText = responses.lisinopril;
      } else if (lowerMessage.includes("ibuprofen") || lowerMessage.includes("interaction")) {
        responseText = responses.ibuprofen;
      }

      const aiMessage: Message = {
        id: messages.length + 2,
        text: responseText,
        isUser: false,
        timestamp: "Just now",
      };
      
      setMessages((prev) => [...prev, aiMessage]);
      setIsTyping(false);
    }, 1500);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-screen bg-background">
      <PageHeader
        title="AI Health Assistant"
        showBack
        action={
          <div className="flex items-center gap-2">
            <div className="status-active" />
            <span className="text-xs text-muted-foreground">Online</span>
          </div>
        }
      />

      {/* Chat Messages */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full" ref={scrollRef}>
          <div className="p-4 space-y-4">
            {messages.map((msg) => (
              <AIChatBubble
                key={msg.id}
                message={msg.text}
                isUser={msg.isUser}
                timestamp={msg.timestamp}
              />
            ))}
            
            {isTyping && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-secondary-foreground" />
                </div>
                <div className="chat-bubble-ai">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}

            {/* Suggested Questions */}
            {messages.length === 1 && (
              <div className="space-y-3 pt-4">
                <p className="text-sm text-muted-foreground text-center">Suggested questions</p>
                <div className="space-y-2">
                  {suggestedQuestions.map((q, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      className="w-full justify-start gap-3 h-auto py-3 text-left"
                      onClick={() => handleSend(q.text)}
                    >
                      <q.icon className="w-4 h-4 text-primary flex-shrink-0" />
                      <span className="text-sm">{q.text}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Input */}
      <div className="safe-area-bottom">
        <ChatInput
          onSend={handleSend}
          disabled={isTyping}
          placeholder="Ask about medications, interactions..."
        />
      </div>
    </div>
  );
};

export default AIChat;
