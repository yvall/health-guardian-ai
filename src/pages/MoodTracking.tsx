import { useState } from "react";
import { Heart, TrendingUp, Calendar, Edit2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useMoodEntries, useTodayMood, useAddMoodEntry, useUpdateMoodEntry, useDeleteMoodEntry } from "@/hooks/useMoodEntries";
import { toast } from "sonner";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const MoodTracking = () => {
  const { t } = useTranslation();
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  
  // Edit/Delete state
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [editForm, setEditForm] = useState({ mood: "", notes: "" });
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  
  const { data: moodEntries, isLoading } = useMoodEntries();
  const { data: todayMood } = useTodayMood();
  const addMoodEntry = useAddMoodEntry();
  const updateMoodEntry = useUpdateMoodEntry();
  const deleteMoodEntry = useDeleteMoodEntry();

  const moods = [
    { emoji: "😊", label: "Great", value: "great", score: 5, color: "#22c55e" },
    { emoji: "🙂", label: "Good", value: "good", score: 4, color: "#84cc16" },
    { emoji: "😐", label: "Okay", value: "okay", score: 3, color: "#eab308" },
    { emoji: "😔", label: "Low", value: "low", score: 2, color: "#f97316" },
    { emoji: "😢", label: "Sad", value: "sad", score: 1, color: "#ef4444" },
  ];

  const getMoodScore = (mood: string) => {
    return moods.find(m => m.value === mood)?.score || 3;
  };

  const getMoodEmoji = (mood: string) => {
    return moods.find(m => m.value === mood)?.emoji || "😐";
  };

  const getMoodColor = (mood: string) => {
    return moods.find(m => m.value === mood)?.color || "#eab308";
  };

  // Prepare chart data for last 7 days
  const getChartData = () => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayStart = startOfDay(date);
      const dayEnd = endOfDay(date);
      
      const dayEntries = moodEntries?.filter(entry => {
        const entryDate = new Date(entry.recorded_at);
        return entryDate >= dayStart && entryDate <= dayEnd;
      }) || [];
      
      const avgScore = dayEntries.length > 0
        ? dayEntries.reduce((sum, entry) => sum + getMoodScore(entry.mood), 0) / dayEntries.length
        : null;
      
      data.push({
        date: format(date, "EEE"),
        fullDate: format(date, "MMM d"),
        score: avgScore,
        entries: dayEntries.length,
      });
    }
    return data;
  };

  const handleSaveMood = async () => {
    if (!selectedMood) {
      toast.error("Please select a mood");
      return;
    }

    try {
      await addMoodEntry.mutateAsync({
        mood: selectedMood,
        notes: notes || null,
      });
      toast.success("Mood saved!");
      setSelectedMood(null);
      setNotes("");
    } catch (error) {
      toast.error("Failed to save mood");
    }
  };

  const openEditDialog = (entry: any) => {
    setEditingEntry(entry);
    setEditForm({
      mood: entry.mood,
      notes: entry.notes || "",
    });
  };

  const handleUpdateEntry = async () => {
    if (!editingEntry) return;
    try {
      await updateMoodEntry.mutateAsync({
        id: editingEntry.id,
        mood: editForm.mood,
        notes: editForm.notes || null,
      });
      toast.success("Mood entry updated");
      setEditingEntry(null);
    } catch (error) {
      toast.error("Failed to update mood entry");
    }
  };

  const handleDeleteEntry = async () => {
    if (!deletingEntryId) return;
    try {
      await deleteMoodEntry.mutateAsync(deletingEntryId);
      toast.success("Mood entry deleted");
      setDeletingEntryId(null);
    } catch (error) {
      toast.error("Failed to delete mood entry");
    }
  };

  const chartData = getChartData();
  const recentEntries = moodEntries?.slice(0, 10) || [];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length && payload[0].value !== null) {
      const moodValue = Math.round(payload[0].value);
      const mood = moods.find(m => m.score === moodValue);
      return (
        <div className="bg-popover border rounded-lg shadow-lg p-3">
          <p className="font-medium">{payload[0].payload.fullDate}</p>
          <p className="text-2xl">{mood?.emoji}</p>
          <p className="text-sm text-muted-foreground">{mood?.label}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <AppLayout>
      <PageHeader
        title={t("mood.title")}
        subtitle={t("mood.subtitle")}
        showBack
      />

      <div className="px-4 py-6 space-y-6">
        {/* Record Today's Mood */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Heart className="w-5 h-5 text-pink-500" />
              How are you feeling?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center gap-3">
              {moods.map((mood) => (
                <button
                  key={mood.value}
                  onClick={() => setSelectedMood(mood.value)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                    selectedMood === mood.value
                      ? "bg-primary/20 ring-2 ring-primary scale-110"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="text-3xl">{mood.emoji}</span>
                  <span className="text-xs text-muted-foreground">{mood.label}</span>
                </button>
              ))}
            </div>
            
            <Textarea
              placeholder="Add a note about how you're feeling... (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
            
            <Button 
              className="w-full" 
              onClick={handleSaveMood}
              disabled={!selectedMood || addMoodEntry.isPending}
            >
              {addMoodEntry.isPending ? "Saving..." : "Save Mood"}
            </Button>
          </CardContent>
        </Card>

        {/* Weekly Mood Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Weekly Mood Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      axisLine={{ stroke: 'hsl(var(--border))' }}
                    />
                    <YAxis 
                      domain={[1, 5]} 
                      ticks={[1, 2, 3, 4, 5]}
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      axisLine={{ stroke: 'hsl(var(--border))' }}
                      tickFormatter={(value) => moods.find(m => m.score === value)?.emoji || ""}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      fill="url(#moodGradient)"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Entries */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              Recent Entries
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : recentEntries.length > 0 ? (
              <div className="space-y-3">
                {recentEntries.map((entry) => (
                  <div 
                    key={entry.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                      style={{ backgroundColor: `${getMoodColor(entry.mood)}20` }}
                    >
                      {getMoodEmoji(entry.mood)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium capitalize">{entry.mood}</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(entry.recorded_at), "MMM d, h:mm a")}
                        </span>
                      </div>
                      {entry.notes && (
                        <p className="text-sm text-muted-foreground mt-1 truncate">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditDialog(entry)}
                      >
                        <Edit2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setDeletingEntryId(entry.id)}
                      >
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No mood entries yet. Start tracking how you feel!
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingEntry} onOpenChange={() => setEditingEntry(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Mood Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Mood</Label>
              <div className="flex justify-center gap-3">
                {moods.map((mood) => (
                  <button
                    key={mood.value}
                    onClick={() => setEditForm({ ...editForm, mood: mood.value })}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                      editForm.mood === mood.value
                        ? "bg-primary/20 ring-2 ring-primary scale-110"
                        : "hover:bg-muted"
                    }`}
                  >
                    <span className="text-3xl">{mood.emoji}</span>
                    <span className="text-xs text-muted-foreground">{mood.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                placeholder="Add a note about how you're feeling..."
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                rows={3}
              />
            </div>
            <Button 
              className="w-full" 
              onClick={handleUpdateEntry}
              disabled={!editForm.mood || updateMoodEntry.isPending}
            >
              {updateMoodEntry.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingEntryId} onOpenChange={() => setDeletingEntryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Mood Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this mood entry.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteEntry}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default MoodTracking;
