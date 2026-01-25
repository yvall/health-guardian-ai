import { useState, useMemo, useEffect, useCallback } from "react";
import { Search, Trash2, RotateCcw, Calendar, ChevronDown, Edit2, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/EmptyState";
import { useNavigate } from "react-router-dom";
import { useJournals, useSoftDeleteJournal, useUpdateJournal } from "@/hooks/useJournals";
import { toast } from "sonner";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";

const AllJournals = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"recent" | "oldest">("recent");
  const [filterYear, setFilterYear] = useState<string>("all");
  const [filterMonth, setFilterMonth] = useState<string>("all");
  const [editingJournal, setEditingJournal] = useState<any>(null);
  const [editForm, setEditForm] = useState({ title: "", content: "", mood: "" });

  // Translation state
  const [translationMap, setTranslationMap] = useState<Record<string, { title: string; content: string | null }>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [lastTranslatedLanguage, setLastTranslatedLanguage] = useState<string | null>(null);

  const { data: journals, isLoading } = useJournals();
  const softDeleteJournal = useSoftDeleteJournal();
  const updateJournal = useUpdateJournal();

  const moods = [
    { emoji: "😊", value: "great" },
    { emoji: "🙂", value: "good" },
    { emoji: "😐", value: "okay" },
    { emoji: "😔", value: "low" },
    { emoji: "😢", value: "sad" },
  ];

  // Get unique years from journals
  const years = useMemo(() => {
    if (!journals) return [];
    const yearSet = new Set(journals.map(j => new Date(j.created_at).getFullYear()));
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [journals]);

  const months = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  // Filter and sort journals
  const filteredJournals = useMemo(() => {
    if (!journals) return [];
    
    let filtered = journals.filter(journal => {
      const matchesSearch = 
        journal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        journal.content.toLowerCase().includes(searchQuery.toLowerCase());
      
      const date = new Date(journal.created_at);
      const matchesYear = filterYear === "all" || date.getFullYear().toString() === filterYear;
      const matchesMonth = filterMonth === "all" || (date.getMonth() + 1).toString() === filterMonth;
      
      return matchesSearch && matchesYear && matchesMonth;
    });

    filtered.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortOrder === "recent" ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [journals, searchQuery, sortOrder, filterYear, filterMonth]);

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
    try {
      await updateJournal.mutateAsync({
        id: editingJournal.id,
        title: editForm.title,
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

  // Auto-translate journals when language changes
  const translateJournals = useCallback(async (targetLanguage: string) => {
    if (!journals || journals.length === 0) return;
    
    setIsTranslating(true);
    try {
      const itemsToTranslate = journals.map(journal => ({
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
  }, [journals]);

  // Auto-translate on language change
  useEffect(() => {
    const currentLang = i18n.language?.split('-')[0] || 'en';
    
    if (currentLang === 'en') {
      setTranslationMap({});
      setLastTranslatedLanguage(null);
      return;
    }

    if (journals && journals.length > 0 && currentLang !== lastTranslatedLanguage) {
      translateJournals(currentLang);
    }
  }, [i18n.language, journals, lastTranslatedLanguage, translateJournals]);

  // Helper to get display title
  const getDisplayTitle = (journal: { id: string; title: string }) => {
    return translationMap[journal.id]?.title || journal.title;
  };

  // Helper to get display content
  const getDisplayContent = (journal: { id: string; content: string }) => {
    return translationMap[journal.id]?.content || journal.content;
  };

  return (
    <AppLayout>
      <PageHeader
        title={t("allJournals.title")}
        subtitle={`${filteredJournals.length} ${t("common.entries")}`}
        showBack
        action={
          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2"
            onClick={() => navigate("/mental/journals/bin")}
          >
            <Trash2 className="w-4 h-4" />
            {t("journals.recycleBin")}
          </Button>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {/* Translation Status Indicator */}
        {isTranslating && (
          <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg border border-primary/10">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">{t("records.translating") || "Translating journals..."}</span>
          </div>
        )}

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("journals.searchPlaceholder") || "Search journals..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-muted/50 border-0"
          />
        </div>

        {/* Filters Row */}
        <div className="flex gap-2 flex-wrap">
          <Select value={sortOrder} onValueChange={(v: "recent" | "oldest") => setSortOrder(v)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most Recent</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterYear} onValueChange={setFilterYear}>
            <SelectTrigger className="w-[110px]">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {years.map(year => (
                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterMonth} onValueChange={setFilterMonth}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              {months.map(month => (
                <SelectItem key={month.value} value={month.value}>{month.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Journals List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4 h-24" />
              </Card>
            ))}
          </div>
        ) : filteredJournals.length > 0 ? (
          <div className="space-y-3">
            {filteredJournals.map((journal) => (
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
                          {format(new Date(journal.created_at), "MMM d, yyyy")}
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
                        onClick={() => openEditDialog(journal)}
                      >
                        <Edit2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleDelete(journal.id)}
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
            icon={Search}
            title="No journals found"
            description="Try adjusting your search or filters"
          />
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingJournal} onOpenChange={() => setEditingJournal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Journal Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Mood</Label>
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
              <Label>Title</Label>
              <Input
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                value={editForm.content}
                onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                rows={6}
              />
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
    </AppLayout>
  );
};

export default AllJournals;
