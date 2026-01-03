import { useState, useRef, useEffect } from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ChatInput } from "@/components/chat/ChatInput";
import { WellnessChatBubble } from "@/components/wellness-chat/WellnessChatBubble";
import { 
  useWellnessConversation, 
  useWellnessMessages, 
  useSendWellnessMessage,
  useCreateWellnessConversation,
} from "@/hooks/useWellnessChat";
import { toast } from "sonner";

interface DisplayMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
  isStreaming?: boolean;
}

const suggestedQuestions = [
  "I'm feeling stressed today",
  "Help me relax",
  "I need a mood boost",
  "What can I do to sleep better?",
  "Give me a mindfulness exercise",
];

const WellnessChat = () => {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { data: conversation, isLoading: convLoading } = useWellnessConversation();
  const { data: dbMessages, isLoading: msgsLoading } = useWellnessMessages(conversation?.id);
  const sendMessage = useSendWellnessMessage();
  const createConversation = useCreateWellnessConversation();
  
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [localMessages, setLocalMessages] = useState<DisplayMessage[]>([]);

  // Sync database messages to local state
  useEffect(() => {
    if (dbMessages && !isStreaming) {
      setLocalMessages(
        dbMessages.map((msg) => ({
          id: msg.id,
          content: msg.content,
          isUser: msg.role === 'user',
          timestamp: new Date(msg.created_at).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
        }))
      );
    }
  }, [dbMessages, isStreaming]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localMessages, streamingContent]);

  const handleSend = async (message: string) => {
    if (!conversation?.id || isStreaming) return;

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now()}`;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Add user message immediately
    setLocalMessages((prev) => [
      ...prev,
      { id: userMsgId, content: message, isUser: true, timestamp: now },
    ]);

    setIsStreaming(true);
    setStreamingContent("");

    try {
      await sendMessage.mutateAsync({
        conversationId: conversation.id,
        content: message,
        onDelta: (delta) => {
          setStreamingContent((prev) => prev + delta);
        },
        onDone: (fullResponse) => {
          setLocalMessages((prev) => [
            ...prev,
            { 
              id: assistantMsgId, 
              content: fullResponse, 
              isUser: false, 
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
          setStreamingContent("");
          setIsStreaming(false);
        },
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to get response');
      setIsStreaming(false);
      setStreamingContent("");
    }
  };

  const handleNewConversation = async () => {
    try {
      await createConversation.mutateAsync();
      setLocalMessages([]);
      toast.success("Started new conversation");
    } catch (error) {
      toast.error("Failed to start new conversation");
    }
  };

  const isLoading = convLoading || msgsLoading;

  return (
    <AppLayout hideBottomNav>
      <PageHeader
        title="Wellness Assistant"
        subtitle="Your supportive wellness companion"
        showBack
        action={
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNewConversation}
            disabled={createConversation.isPending}
            className="w-9 h-9 rounded-full"
          >
            <RefreshCw className={`w-4 h-4 ${createConversation.isPending ? 'animate-spin' : ''}`} />
          </Button>
        }
      />

      <div className="flex flex-col h-[calc(100vh-140px)]">
        <ScrollArea className="flex-1 px-4" ref={scrollRef}>
          <div className="py-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-pulse flex flex-col items-center gap-2">
                  <Sparkles className="w-8 h-8 text-primary" />
                  <span className="text-sm text-muted-foreground">Loading...</span>
                </div>
              </div>
            ) : localMessages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center mb-4">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-medium text-foreground mb-1">Hi there!</h3>
                <p className="text-sm text-muted-foreground text-center mb-6 max-w-xs">
                  I'm here to support your wellness journey. How are you feeling today?
                </p>
                
                {/* Suggested questions */}
                <div className="flex flex-wrap gap-2 justify-center max-w-sm">
                  {suggestedQuestions.map((question) => (
                    <Button
                      key={question}
                      variant="outline"
                      size="sm"
                      onClick={() => handleSend(question)}
                      className="text-xs"
                    >
                      {question}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {localMessages.map((msg) => (
                  <WellnessChatBubble
                    key={msg.id}
                    message={msg.content}
                    isUser={msg.isUser}
                    timestamp={msg.timestamp}
                  />
                ))}
                
                {/* Streaming message */}
                {isStreaming && streamingContent && (
                  <WellnessChatBubble
                    message={streamingContent}
                    isUser={false}
                    isStreaming
                  />
                )}
                
                {/* Typing indicator */}
                {isStreaming && !streamingContent && (
                  <div className="flex gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/80 to-purple-500/80 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollArea>

        <ChatInput
          onSend={handleSend}
          placeholder="Share how you're feeling..."
          disabled={isLoading || isStreaming}
        />
      </div>
    </AppLayout>
  );
};

export default WellnessChat;
