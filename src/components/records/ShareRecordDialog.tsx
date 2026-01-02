import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Check, Link2, Clock, Users, Mail, User, Share2, Trash2, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { format } from "date-fns";
import { 
  useCreateShareLink, 
  useMedicalRecordShares, 
  useRevokeShareLink,
  useDeleteShareLink,
  getShareUrl 
} from "@/hooks/useMedicalRecordShares";

interface ShareRecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: {
    id: string;
    title: string;
  } | null;
}

export function ShareRecordDialog({ open, onOpenChange, record }: ShareRecordDialogProps) {
  const { t } = useTranslation();
  const [expiresInHours, setExpiresInHours] = useState("24");
  const [maxAccesses, setMaxAccesses] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const { data: existingShares, isLoading } = useMedicalRecordShares(record?.id);
  const createShare = useCreateShareLink();
  const revokeShare = useRevokeShareLink();
  const deleteShare = useDeleteShareLink();

  const handleCreateShare = async () => {
    if (!record) return;

    try {
      const share = await createShare.mutateAsync({
        recordId: record.id,
        expiresInHours: parseInt(expiresInHours),
        maxAccesses: maxAccesses ? parseInt(maxAccesses) : null,
        recipientName: recipientName || undefined,
        recipientEmail: recipientEmail || undefined,
      });

      const url = getShareUrl(share.share_token);
      await navigator.clipboard.writeText(url);
      toast.success("Share link created and copied to clipboard!");

      // Reset form
      setRecipientName("");
      setRecipientEmail("");
      setMaxAccesses("");
    } catch (error) {
      toast.error("Failed to create share link");
    }
  };

  const handleCopyLink = async (token: string) => {
    const url = getShareUrl(token);
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleRevoke = async (shareId: string) => {
    try {
      await revokeShare.mutateAsync(shareId);
      toast.success("Share link revoked");
    } catch (error) {
      toast.error("Failed to revoke share link");
    }
  };

  const handleDelete = async (shareId: string) => {
    try {
      await deleteShare.mutateAsync(shareId);
      toast.success("Share link deleted");
    } catch (error) {
      toast.error("Failed to delete share link");
    }
  };

  const activeShares = existingShares?.filter(s => !s.is_revoked && new Date(s.expires_at) > new Date()) || [];
  const expiredOrRevokedShares = existingShares?.filter(s => s.is_revoked || new Date(s.expires_at) <= new Date()) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share Medical Record
          </DialogTitle>
          <DialogDescription>
            {record?.title}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Create New Share */}
          <div className="space-y-4">
            <h3 className="font-medium text-sm text-foreground">Create New Share Link</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expires" className="flex items-center gap-1 text-xs">
                  <Clock className="w-3 h-3" />
                  Expires in
                </Label>
                <Select value={expiresInHours} onValueChange={setExpiresInHours}>
                  <SelectTrigger id="expires">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 hour</SelectItem>
                    <SelectItem value="6">6 hours</SelectItem>
                    <SelectItem value="24">24 hours</SelectItem>
                    <SelectItem value="72">3 days</SelectItem>
                    <SelectItem value="168">7 days</SelectItem>
                    <SelectItem value="720">30 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxAccesses" className="flex items-center gap-1 text-xs">
                  <Users className="w-3 h-3" />
                  Max views
                </Label>
                <Input
                  id="maxAccesses"
                  type="number"
                  min="1"
                  placeholder="Unlimited"
                  value={maxAccesses}
                  onChange={(e) => setMaxAccesses(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipientName" className="flex items-center gap-1 text-xs">
                <User className="w-3 h-3" />
                Recipient name (optional)
              </Label>
              <Input
                id="recipientName"
                placeholder="Dr. Smith"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipientEmail" className="flex items-center gap-1 text-xs">
                <Mail className="w-3 h-3" />
                Recipient email (optional)
              </Label>
              <Input
                id="recipientEmail"
                type="email"
                placeholder="doctor@hospital.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
              />
            </div>

            <Button 
              onClick={handleCreateShare} 
              disabled={createShare.isPending}
              className="w-full"
            >
              <Link2 className="w-4 h-4 mr-2" />
              {createShare.isPending ? "Creating..." : "Create Share Link"}
            </Button>
          </div>

          {/* Active Share Links */}
          {activeShares.length > 0 && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-medium text-sm text-foreground">Active Share Links</h3>
                {activeShares.map((share) => (
                  <div key={share.id} className="p-3 bg-muted/50 rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {share.recipient_name && (
                          <Badge variant="secondary" className="text-xs">
                            {share.recipient_name}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {share.access_count} views
                          {share.max_accesses && ` / ${share.max_accesses} max`}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Expires {format(new Date(share.expires_at), "MMM d, h:mm a")}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleCopyLink(share.share_token)}
                      >
                        {copiedToken === share.share_token ? (
                          <Check className="w-3 h-3 mr-1" />
                        ) : (
                          <Copy className="w-3 h-3 mr-1" />
                        )}
                        Copy
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRevoke(share.id)}
                        disabled={revokeShare.isPending}
                      >
                        <XCircle className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Expired/Revoked Links */}
          {expiredOrRevokedShares.length > 0 && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-medium text-sm text-muted-foreground">Expired / Revoked Links</h3>
                {expiredOrRevokedShares.slice(0, 3).map((share) => (
                  <div key={share.id} className="p-3 bg-muted/30 rounded-lg flex items-center justify-between opacity-60">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {share.is_revoked ? "Revoked" : "Expired"}
                      </Badge>
                      {share.recipient_name && (
                        <span className="text-xs text-muted-foreground">{share.recipient_name}</span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {share.access_count} views
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => handleDelete(share.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
