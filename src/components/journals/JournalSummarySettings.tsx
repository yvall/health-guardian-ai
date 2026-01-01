import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  useJournalSummarySettings,
  useUpdateJournalSummarySettings,
  SummaryFrequency,
} from '@/hooks/useJournalSummaries';

export function JournalSummarySettings() {
  const { data: settings, isLoading } = useJournalSummarySettings();
  const updateSettings = useUpdateJournalSummarySettings();
  const [open, setOpen] = useState(false);
  const [frequency, setFrequency] = useState<SummaryFrequency>('monthly');
  const [optIn, setOptIn] = useState(true);

  useEffect(() => {
    if (settings) {
      setFrequency(settings.frequency || 'monthly');
      setOptIn(settings.opt_in ?? true);
    }
  }, [settings]);

  const handleSave = () => {
    updateSettings.mutate({ frequency, opt_in: optIn });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9">
          <Settings className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>AI Journal Summary Settings</DialogTitle>
          <DialogDescription>
            Configure how often AI summaries of your journal entries are generated.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="opt-in">Enable AI Summaries</Label>
              <p className="text-sm text-muted-foreground">
                Automatically generate summaries of your journals
              </p>
            </div>
            <Switch
              id="opt-in"
              checked={optIn}
              onCheckedChange={setOptIn}
              disabled={isLoading}
            />
          </div>

          {optIn && (
            <div className="space-y-2">
              <Label htmlFor="frequency">Summary Frequency</Label>
              <Select
                value={frequency}
                onValueChange={(value) => setFrequency(value as SummaryFrequency)}
                disabled={isLoading}
              >
                <SelectTrigger id="frequency">
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Every 2 Weeks</SelectItem>
                  <SelectItem value="monthly">Monthly (Recommended)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Summaries will be created automatically based on this schedule.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updateSettings.isPending}>
            {updateSettings.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
