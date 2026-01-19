import { useState } from "react";
import { Download, Share2, FileText, Target, Sparkles, TrendingUp, Calendar, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useGoalHistory, useActiveGoals } from "@/hooks/useWellnessGamification";
import { useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { useMoodEntries } from "@/hooks/useMoodEntries";
import { useGoalStreak } from "@/hooks/useGoalStreak";
import { useProfile } from "@/hooks/useProfile";
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { toast } from "sonner";
import jsPDF from "jspdf";

const moodValues: Record<string, number> = {
  great: 5,
  good: 4,
  okay: 3,
  low: 2,
  sad: 1,
};

const moodLabels: Record<number, string> = {
  5: "Great",
  4: "Good",
  3: "Okay",
  2: "Low",
  1: "Sad",
};

const categoryLabels: Record<string, string> = {
  mindfulness: "Mindfulness",
  activity: "Activity",
  social: "Social",
  rest: "Rest",
  reflection: "Reflection",
  other: "Other",
};

export function MonthlyWellnessReport() {
  const [open, setOpen] = useState(false);
  const [selectedMonthOffset, setSelectedMonthOffset] = useState(0); // 0 = current month, 1 = last month, etc.
  
  const { data: goals = [] } = useGoalHistory();
  const { data: activeGoals = [] } = useActiveGoals();
  const { data: suggestions = [] } = useSuggestionHistory();
  const { data: moodEntries = [] } = useMoodEntries();
  const { data: streakData } = useGoalStreak();
  const { data: profile } = useProfile();

  // Calculate date range based on selected month
  const targetDate = subMonths(new Date(), selectedMonthOffset);
  const startDate = startOfMonth(targetDate);
  const endDate = endOfMonth(targetDate);
  const monthLabel = format(startDate, "MMMM yyyy");
  const isCurrentMonth = selectedMonthOffset === 0;

  // Filter goals that were active during the selected month
  // A goal is relevant if it was created before end of month AND (end_date is null OR end_date >= start of month)
  const monthlyGoals = goals.filter(g => {
    const created = new Date(g.created_at);
    const goalEnd = g.end_date ? new Date(g.end_date) : null;
    
    // Goal was created before or during the month
    const createdBeforeMonthEnd = created <= endDate;
    // Goal ends after the start of the month (or has no end date)
    const activeInMonth = !goalEnd || goalEnd >= startDate;
    
    return createdBeforeMonthEnd && activeInMonth;
  });

  const completedGoals = monthlyGoals.filter(g => g.is_completed);
  const incompleteGoals = monthlyGoals.filter(g => !g.is_completed);
  const goalSuccessRate = monthlyGoals.length > 0 
    ? Math.round((completedGoals.length / monthlyGoals.length) * 100) 
    : 0;

  // Filter suggestions for the selected month
  const monthlySuggestions = suggestions.filter(s => {
    const created = new Date(s.created_at);
    return isWithinInterval(created, { start: startDate, end: endDate });
  });

  const completedSuggestions = monthlySuggestions.filter(s => s.status === "completed");
  const declinedSuggestions = monthlySuggestions.filter(s => s.status === "declined");
  const pendingSuggestions = monthlySuggestions.filter(s => s.status === "pending");
  const acceptedSuggestions = monthlySuggestions.filter(s => s.status === "accepted");
  
  const suggestionSuccessRate = monthlySuggestions.length > 0 
    ? Math.round((completedSuggestions.length / monthlySuggestions.length) * 100) 
    : 0;

  const monthlyMoods = moodEntries.filter(m => {
    const recorded = new Date(m.recorded_at);
    return isWithinInterval(recorded, { start: startDate, end: endDate });
  });
  
  const avgMood = monthlyMoods.length > 0
    ? monthlyMoods.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / monthlyMoods.length
    : 0;

  // Category breakdown
  const categoryStats = ["mindfulness", "activity", "social", "rest", "reflection"].map(cat => {
    const catGoals = monthlyGoals.filter(g => g.category === cat);
    const catCompleted = catGoals.filter(g => g.is_completed).length;
    return { category: cat, completed: catCompleted, total: catGoals.length };
  }).filter(c => c.total > 0);

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    // Header
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229);
    doc.text("Monthly Wellness Report", pageWidth / 2, y, { align: "center" });
    y += 10;

    doc.setFontSize(14);
    doc.setTextColor(100);
    doc.text(monthLabel, pageWidth / 2, y, { align: "center" });
    y += 8;

    if (profile?.full_name) {
      doc.setFontSize(12);
      doc.text(`Prepared for: ${profile.full_name}`, pageWidth / 2, y, { align: "center" });
      y += 6;
    }

    doc.setFontSize(10);
    doc.text(`Generated: ${format(new Date(), "MMMM d, yyyy")}`, pageWidth / 2, y, { align: "center" });
    y += 15;

    // Summary Section
    doc.setFontSize(16);
    doc.setTextColor(0);
    doc.text("Summary", 20, y);
    y += 10;

    doc.setFontSize(11);
    doc.setTextColor(60);

    doc.text(`Goals Completed: ${completedGoals.length} of ${monthlyGoals.length} (${goalSuccessRate}% success rate)`, 20, y);
    y += 7;

    doc.text(`Suggestions Completed: ${completedSuggestions.length} of ${monthlySuggestions.length} (${suggestionSuccessRate}% success rate)`, 20, y);
    y += 7;

    if (monthlyMoods.length > 0) {
      doc.text(`Average Mood: ${moodLabels[Math.round(avgMood)] || "N/A"} (${avgMood.toFixed(1)}/5)`, 20, y);
      y += 7;
    }

    if (streakData) {
      doc.text(`Current Streak: ${streakData.currentStreak} days | Best Streak: ${streakData.longestStreak} days`, 20, y);
      y += 7;
    }

    doc.text(`Mood Entries Recorded: ${monthlyMoods.length}`, 20, y);
    y += 15;

    // Completed Goals List
    if (completedGoals.length > 0) {
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Completed Goals", 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setTextColor(60);
      completedGoals.forEach(goal => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(`✓ ${goal.title} (${categoryLabels[goal.category] || goal.category})`, 25, y);
        y += 6;
      });
      y += 8;
    }

    // Incomplete Goals
    if (incompleteGoals.length > 0) {
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Incomplete Goals", 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setTextColor(60);
      incompleteGoals.forEach(goal => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(`○ ${goal.title} - ${goal.current_count}/${goal.target_count} (${categoryLabels[goal.category] || goal.category})`, 25, y);
        y += 6;
      });
      y += 8;
    }

    // Completed Suggestions
    if (completedSuggestions.length > 0) {
      if (y > 240) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Completed Suggestions", 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setTextColor(60);
      completedSuggestions.forEach(s => {
        if (y > 270) { doc.addPage(); y = 20; }
        const rating = s.rating ? ` (${s.rating}★)` : "";
        const text = s.suggestion_text.length > 60 ? s.suggestion_text.substring(0, 60) + "..." : s.suggestion_text;
        doc.text(`✓ ${text}${rating}`, 25, y);
        y += 6;
      });
      y += 8;
    }

    // Declined Suggestions
    if (declinedSuggestions.length > 0) {
      if (y > 240) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Declined Suggestions", 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setTextColor(60);
      declinedSuggestions.forEach(s => {
        if (y > 270) { doc.addPage(); y = 20; }
        const reason = s.decline_reason ? ` - ${s.decline_reason}` : "";
        const text = s.suggestion_text.length > 50 ? s.suggestion_text.substring(0, 50) + "..." : s.suggestion_text;
        doc.text(`✗ ${text}${reason}`, 25, y);
        y += 6;
      });
      y += 8;
    }

    // Pending/In Progress Suggestions
    if (acceptedSuggestions.length > 0 || pendingSuggestions.length > 0) {
      if (y > 240) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Pending/In Progress Suggestions", 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setTextColor(60);
      [...acceptedSuggestions, ...pendingSuggestions].forEach(s => {
        if (y > 270) { doc.addPage(); y = 20; }
        const status = s.status === "accepted" ? "In Progress" : "Pending";
        const text = s.suggestion_text.length > 50 ? s.suggestion_text.substring(0, 50) + "..." : s.suggestion_text;
        doc.text(`◐ ${text} (${status})`, 25, y);
        y += 6;
      });
      y += 8;
    }

    // Category Breakdown
    if (categoryStats.length > 0) {
      if (y > 240) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Category Breakdown", 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setTextColor(60);
      categoryStats.forEach(cat => {
        const rate = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0;
        doc.text(`${categoryLabels[cat.category] || cat.category}: ${cat.completed}/${cat.total} (${rate}%)`, 25, y);
        y += 6;
      });
      y += 8;
    }

    // Insights
    if (y > 240) { doc.addPage(); y = 20; }
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("Insights", 20, y);
    y += 8;

    doc.setFontSize(10);
    doc.setTextColor(60);

    if (goalSuccessRate >= 75) {
      doc.text("• Excellent goal completion rate! Keep up the great work.", 20, y);
      y += 6;
    } else if (goalSuccessRate >= 50) {
      doc.text("• Good progress on goals. Consider setting smaller, achievable targets.", 20, y);
      y += 6;
    } else if (monthlyGoals.length > 0) {
      doc.text("• Consider breaking goals into smaller steps for better success.", 20, y);
      y += 6;
    }

    if (streakData && streakData.currentStreak >= 7) {
      doc.text(`• Amazing! You've maintained a ${streakData.currentStreak}-day streak.`, 20, y);
      y += 6;
    }

    if (avgMood >= 4) {
      doc.text("• Your mood has been consistently positive this month.", 20, y);
      y += 6;
    }

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text("This report is for personal wellness tracking purposes.", pageWidth / 2, doc.internal.pageSize.getHeight() - 20, { align: "center" });
    doc.text("Share with your healthcare provider for additional guidance.", pageWidth / 2, doc.internal.pageSize.getHeight() - 14, { align: "center" });

    doc.save(`wellness-report-${format(startDate, "yyyy-MM")}.pdf`);
    toast.success("Report downloaded!");
  };

  const shareReport = async () => {
    const shareText = `Monthly Wellness Report - ${monthLabel}\n\n` +
      `Goals: ${completedGoals.length}/${monthlyGoals.length} completed (${goalSuccessRate}%)\n` +
      `Suggestions: ${completedSuggestions.length}/${monthlySuggestions.length} completed (${suggestionSuccessRate}%)\n` +
      `Mood Entries: ${monthlyMoods.length}\n` +
      (streakData ? `Current Streak: ${streakData.currentStreak} days\n` : "") +
      `\nGenerated on ${format(new Date(), "MMMM d, yyyy")}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: "Monthly Wellness Report", text: shareText });
        toast.success("Shared successfully!");
      } else {
        await navigator.clipboard.writeText(shareText);
        toast.success("Report copied to clipboard!");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        await navigator.clipboard.writeText(shareText);
        toast.success("Report copied to clipboard!");
      }
    }
  };

  // Generate month options (current + last 6 months)
  const monthOptions = Array.from({ length: 7 }, (_, i) => {
    const date = subMonths(new Date(), i);
    return {
      value: i.toString(),
      label: format(date, "MMMM yyyy"),
    };
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Card className="cursor-pointer hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-sm text-foreground">Monthly Wellness Report</h3>
              <p className="text-xs text-muted-foreground">Download or share your progress</p>
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Monthly Wellness Report
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-4 pr-4">
            {/* Month Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Month</label>
              <Select value={selectedMonthOffset.toString()} onValueChange={(v) => setSelectedMonthOffset(parseInt(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label} {opt.value === "0" && "(Current)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <p className="text-sm text-muted-foreground">
              Generate a comprehensive PDF report of your wellness progress for <strong>{monthLabel}</strong>.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <Card>
                <CardContent className="p-3 text-center">
                  <Target className="w-5 h-5 text-primary mx-auto mb-1" />
                  <div className="text-lg font-bold">{goalSuccessRate}%</div>
                  <div className="text-xs text-muted-foreground">Goals ({completedGoals.length}/{monthlyGoals.length})</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <Sparkles className="w-5 h-5 text-purple-500 mx-auto mb-1" />
                  <div className="text-lg font-bold">{suggestionSuccessRate}%</div>
                  <div className="text-xs text-muted-foreground">Suggestions ({completedSuggestions.length}/{monthlySuggestions.length})</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <TrendingUp className="w-5 h-5 text-green-500 mx-auto mb-1" />
                  <div className="text-lg font-bold">{streakData?.currentStreak || 0}</div>
                  <div className="text-xs text-muted-foreground">Current Streak</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <Calendar className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                  <div className="text-lg font-bold">{monthlyMoods.length}</div>
                  <div className="text-xs text-muted-foreground">Mood Entries</div>
                </CardContent>
              </Card>
            </div>

            {/* Completed Goals Preview */}
            {completedGoals.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Completed Goals ({completedGoals.length})
                </h4>
                <div className="space-y-1">
                  {completedGoals.slice(0, 3).map((goal) => (
                    <div key={goal.id} className="text-xs p-2 bg-green-500/10 rounded flex justify-between">
                      <span className="truncate">{goal.title}</span>
                      <Badge variant="outline" className="text-xs ml-2">{categoryLabels[goal.category] || goal.category}</Badge>
                    </div>
                  ))}
                  {completedGoals.length > 3 && (
                    <p className="text-xs text-muted-foreground">+{completedGoals.length - 3} more in PDF</p>
                  )}
                </div>
              </div>
            )}

            {/* Suggestion Summary */}
            {monthlySuggestions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  Suggestions Summary
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-green-500/10 rounded flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                    <span>{completedSuggestions.length} Completed</span>
                  </div>
                  <div className="p-2 bg-red-500/10 rounded flex items-center gap-2">
                    <XCircle className="w-3 h-3 text-red-500" />
                    <span>{declinedSuggestions.length} Declined</span>
                  </div>
                  <div className="p-2 bg-blue-500/10 rounded flex items-center gap-2">
                    <Clock className="w-3 h-3 text-blue-500" />
                    <span>{acceptedSuggestions.length} In Progress</span>
                  </div>
                  <div className="p-2 bg-muted rounded flex items-center gap-2">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span>{pendingSuggestions.length} Pending</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button className="flex-1" onClick={generatePDF}>
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
              <Button variant="outline" className="flex-1" onClick={shareReport}>
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Share this report with your healthcare provider for additional guidance.
            </p>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
