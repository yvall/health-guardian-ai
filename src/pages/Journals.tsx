import { useState, useEffect } from "react";
import { BookOpen, Plus, ChevronRight, Trash2, Mic, MicOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/EmptyState";
import { useNavigate } from "react-router-dom";
import { useRecentJournals, useAddJournal, useSoftDeleteJournal } from "@/hooks/useJournals";
import { toast } from "sonner";
import { format } from "date-fns";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

const Journals = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newEntry, setNewEntry] = useState({ title: "", content: "", mood: "" });
  
  const { data: recentJournals, isLoading } = useRecentJournals(5);
  const addJournal = useAddJournal();
  const softDeleteJournal = useSoftDeleteJournal();

  const moods = [
    { emoji: "😊", value: "great" },
    { emoji: "🙂", value: "good" },
    { emoji: "😐", value: "okay" },
    { emoji: "😔", value: "low" },
    { emoji: "😢", value: "sad" },
  ];

  const { isListening, isSupported, startListening, stopListening } = useSpeechRecognition({
    onResult: (transcript) => {
      setNewEntry(prev => ({
        ...prev,
        content: prev.content + (prev.content ? ' ' : '') + transcript
      }));
    },
    onError: (error) => {
      if (error === 'not-allowed') {
        toast.error("Microphone access denied. Please enable it in your browser settings.");
      } else {
        toast.error("Voice input error. Please try again.");
      }
    },
  });

  // Stop listening when dialog closes
  useEffect(() => {
    if (!showNewDialog && isListening) {
      stopListening();
    }
  }, [showNewDialog, isListening, stopListening]);

  const toggleVoiceInput = () => {
    if (isListening) {
      stopListening();
      toast.success("Voice input stopped");
    } else {
      startListening();
      toast.info("Listening... Speak now");
    }
  };

  const handleCreate = async () => {
    if (!newEntry.title.trim() || !newEntry.content.trim()) {
      toast.error("Please fill in title and content");
      return;
    }
    try {
      await addJournal.mutateAsync({
        title: newEntry.title,
        content: newEntry.content,
        mood: newEntry.mood || null,
      });
      toast.success("Journal entry created!");
      setShowNewDialog(false);
      setNewEntry({ title: "", content: "", mood: "" });
    } catch (error) {
      toast.error("Failed to create journal entry");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await softDeleteJournal.mutateAsync(id);
      toast.success("Journal moved to recycle bin");
    } catch (error) {
      toast.error("Failed to delete journal");
    }
  };

  const getMoodEmoji = (mood: string | null) => {
    return moods.find(m => m.value === mood)?.emoji || "📝";
  };

  return (
    <AppLayout>
      <PageHeader
        title={t("journals.title")}
        subtitle={t("journals.subtitle")}
        showBack
        action={
          <Button size="sm" className="gap-2" onClick={() => setShowNewDialog(true)}>
            <Plus className="w-4 h-4" />
            {t("journals.newEntry")}
          </Button>
        }
      />

      <div className="px-4 py-6 space-y-6">
        {/* View All Journals Tile */}
        <Card 
          className="cursor-pointer hover:shadow-md transition-all bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20"
          onClick={() => navigate("/mental/journals/all")}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-blue-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground">View All Journals</h3>
              <p className="text-sm text-muted-foreground">
                Browse and search all your entries
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Recent Entries */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">Recent Entries</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4 h-20" />
                </Card>
              ))}
            </div>
          ) : recentJournals && recentJournals.length > 0 ? (
            <div className="space-y-3">
              {recentJournals.map((journal) => (
                <Card key={journal.id} className="hover:shadow-md transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="text-2xl">{getMoodEmoji(journal.mood)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-medium text-foreground truncate">
                            {journal.title}
                          </h3>
                          <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">
                            {format(new Date(journal.created_at), "MMM d, h:mm a")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {journal.content}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 flex-shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(journal.id);
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No journal entries yet"
              description="Start writing to track your thoughts and emotions"
              actionLabel="Write your first entry"
              onAction={() => setShowNewDialog(true)}
            />
          )}
        </section>
      </div>

      {/* New Entry Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Journal Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>How are you feeling?</Label>
              <div className="flex gap-2">
                {moods.map((mood) => (
                  <button
                    key={mood.value}
                    onClick={() => setNewEntry({ ...newEntry, mood: mood.value })}
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xl transition-all ${
                      newEntry.mood === mood.value
                        ? "bg-primary/20 ring-2 ring-primary"
                        : "bg-muted/50 hover:bg-muted"
                    }`}
                  >
                    {mood.emoji}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                placeholder="Give your entry a title..."
                value={newEntry.title}
                onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Content *</Label>
                {isSupported && (
                  <Button
                    type="button"
                    variant={isListening ? "destructive" : "outline"}
                    size="sm"
                    onClick={toggleVoiceInput}
                    className="gap-2"
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-4 h-4" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        Dictate
                      </>
                    )}
                  </Button>
                )}
              </div>
              <div className="relative">
                <Textarea
                  placeholder={isListening ? "Listening... speak now" : "What's on your mind today?"}
                  value={newEntry.content}
                  onChange={(e) => setNewEntry({ ...newEntry, content: e.target.value })}
                  rows={6}
                  className={isListening ? "border-primary ring-2 ring-primary/20" : ""}
                />
                {isListening && (
                  <div className="absolute top-2 right-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive"></span>
                    </span>
                  </div>
                )}
              </div>
            </div>
            <Button 
              className="w-full" 
              onClick={handleCreate}
              disabled={addJournal.isPending}
            >
              {addJournal.isPending ? "Saving..." : "Save Entry"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* FAB */}
      <button className="fab" onClick={() => setShowNewDialog(true)}>
        <Plus className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Journals;
