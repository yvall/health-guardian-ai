import { useState } from 'react';
import { format } from 'date-fns';
import { Share2, Trash2, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useDeleteJournalSummary, useMarkSummaryRead } from '@/hooks/useJournalSummaries';

interface JournalSummaryCardProps {
  summary: {
    id: string;
    content: string;
    period_start: string;
    period_end: string;
    journal_count: number;
    is_read: boolean;
    created_at: string;
  };
}

// Strip markdown formatting from AI-generated content
function formatSummaryContent(content: string): string {
  return content
    .replace(/^###?\s+/gm, '') // Remove ### and ## headers
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Remove **bold**
    .replace(/\*([^*]+)\*/g, '$1') // Remove *italic*
    .replace(/^[-*]\s+/gm, '• ') // Convert list markers to bullets
    .trim();
}

export function JournalSummaryCard({ summary }: JournalSummaryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { toast } = useToast();
  const deleteSummary = useDeleteJournalSummary();
  const markRead = useMarkSummaryRead();

  const handleExpand = () => {
    setExpanded(!expanded);
    if (!summary.is_read && !expanded) {
      markRead.mutate(summary.id);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: `Journal Summary: ${format(new Date(summary.period_start), 'MMM d')} - ${format(new Date(summary.period_end), 'MMM d, yyyy')}`,
      text: summary.content,
    };

    if (navigator.share && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        toast({
          title: 'Shared!',
          description: 'Your journal summary has been shared.',
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Share failed:', err);
        }
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(summary.content);
        toast({
          title: 'Copied to clipboard',
          description: 'Your summary has been copied. You can now paste it anywhere.',
        });
      } catch {
        toast({
          title: 'Unable to share',
          description: 'Your browser does not support sharing.',
          variant: 'destructive',
        });
      }
    }
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this summary?')) {
      deleteSummary.mutate(summary.id);
    }
  };

  const periodLabel = `${format(new Date(summary.period_start), 'MMM d')} - ${format(new Date(summary.period_end), 'MMM d, yyyy')}`;

  return (
    <Card className={`transition-all ${!summary.is_read ? 'ring-2 ring-primary/50' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">AI Summary</CardTitle>
              {!summary.is_read && (
                <Badge variant="secondary" className="text-xs">New</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{periodLabel}</p>
            <p className="text-xs text-muted-foreground">
              Based on {summary.journal_count} journal {summary.journal_count === 1 ? 'entry' : 'entries'}
            </p>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={handleShare} className="h-8 w-8">
              <Share2 className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleDelete} 
              className="h-8 w-8 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div 
          className={`prose prose-sm dark:prose-invert max-w-none ${!expanded ? 'line-clamp-3' : ''}`}
        >
          <div className="whitespace-pre-wrap text-sm">{formatSummaryContent(summary.content)}</div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleExpand}
          className="mt-2 w-full"
        >
          {expanded ? (
            <>
              <ChevronUp className="mr-1 h-4 w-4" />
              Show less
            </>
          ) : (
            <>
              <ChevronDown className="mr-1 h-4 w-4" />
              Read more
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
