import { useState } from 'react';
import { Sparkles, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { useJournalSummaries, useGenerateJournalSummary } from '@/hooks/useJournalSummaries';
import { JournalSummaryCard } from './JournalSummaryCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { format, subMonths } from 'date-fns';

export function JournalSummariesList() {
  const { data: summaries, isLoading } = useJournalSummaries();
  const generateSummary = useGenerateJournalSummary();
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: subMonths(new Date(), 1),
    to: new Date(),
  });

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
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Your Summaries</h3>
        <Dialog open={showGenerateDialog} onOpenChange={(open) => {
          if (open) {
            setDateRange({ from: subMonths(new Date(), 1), to: new Date() });
          }
          setShowGenerateDialog(open);
        }}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1 h-4 w-4" />
              Generate Summary
            </Button>
          </DialogTrigger>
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
      </div>

      {!summaries || summaries.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No Summaries Yet</CardTitle>
            <CardDescription>
              AI summaries will be generated automatically based on your settings, or you can create one manually.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => setShowGenerateDialog(true)}>
              <Sparkles className="mr-2 h-4 w-4" />
              Create Your First Summary
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {summaries.map((summary) => (
            <JournalSummaryCard key={summary.id} summary={summary} />
          ))}
        </div>
      )}
    </div>
  );
}
