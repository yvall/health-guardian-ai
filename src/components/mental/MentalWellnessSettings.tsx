import { useState, useEffect } from 'react';
import { Settings, ChevronRight, Sparkles, FileText } from 'lucide-react';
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
import { Card, CardContent } from '@/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  useJournalSummarySettings,
  useUpdateJournalSummarySettings,
  SummaryFrequency,
} from '@/hooks/useJournalSummaries';
import { useUserSettings, useUpdateUserSettings } from '@/hooks/useUserSettings';

export function MentalWellnessSettings() {
  const { data: summarySettings, isLoading: summaryLoading } = useJournalSummarySettings();
  const updateSummarySettings = useUpdateJournalSummarySettings();
  const { data: userSettings, isLoading: userSettingsLoading } = useUserSettings();
  const updateUserSettings = useUpdateUserSettings();

  const [open, setOpen] = useState(false);
  const [journalExpanded, setJournalExpanded] = useState(false);
  
  // Journal Summary settings local state
  const [frequency, setFrequency] = useState<SummaryFrequency>('monthly');
  const [summaryOptIn, setSummaryOptIn] = useState(true);
  
  // Mood Predictions local state
  const [moodPredictionsEnabled, setMoodPredictionsEnabled] = useState(true);

  useEffect(() => {
    if (summarySettings) {
      setFrequency(summarySettings.frequency || 'monthly');
      setSummaryOptIn(summarySettings.opt_in ?? true);
    }
  }, [summarySettings]);

  useEffect(() => {
    if (userSettings) {
      setMoodPredictionsEnabled(userSettings.mood_predictions_enabled ?? true);
    }
  }, [userSettings]);

  const handleSave = async () => {
    // Save journal summary settings
    await updateSummarySettings.mutateAsync({ 
      frequency, 
      opt_in: summaryOptIn 
    });
    
    // Save mood predictions setting
    await updateUserSettings.mutateAsync({ 
      mood_predictions_enabled: moodPredictionsEnabled 
    });
    
    setOpen(false);
  };

  const isLoading = summaryLoading || userSettingsLoading;
  const isSaving = updateSummarySettings.isPending || updateUserSettings.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9">
          <Settings className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Configure your mental wellness preferences
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Mood Predictions Toggle */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div className="space-y-0.5">
                    <Label htmlFor="mood-predictions" className="font-medium">AI Mood Predictions</Label>
                    <p className="text-xs text-muted-foreground">
                      Get AI-powered predictions of your future mood
                    </p>
                  </div>
                </div>
                <Switch
                  id="mood-predictions"
                  checked={moodPredictionsEnabled}
                  onCheckedChange={setMoodPredictionsEnabled}
                  disabled={isLoading}
                />
              </div>
            </CardContent>
          </Card>

          {/* AI Journal Summary Settings - Collapsible Sub-item */}
          <Card>
            <Collapsible open={journalExpanded} onOpenChange={setJournalExpanded}>
              <CollapsibleTrigger asChild>
                <CardContent className="p-4 cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-blue-500" />
                      </div>
                      <div className="space-y-0.5">
                        <Label className="font-medium cursor-pointer">AI Journal Summaries</Label>
                        <p className="text-xs text-muted-foreground">
                          Automatic summaries of your journal entries
                        </p>
                      </div>
                    </div>
                    <ChevronRight 
                      className={`w-5 h-5 text-muted-foreground transition-transform ${
                        journalExpanded ? 'rotate-90' : ''
                      }`} 
                    />
                  </div>
                </CardContent>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-4 pb-4 space-y-4 border-t border-border/50 pt-4 ml-12">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="summary-opt-in">Enable AI Summaries</Label>
                      <p className="text-xs text-muted-foreground">
                        Automatically generate summaries of your journals
                      </p>
                    </div>
                    <Switch
                      id="summary-opt-in"
                      checked={summaryOptIn}
                      onCheckedChange={setSummaryOptIn}
                      disabled={isLoading}
                    />
                  </div>

                  {summaryOptIn && (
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
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
