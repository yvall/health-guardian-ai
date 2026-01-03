import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { FileText, Calendar, User, Building2, AlertCircle, Download, Clock, Eye, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";

interface RecordItem {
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
}

interface SharedRecordData {
  record: RecordItem;
  records: RecordItem[];
  is_bundle: boolean;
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
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const response = await fetch(
          `${supabaseUrl}/functions/v1/access-shared-record?token=${token}`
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

  const formatRecordType = (type: string) => {
    return type.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader><Skeleton className="h-8 w-3/4" /></CardHeader>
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
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const { records, share_info, is_bundle } = data;

  const RecordCard = ({ record }: { record: RecordItem }) => (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-lg break-words">{record.title}</CardTitle>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant="secondary">{formatRecordType(record.record_type)}</Badge>
              {record.category && <Badge variant="outline">{record.category}</Badge>}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {record.record_date && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span>{format(new Date(record.record_date), "MMMM d, yyyy")}</span>
            </div>
          )}
          {record.doctor_name && (
            <div className="flex items-center gap-2 text-sm">
              <User className="w-4 h-4 text-muted-foreground" />
              <span>{record.doctor_name}</span>
            </div>
          )}
          {record.facility_name && (
            <div className="flex items-center gap-2 text-sm col-span-full">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              <span>{record.facility_name}</span>
            </div>
          )}
        </div>

        {record.description && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap border-t pt-3">
            {record.description}
          </p>
        )}

        {record.signed_file_url && (
          <Button onClick={() => window.open(record.signed_file_url!, "_blank")} className="w-full">
            <Download className="w-4 h-4 mr-2" />
            View / Download File
          </Button>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary/5 border-b border-primary/10 py-4 px-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-medium text-foreground">
              Securely Shared Medical Record{is_bundle ? "s" : ""}
            </h2>
            <p className="text-sm text-muted-foreground">
              {share_info.recipient_name ? `Shared with ${share_info.recipient_name}` : "Shared via temporary link"}
              {is_bundle && ` • ${records.length} records`}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {records.map((record, index) => (
          <div key={record.id}>
            {index > 0 && <Separator className="my-4" />}
            <RecordCard record={record} />
          </div>
        ))}

        <Card className="bg-muted/30">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between text-sm flex-wrap gap-2">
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
          </CardContent>
        </Card>

        <p className="text-xs text-center text-muted-foreground">
          This record was shared securely via a temporary link. Access is logged and limited.
        </p>
      </div>
    </div>
  );
}
