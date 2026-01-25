import { useState, useEffect, useCallback } from "react";
import { BookOpen, Plus, ChevronRight, Trash2, Mic, MicOff, Edit2, Loader2 } from "lucide-react";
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
import { useRecentJournals, useAddJournal, useSoftDeleteJournal, useUpdateJournal } from "@/hooks/useJournals";
import { toast } from "sonner";
import { format } from "date-fns";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { supabase } from "@/integrations/supabase/client";

const Journals = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newEntry, setNewEntry] = useState({ title: "", content: "", mood: "" });
  
  // Edit state
  const [editingJournal, setEditingJournal] = useState<any>(null);
  const [editForm, setEditForm] = useState({ title: "", content: "", mood: "" });
  
  const { data: recentJournals, isLoading } = useRecentJournals(5);
  const addJournal = useAddJournal();
  const softDeleteJournal = useSoftDeleteJournal();
  const updateJournal = useUpdateJournal();

  // Translation state for journals
  const [translationMap, setTranslationMap] = useState<Record<string, { title: string; content: string | null }>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [lastTranslatedLanguage, setLastTranslatedLanguage] = useState<string | null>(null);

  const moods = [
    { emoji: "😊", value: "great" },
    { emoji: "🙂", value: "good" },
    { emoji: "😐", value: "okay" },
    { emoji: "😔", value: "low" },
    { emoji: "😢", value: "sad" },
  ];

  const { isListening, isSupported, startListening, stopListening } = useSpeechRecognition({
    onResult: (transcript) => {
      if (editingJournal) {
        setEditForm(prev => ({
          ...prev,
          content: prev.content + (prev.content ? ' ' : '') + transcript
        }));
      } else {
        setNewEntry(prev => ({
          ...prev,
          content: prev.content + (prev.content ? ' ' : '') + transcript
        }));
      }
    },
    onError: (error) => {
      if (error === 'not-allowed') {
        toast.error("Microphone access denied. Please enable it in your browser settings.");
      } else {
        toast.error("Voice input error. Please try again.");
      }
    },
  });

  // Stop listening when dialogs close
  useEffect(() => {
    if (!showNewDialog && !editingJournal && isListening) {
      stopListening();
    }
  }, [showNewDialog, editingJournal, isListening, stopListening]);

  // Auto-translate journals when language changes
  const translateJournals = useCallback(async (targetLanguage: string) => {
    if (!recentJournals || recentJournals.length === 0) return;
    
    setIsTranslating(true);
    try {
      const itemsToTranslate = recentJournals.map(journal => ({
        id: journal.id,
        title: journal.title,
        description: journal.content,
      }));

      const { data, error } = await supabase.functions.invoke('translate-medical-content', {
        body: { items: itemsToTranslate, targetLanguage }
      });

      if (error) throw error;
      
      if (data?.translations) {
        const newMap: Record<string, { title: string; content: string | null }> = {};
        Object.entries(data.translations).forEach(([id, translation]: [string, any]) => {
          newMap[id] = {
            title: translation.title,
            content: translation.description,
          };
        });
        setTranslationMap(newMap);
        setLastTranslatedLanguage(targetLanguage);
      }
    } catch (error) {
      console.error('Translation error:', error);
    } finally {
      setIsTranslating(false);
    }
  }, [recentJournals]);

  // Auto-translate on language change
  useEffect(() => {
    const currentLang = i18n.language?.split('-')[0] || 'en';
    
    if (currentLang === 'en') {
      setTranslationMap({});
      setLastTranslatedLanguage(null);
      return;
    }

    if (recentJournals && recentJournals.length > 0 && currentLang !== lastTranslatedLanguage) {
      translateJournals(currentLang);
    }
  }, [i18n.language, recentJournals, lastTranslatedLanguage, translateJournals]);

  // Helper to get display title for journal
  const getDisplayTitle = (journal: { id: string; title: string }) => {
    return translationMap[journal.id]?.title || journal.title;
  };

  // Helper to get display content for journal
  const getDisplayContent = (journal: { id: string; content: string }) => {
    return translationMap[journal.id]?.content || journal.content;
  };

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
    if (!newEntry.content.trim()) {
      toast.error("Please write some content");
      return;
    }
    try {
      // Auto-generate title if not provided
      const title = newEntry.title.trim() || 
        newEntry.content.slice(0, 50).trim() + (newEntry.content.length > 50 ? "..." : "") ||
        "Untitled Entry";
      
      await addJournal.mutateAsync({
        title,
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

  const openEditDialog = (journal: any) => {
    setEditingJournal(journal);
    setEditForm({
      title: journal.title,
      content: journal.content,
      mood: journal.mood || "",
    });
  };

  const handleUpdate = async () => {
    if (!editingJournal) return;
    if (!editForm.content.trim()) {
      toast.error("Please write some content");
      return;
    }
    try {
      const title = editForm.title.trim() || 
        editForm.content.slice(0, 50).trim() + (editForm.content.length > 50 ? "..." : "") ||
        "Untitled Entry";
        
      await updateJournal.mutateAsync({
        id: editingJournal.id,
        title,
        content: editForm.content,
        mood: editForm.mood || null,
      });
      toast.success("Journal updated");
      setEditingJournal(null);
    } catch (error) {
      toast.error("Failed to update journal");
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
        {/* Translation Status Indicator */}
        {isTranslating && (
          <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg border border-primary/10">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">{t("records.translating") || "Translating journals..."}</span>
          </div>
        )}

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
              <h3 className="font-medium text-foreground">{t("journals.viewAllJournals")}</h3>
              <p className="text-sm text-muted-foreground">
                {t("journals.browseSearch")}
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Recent Entries */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">{t("journals.recentEntries")}</h2>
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
                            {getDisplayTitle(journal)}
                          </h3>
                          <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">
                            {format(new Date(journal.created_at), "MMM d, h:mm a")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {getDisplayContent(journal)}
                        </p>
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditDialog(journal);
                          }}
                        >
                          <Edit2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(journal.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title={t("journals.noJournals")}
              description={t("journals.startWriting")}
              actionLabel={t("journals.writeFirst")}
              onAction={() => setShowNewDialog(true)}
            />
          )}
        </section>
      </div>

      {/* New Entry Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("journals.newEntry")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("journals.howFeeling")}</Label>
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
              <Label>Title (optional)</Label>
              <Input
                placeholder="Auto-generated from content if left empty..."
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

      {/* Edit Entry Dialog */}
      <Dialog open={!!editingJournal} onOpenChange={() => setEditingJournal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Journal Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>How are you feeling?</Label>
              <div className="flex gap-2">
                {moods.map((mood) => (
                  <button
                    key={mood.value}
                    onClick={() => setEditForm({ ...editForm, mood: mood.value })}
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xl transition-all ${
                      editForm.mood === mood.value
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
              <Label>Title (optional)</Label>
              <Input
                placeholder="Auto-generated from content if left empty..."
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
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
                  value={editForm.content}
                  onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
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
              onClick={handleUpdate}
              disabled={updateJournal.isPending}
            >
              {updateJournal.isPending ? "Saving..." : "Save Changes"}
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
