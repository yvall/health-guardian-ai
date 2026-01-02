import { useState } from "react";
import { Link2, ExternalLink, Trash2, XCircle, Clock, Eye, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useMedicalRecordShares, useRevokeShareLink, useDeleteShareLink, getShareUrl } from "@/hooks/useMedicalRecordShares";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { toast } from "sonner";
import { format, isPast } from "date-fns";

export function SharedLinksManager() {
  const { data: shares, isLoading: sharesLoading } = useMedicalRecordShares();
  const { data: records, isLoading: recordsLoading } = useMedicalRecords();
  const revokeShare = useRevokeShareLink();
  const deleteShare = useDeleteShareLink();
  
  const [expanded, setExpanded] = useState(false);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isLoading = sharesLoading || recordsLoading;

  const getRecordTitle = (recordId: string) => {
    return records?.find((r) => r.id === recordId)?.title || "Unknown Record";
  };

  const activeShares = shares?.filter(
    (s) => !s.is_revoked && !isPast(new Date(s.expires_at)) && (s.max_accesses === null || s.access_count < s.max_accesses)
  ) || [];

  const expiredOrRevokedShares = shares?.filter(
    (s) => s.is_revoked || isPast(new Date(s.expires_at)) || (s.max_accesses !== null && s.access_count >= s.max_accesses)
  ) || [];

  const handleCopyLink = (token: string) => {
    navigator.clipboard.writeText(getShareUrl(token));
    toast.success("Link copied to clipboard");
  };

  const handleRevoke = async () => {
    if (!confirmRevokeId) return;
    try {
      await revokeShare.mutateAsync(confirmRevokeId);
      toast.success("Share link revoked");
    } catch {
      toast.error("Failed to revoke link");
    }
    setConfirmRevokeId(null);
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteShare.mutateAsync(confirmDeleteId);
      toast.success("Share link deleted");
    } catch {
      toast.error("Failed to delete link");
    }
    setConfirmDeleteId(null);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-6 w-32 mb-3" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  const totalShares = (shares?.length || 0);

  return (
    <>
      <Card>
        <CardContent className="p-4">
          <div 
            className="flex items-center justify-between cursor-pointer" 
            onClick={() => setExpanded(!expanded)}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Link2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <Label className="font-medium cursor-pointer">Shared Medical Records</Label>
                <p className="text-sm text-muted-foreground">
                  {activeShares.length} active link{activeShares.length !== 1 ? "s" : ""}
                  {expiredOrRevokedShares.length > 0 && ` • ${expiredOrRevokedShares.length} expired/revoked`}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon">
              {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </Button>
          </div>

          {expanded && (
            <div className="mt-4 space-y-4">
              {totalShares === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No shared links. Share medical records from the Records page.
                </p>
              ) : (
                <>
                  {/* Active Shares */}
                  {activeShares.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">Active Links</h4>
                      {activeShares.map((share) => (
                        <div
                          key={share.id}
                          className="p-3 rounded-lg bg-muted/50 border border-border/50 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                                <span className="text-sm font-medium truncate">
                                  {getRecordTitle(share.record_id)}
                                </span>
                              </div>
                              {share.recipient_name && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Shared with: {share.recipient_name}
                                </p>
                              )}
                            </div>
                            <Badge variant="outline" className="shrink-0 bg-success/10 text-success border-success/20">
                              Active
                            </Badge>
                          </div>
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Expires: {format(new Date(share.expires_at), "MMM d, yyyy")}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {share.access_count} view{share.access_count !== 1 ? "s" : ""}
                              {share.max_accesses && ` / ${share.max_accesses}`}
                            </span>
                          </div>

                          <div className="flex gap-2 pt-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              onClick={() => handleCopyLink(share.share_token)}
                            >
                              <ExternalLink className="w-3 h-3" />
                              Copy Link
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 text-destructive hover:text-destructive"
                              onClick={() => setConfirmRevokeId(share.id)}
                            >
                              <XCircle className="w-3 h-3" />
                              Revoke
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Expired/Revoked Shares */}
                  {expiredOrRevokedShares.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-muted-foreground">Expired / Revoked</h4>
                      {expiredOrRevokedShares.map((share) => (
                        <div
                          key={share.id}
                          className="p-3 rounded-lg bg-muted/30 border border-border/30 space-y-2 opacity-70"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                                <span className="text-sm font-medium truncate">
                                  {getRecordTitle(share.record_id)}
                                </span>
                              </div>
                            </div>
                            <Badge variant="secondary" className="shrink-0">
                              {share.is_revoked ? "Revoked" : "Expired"}
                            </Badge>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {share.access_count} view{share.access_count !== 1 ? "s" : ""}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs gap-1 text-destructive hover:text-destructive"
                              onClick={() => setConfirmDeleteId(share.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revoke Confirmation */}
      <AlertDialog open={!!confirmRevokeId} onOpenChange={() => setConfirmRevokeId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke Share Link?</AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately disable the share link. The recipient will no longer be able to access the record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRevoke} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Share Link?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the share link record. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
