import { Trash2, RotateCcw, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { useDeletedJournals, useRestoreJournal, usePermanentDeleteJournal } from "@/hooks/useJournals";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";

const JournalRecycleBin = () => {
  const { t } = useTranslation();
  const { data: deletedJournals, isLoading } = useDeletedJournals();
  const restoreJournal = useRestoreJournal();
  const permanentDelete = usePermanentDeleteJournal();

  const handleRestore = async (id: string) => {
    try {
      await restoreJournal.mutateAsync(id);
      toast.success("Journal restored");
    } catch (error) {
      toast.error("Failed to restore journal");
    }
  };

  const handlePermanentDelete = async (id: string) => {
    try {
      await permanentDelete.mutateAsync(id);
      toast.success("Journal permanently deleted");
    } catch (error) {
      toast.error("Failed to delete journal");
    }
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
        title={t("journals.recycleBin")}
        subtitle={t("common.noData")}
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

        {/* Deleted Journals List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4 h-20" />
              </Card>
            ))}
          </div>
        ) : deletedJournals && deletedJournals.length > 0 ? (
          <div className="space-y-3">
            {deletedJournals.map((journal) => (
              <Card key={journal.id} className="border-dashed">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium text-foreground truncate opacity-70">
                          {journal.title}
                        </h3>
                        <span className="text-xs text-destructive ml-2 flex-shrink-0">
                          {getDaysRemaining(journal.deleted_at!)} days left
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-1 opacity-70">
                        {journal.content}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Deleted on {format(new Date(journal.deleted_at!), "MMM d, yyyy")}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={() => handleRestore(journal.id)}
                        disabled={restoreJournal.isPending}
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-destructive hover:text-destructive"
                        onClick={() => handlePermanentDelete(journal.id)}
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
            description="Deleted journals will appear here"
          />
        )}
      </div>
    </AppLayout>
  );
};

export default JournalRecycleBin;
