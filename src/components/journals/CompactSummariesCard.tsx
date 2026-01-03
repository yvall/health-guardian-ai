import { useState } from 'react';
import { FileText, ChevronRight, Plus, Loader2, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { useJournalSummaries, useGenerateJournalSummary } from '@/hooks/useJournalSummaries';
import { useNavigate } from 'react-router-dom';
import { format, subMonths } from 'date-fns';

export function CompactSummariesCard() {
  const { data: summaries, isLoading } = useJournalSummaries();
  const generateSummary = useGenerateJournalSummary();
  const navigate = useNavigate();
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: subMonths(new Date(), 1),
    to: new Date(),
  });

  const latestSummary = summaries?.[0];

  const handleGenerate = () => {
    generateSummary.mutate(
      {
        periodStart: dateRange.from.toISOString(),
        periodEnd: dateRange.to.toISOString(),
      },
      {
        onSuccess: () => setShowGenerateDialog(false),
      }
    );
  };

  if (isLoading) {
    return null;
  }

  return (
    <>
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            <div 
              className="flex-1 flex items-center gap-3 cursor-pointer"
              onClick={() => navigate('/mental/summaries')}
            >
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-sm text-foreground">Journal Summaries</h3>
                <p className="text-xs text-muted-foreground truncate">
                  {latestSummary 
                    ? `Latest: ${format(new Date(latestSummary.period_start), 'MMM d')} - ${format(new Date(latestSummary.period_end), 'MMM d')}`
                    : "Generate AI summaries from your journals"}
                </p>
              </div>
              {summaries && summaries.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {summaries.length}
                </Badge>
              )}
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
            <Button 
              size="sm" 
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setDateRange({ from: subMonths(new Date(), 1), to: new Date() });
                setShowGenerateDialog(true);
              }}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Generate Journal Summary</DialogTitle>
            <DialogDescription>
              Select a date range to generate an AI summary of your journal entries.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Calendar
                  mode="single"
                  selected={dateRange.from}
                  onSelect={(date) => date && setDateRange((prev) => ({ ...prev, from: date }))}
                  disabled={(date) => date > new Date()}
                  className="rounded-md border w-full"
                />
                <p className="text-sm text-muted-foreground">
                  Selected: {format(dateRange.from, 'PPP')}
                </p>
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Calendar
                  mode="single"
                  selected={dateRange.to}
                  onSelect={(date) => date && setDateRange((prev) => ({ ...prev, to: date }))}
                  disabled={(date) => date > new Date() || date < dateRange.from}
                  className="rounded-md border w-full"
                />
                <p className="text-sm text-muted-foreground">
                  Selected: {format(dateRange.to, 'PPP')}
                </p>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={generateSummary.isPending}>
              {generateSummary.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
