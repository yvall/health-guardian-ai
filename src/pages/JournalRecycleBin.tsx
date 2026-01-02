import { useState, useMemo } from "react";
import { Trash2, RotateCcw, AlertCircle, Search, CheckSquare, Square } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/EmptyState";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeletedJournals, useRestoreJournal, usePermanentDeleteJournal } from "@/hooks/useJournals";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";

const JournalRecycleBin = () => {
  const { t } = useTranslation();
  const { data: deletedJournals, isLoading } = useDeletedJournals();
  const restoreJournal = useRestoreJournal();
  const permanentDelete = usePermanentDeleteJournal();

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deletingJournal, setDeletingJournal] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  // Filter journals based on search query
  const filteredJournals = useMemo(() => {
    if (!deletedJournals) return [];
    if (!searchQuery.trim()) return deletedJournals;
    
    const query = searchQuery.toLowerCase();
    return deletedJournals.filter(journal => 
      journal.title.toLowerCase().includes(query) ||
      journal.content.toLowerCase().includes(query) ||
      journal.mood?.toLowerCase().includes(query) ||
      journal.tags?.some(tag => tag.toLowerCase().includes(query))
    );
  }, [deletedJournals, searchQuery]);

  const handleRestore = async (id: string) => {
    try {
      await restoreJournal.mutateAsync(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.success("Journal restored");
    } catch (error) {
      toast.error("Failed to restore journal");
    }
  };

  const handlePermanentDelete = async () => {
    if (!deletingJournal) return;
    
    try {
      await permanentDelete.mutateAsync(deletingJournal.id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(deletingJournal.id);
        return next;
      });
      toast.success("Journal permanently deleted");
    } catch (error) {
      toast.error("Failed to delete journal");
    } finally {
      setDeleteConfirmId(null);
      setDeletingJournal(null);
    }
  };

  const openDeleteConfirm = (journal: any) => {
    setDeletingJournal(journal);
    setDeleteConfirmId(journal.id);
  };

  const getDaysRemaining = (deletedAt: string) => {
    const deleted = new Date(deletedAt);
    const now = new Date();
    const daysPassed = differenceInDays(now, deleted);
    return Math.max(0, 90 - daysPassed);
  };

  // Bulk actions
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredJournals.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredJournals.map(j => j.id)));
    }
  };

  const handleBulkRestore = async () => {
    const ids = Array.from(selectedIds);
    let restored = 0;
    for (const id of ids) {
      try {
        await restoreJournal.mutateAsync(id);
        restored++;
      } catch (error) {
        console.error(`Failed to restore ${id}`, error);
      }
    }
    setSelectedIds(new Set());
    toast.success(`Restored ${restored} journals`);
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    let deleted = 0;
    
    for (const id of ids) {
      try {
        await permanentDelete.mutateAsync(id);
        deleted++;
      } catch (error) {
        console.error(`Failed to delete ${id}`, error);
      }
    }
    
    setSelectedIds(new Set());
    setBulkDeleteConfirm(false);
    toast.success(`Permanently deleted ${deleted} journals`);
  };

  const allSelected = filteredJournals.length > 0 && selectedIds.size === filteredJournals.length;
  const someSelected = selectedIds.size > 0;

  return (
    <AppLayout>
      <PageHeader
        title={t("journals.recycleBin")}
        subtitle={`${deletedJournals?.length || 0} deleted journals`}
        showBack
      />

      <div className="px-4 py-6 space-y-4">
        {/* Info Banner */}
        <Card className="bg-warning/5 border-warning/20">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Deleted journals are kept for 90 days before being permanently removed.
              You can restore them anytime before that.
            </p>
          </CardContent>
        </Card>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search deleted journals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Bulk Actions Bar */}
        {filteredJournals.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSelectAll}
              className="gap-1.5"
            >
              {allSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
              {allSelected ? "Deselect All" : "Select All"}
            </Button>
            
            {someSelected && (
              <>
                <span className="text-sm text-muted-foreground">
                  {selectedIds.size} selected
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleBulkRestore}
                  disabled={restoreJournal.isPending}
                  className="gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore Selected
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkDeleteConfirm(true)}
                  disabled={permanentDelete.isPending}
                  className="gap-1.5 text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Selected
                </Button>
              </>
            )}
          </div>
        )}

        {/* Deleted Journals List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4 h-20" />
              </Card>
            ))}
          </div>
        ) : filteredJournals.length > 0 ? (
          <div className="space-y-3">
            {filteredJournals.map((journal) => (
              <Card 
                key={journal.id} 
                className={`border-dashed transition-colors ${selectedIds.has(journal.id) ? 'bg-accent/50 border-primary/50' : ''}`}
              >
                <CardContent className="p-3">
                  <div className="flex items-start gap-3">
                    {/* Checkbox */}
                    <button
                      onClick={() => toggleSelect(journal.id)}
                      className="mt-0.5 flex-shrink-0"
                    >
                      {selectedIds.has(journal.id) ? (
                        <CheckSquare className="w-5 h-5 text-primary" />
                      ) : (
                        <Square className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      {/* Title Row */}
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-foreground truncate">
                          {journal.title}
                        </h3>
                        {journal.mood && (
                          <Badge variant="outline" className="text-xs flex-shrink-0">
                            {journal.mood}
                          </Badge>
                        )}
                      </div>
                      
                      {/* Content Preview */}
                      <p className="text-sm text-muted-foreground line-clamp-1 opacity-70 mb-1">
                        {journal.content}
                      </p>
                      
                      {/* Meta Row */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-muted-foreground">
                          Deleted {format(new Date(journal.deleted_at!), "MMM d, yyyy")}
                        </span>
                        <span className="text-xs text-destructive font-medium">
                          {getDaysRemaining(journal.deleted_at!)}d left
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleRestore(journal.id)}
                        disabled={restoreJournal.isPending}
                        title="Restore"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => openDeleteConfirm(journal)}
                        disabled={permanentDelete.isPending}
                        title="Delete Forever"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : searchQuery ? (
          <EmptyState
            icon={Search}
            title="No matching journals"
            description="Try adjusting your search query"
          />
        ) : (
          <EmptyState
            icon={Trash2}
            title="Recycle bin is empty"
            description="Deleted journals will appear here"
          />
        )}
      </div>

      {/* Single Delete Confirmation */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => {
        if (!open) {
          setDeleteConfirmId(null);
          setDeletingJournal(null);
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete Journal?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The journal "{deletingJournal?.title}" will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handlePermanentDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Confirmation */}
      <AlertDialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete {selectedIds.size} Journals?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All selected journals will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete All Selected
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default JournalRecycleBin;
