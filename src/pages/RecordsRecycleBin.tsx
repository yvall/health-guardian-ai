import { useState } from "react";
import { Trash2, RotateCcw, AlertCircle, Paperclip } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

  const handleRestore = async (id: string) => {
    try {
      await restoreRecord.mutateAsync(id);
      toast.success("Record restored");
    } catch (error) {
      toast.error("Failed to restore record");
    }
  };

  const handlePermanentDelete = async () => {
    if (!deletingRecord) return;
    
    try {
      // Delete the file from storage if it exists
      if (deletingRecord.file_url) {
        await deleteFile(deletingRecord.file_url);
      }
      await permanentDelete.mutateAsync(deletingRecord.id);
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

        {/* Deleted Records List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4 h-20" />
              </Card>
            ))}
          </div>
        ) : deletedRecords && deletedRecords.length > 0 ? (
          <div className="space-y-3">
            {deletedRecords.map((record) => (
              <Card key={record.id} className="border-dashed">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-foreground truncate opacity-70">
                          {record.title}
                        </h3>
                        {record.file_url && (
                          <Paperclip className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="text-xs text-destructive ml-auto flex-shrink-0">
                          {getDaysRemaining(record.deleted_at!)} days left
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-1 opacity-70">
                        {record.description || "No description"}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs opacity-70">
                          {record.record_type.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Deleted on {format(new Date(record.deleted_at!), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={() => handleRestore(record.id)}
                        disabled={restoreRecord.isPending}
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-destructive hover:text-destructive"
                        onClick={() => openDeleteConfirm(record)}
                        disabled={permanentDelete.isPending}
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Trash2}
            title="Recycle bin is empty"
            description="Deleted records will appear here"
          />
        )}
      </div>

      {/* Permanent Delete Confirmation */}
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
    </AppLayout>
  );
};

export default RecordsRecycleBin;
