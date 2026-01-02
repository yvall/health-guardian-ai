import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { FileText, Calendar, User, Building2, AlertCircle, Download, Clock, Eye, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface SharedRecordData {
  record: {
    id: string;
    title: string;
    record_type: string;
    record_date: string | null;
    description: string | null;
    doctor_name: string | null;
    facility_name: string | null;
    signed_file_url: string | null;
    category: string | null;
    tags: string[] | null;
  };
  share_info: {
    recipient_name: string | null;
    expires_at: string;
    access_count: number;
    max_accesses: number | null;
  };
}

export default function SharedRecord() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedRecordData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecord = async () => {
      if (!token) {
        setError("Invalid share link");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `https://qqzeysevhnxyconudtib.supabase.co/functions/v1/access-shared-record?token=${token}`
        );

        const result = await response.json();

        if (!response.ok) {
          setError(result.error || "Failed to load shared record");
        } else {
          setData(result);
        }
      } catch (err) {
        console.error("Error fetching shared record:", err);
        setError("Failed to connect to server");
      } finally {
        setLoading(false);
      }
    };

    fetchRecord();
  }, [token]);

  const handleDownload = () => {
    if (data?.record.signed_file_url) {
      window.open(data.record.signed_file_url, "_blank");
    }
  };

  const formatRecordType = (type: string) => {
    return type.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-6 space-y-4">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <h1 className="text-xl font-semibold text-foreground">Access Denied</h1>
            <p className="text-muted-foreground">{error}</p>
            <p className="text-sm text-muted-foreground">
              If you believe this is an error, please contact the person who shared this record with you.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const { record, share_info } = data;

  return (
    <div className="min-h-screen bg-background">
      {/* Header Banner */}
      <div className="bg-primary/5 border-b border-primary/10 py-4 px-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-medium text-foreground">Securely Shared Medical Record</h2>
            <p className="text-sm text-muted-foreground">
              {share_info.recipient_name ? `Shared with ${share_info.recipient_name}` : "Shared via temporary link"}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Record Info Card */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl">{record.title}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary">{formatRecordType(record.record_type)}</Badge>
                    {record.category && (
                      <Badge variant="outline">{record.category}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Metadata */}
            <div className="grid grid-cols-2 gap-4">
              {record.record_date && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Date:</span>
                  <span className="text-foreground">
                    {format(new Date(record.record_date), "MMMM d, yyyy")}
                  </span>
                </div>
              )}
              {record.doctor_name && (
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Doctor:</span>
                  <span className="text-foreground">{record.doctor_name}</span>
                </div>
              )}
              {record.facility_name && (
                <div className="flex items-center gap-2 text-sm col-span-2">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Facility:</span>
                  <span className="text-foreground">{record.facility_name}</span>
                </div>
              )}
            </div>

            {/* Description */}
            {record.description && (
              <div className="pt-2 border-t border-border">
                <h3 className="text-sm font-medium text-foreground mb-2">Description</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {record.description}
                </p>
              </div>
            )}

            {/* Tags */}
            {record.tags && record.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {record.tags.map((tag, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* File Download */}
            {record.signed_file_url && (
              <div className="pt-4 border-t border-border">
                <Button onClick={handleDownload} className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  View / Download Attached File
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Share Info Card */}
        <Card className="bg-muted/30">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  Expires {format(new Date(share_info.expires_at), "MMM d, h:mm a")}
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Eye className="w-4 h-4" />
                  {share_info.access_count} view{share_info.access_count !== 1 ? "s" : ""}
                  {share_info.max_accesses && ` / ${share_info.max_accesses} max`}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Notice */}
        <p className="text-xs text-center text-muted-foreground">
          This record was shared securely via a temporary link. Access to this page is logged and limited.
        </p>
      </div>
    </div>
  );
}
