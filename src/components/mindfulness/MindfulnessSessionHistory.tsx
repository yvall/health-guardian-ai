import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, Timer, Wind, Heart, Eye, Clock } from "lucide-react";
import { useMindfulnessSessions, MindfulnessSession } from "@/hooks/useMindfulnessSessions";
import { Skeleton } from "@/components/ui/skeleton";
import { format, formatDistanceToNow } from "date-fns";

const SESSION_TYPE_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  meditation: { label: "Meditation", icon: Timer, color: "bg-purple-500/10 text-purple-500" },
  breathing: { label: "Breathing", icon: Wind, color: "bg-blue-500/10 text-blue-500" },
  grounding: { label: "Grounding", icon: Heart, color: "bg-green-500/10 text-green-500" },
  body_scan: { label: "Body Scan", icon: Eye, color: "bg-amber-500/10 text-amber-500" },
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

function SessionItem({ session }: { session: MindfulnessSession }) {
  const config = SESSION_TYPE_CONFIG[session.session_type] || SESSION_TYPE_CONFIG.meditation;
  const Icon = config.icon;

  return (
    <div className="flex items-center gap-3 py-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${config.color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{config.label}</span>
          {session.ambient_sound && (
            <Badge variant="outline" className="text-xs">
              {session.ambient_sound}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          <span>{formatDuration(session.duration_seconds)}</span>
          <span>•</span>
          <span>{formatDistanceToNow(new Date(session.completed_at), { addSuffix: true })}</span>
        </div>
      </div>
    </div>
  );
}

export function MindfulnessSessionHistory() {
  const { data: sessions, isLoading } = useMindfulnessSessions(10);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasSessions = sessions && sessions.length > 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="w-5 h-5 text-muted-foreground" />
          Recent Sessions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hasSessions ? (
          <ScrollArea className="h-[200px]">
            <div className="divide-y">
              {sessions.map((session) => (
                <SessionItem key={session.id} session={session} />
              ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <Timer className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No sessions yet</p>
            <p className="text-xs">Complete a mindfulness exercise to track your progress</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
