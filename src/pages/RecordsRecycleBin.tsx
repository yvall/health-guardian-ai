import { useState, useMemo } from "react";
import { Trash2, RotateCcw, AlertCircle, Paperclip, Search, CheckSquare, Square } from "lucide-react";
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
import { useDeletedMedicalRecords, useRestoreMedicalRecord, usePermanentDeleteMedicalRecord } from "@/hooks/useMedicalRecords";
import { useFileUpload } from "@/hooks/useFileUpload";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";

const RecordsRecycleBin = () => {
  const { t } = useTranslation();
  const { data: deletedRecords, isLoading } = useDeletedMedicalRecords();
  const restoreRecord = useRestoreMedicalRecord();
  const permanentDelete = usePermanentDeleteMedicalRecord();
  const { deleteFile } = useFileUpload();
  
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  // Filter records based on search query
  const filteredRecords = useMemo(() => {
    if (!deletedRecords) return [];
    if (!searchQuery.trim()) return deletedRecords;
    
    const query = searchQuery.toLowerCase();
    return deletedRecords.filter(record => 
      record.title.toLowerCase().includes(query) ||
      record.description?.toLowerCase().includes(query) ||
      record.record_type.toLowerCase().includes(query)
    );
  }, [deletedRecords, searchQuery]);

  const handleRestore = async (id: string) => {
    try {
      await restoreRecord.mutateAsync(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.success("Record restored");
    } catch (error) {
      toast.error("Failed to restore record");
    }
  };

  const handlePermanentDelete = async () => {
    if (!deletingRecord) return;
    
    try {
      if (deletingRecord.file_url) {
        await deleteFile(deletingRecord.file_url);
      }
      await permanentDelete.mutateAsync(deletingRecord.id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(deletingRecord.id);
        return next;
      });
      toast.success("Record permanently deleted");
    } catch (error) {
      toast.error("Failed to delete record");
    } finally {
      setDeleteConfirmId(null);
      setDeletingRecord(null);
    }
  };

  const openDeleteConfirm = (record: any) => {
    setDeletingRecord(record);
    setDeleteConfirmId(record.id);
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
    if (selectedIds.size === filteredRecords.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRecords.map(r => r.id)));
    }
  };

  const handleBulkRestore = async () => {
    const ids = Array.from(selectedIds);
    let restored = 0;
    for (const id of ids) {
      try {
        await restoreRecord.mutateAsync(id);
        restored++;
      } catch (error) {
        console.error(`Failed to restore ${id}`, error);
      }
    }
    setSelectedIds(new Set());
    toast.success(`Restored ${restored} records`);
  };

  const handleBulkDelete = async () => {
    const recordsToDelete = filteredRecords.filter(r => selectedIds.has(r.id));
    let deleted = 0;
    
    for (const record of recordsToDelete) {
      try {
        if (record.file_url) {
          await deleteFile(record.file_url);
        }
        await permanentDelete.mutateAsync(record.id);
        deleted++;
      } catch (error) {
        console.error(`Failed to delete ${record.id}`, error);
      }
    }
    
    setSelectedIds(new Set());
    setBulkDeleteConfirm(false);
    toast.success(`Permanently deleted ${deleted} records`);
  };

  const allSelected = filteredRecords.length > 0 && selectedIds.size === filteredRecords.length;
  const someSelected = selectedIds.size > 0;

  return (
    <AppLayout>
      <PageHeader
        title="Records Recycle Bin"
        subtitle={`${deletedRecords?.length || 0} deleted records`}
        showBack
      />

      <div className="px-4 py-6 space-y-4">
        {/* Info Banner */}
        <Card className="bg-warning/5 border-warning/20">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Deleted records and their files are kept for 90 days before being permanently removed.
              You can restore them anytime before that.
            </p>
          </CardContent>
        </Card>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search deleted records..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Bulk Actions Bar */}
        {filteredRecords.length > 0 && (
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
                  disabled={restoreRecord.isPending}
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

        {/* Deleted Records List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4 h-20" />
              </Card>
            ))}
          </div>
        ) : filteredRecords.length > 0 ? (
          <div className="space-y-3">
            {filteredRecords.map((record) => (
              <Card 
                key={record.id} 
                className={`border-dashed transition-colors ${selectedIds.has(record.id) ? 'bg-accent/50 border-primary/50' : ''}`}
              >
                <CardContent className="p-3">
                  <div className="flex items-start gap-3">
                    {/* Checkbox */}
                    <button
                      onClick={() => toggleSelect(record.id)}
                      className="mt-0.5 flex-shrink-0"
                    >
                      {selectedIds.has(record.id) ? (
                        <CheckSquare className="w-5 h-5 text-primary" />
                      ) : (
                        <Square className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      {/* Title Row */}
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-foreground truncate">
                          {record.title}
                        </h3>
                        {record.file_url && (
                          <Paperclip className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                        )}
                      </div>
                      
                      {/* Description */}
                      {record.description && (
                        <p className="text-sm text-muted-foreground line-clamp-1 opacity-70 mb-1">
                          {record.description}
                        </p>
                      )}
                      
                      {/* Meta Row */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          {record.record_type.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Deleted {format(new Date(record.deleted_at!), "MMM d, yyyy")}
                        </span>
                        <span className="text-xs text-destructive font-medium">
                          {getDaysRemaining(record.deleted_at!)}d left
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleRestore(record.id)}
                        disabled={restoreRecord.isPending}
                        title="Restore"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => openDeleteConfirm(record)}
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
            title="No matching records"
            description="Try adjusting your search query"
          />
        ) : (
          <EmptyState
            icon={Trash2}
            title="Recycle bin is empty"
            description="Deleted records will appear here"
          />
        )}
      </div>

      {/* Single Delete Confirmation */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => {
        if (!open) {
          setDeleteConfirmId(null);
          setDeletingRecord(null);
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete Record?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The record "{deletingRecord?.title}" 
              {deletingRecord?.file_url && " and its attached file"} will be permanently removed.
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
            <AlertDialogTitle>Permanently Delete {selectedIds.size} Records?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All selected records and their attached files will be permanently removed.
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

export default RecordsRecycleBin;
