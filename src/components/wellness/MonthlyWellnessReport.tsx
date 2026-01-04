import { useState } from "react";
import { Download, Share2, FileText, Target, Sparkles, TrendingUp, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useGoalHistory, useActiveGoals } from "@/hooks/useWellnessGamification";
import { useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { useMoodEntries } from "@/hooks/useMoodEntries";
import { useGoalStreak } from "@/hooks/useGoalStreak";
import { useProfile } from "@/hooks/useProfile";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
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

export function MonthlyWellnessReport() {
  const [open, setOpen] = useState(false);
  const { data: goals = [] } = useGoalHistory();
  const { data: activeGoals = [] } = useActiveGoals();
  const { data: suggestions = [] } = useSuggestionHistory();
  const { data: moodEntries = [] } = useMoodEntries();
  const { data: streakData } = useGoalStreak();
  const { data: profile } = useProfile();

  const startDate = startOfMonth(subMonths(new Date(), 1));
  const endDate = endOfMonth(subMonths(new Date(), 1));
  const monthLabel = format(startDate, "MMMM yyyy");

  // Calculate monthly stats
  const monthlyGoals = goals.filter(g => {
    const created = new Date(g.created_at);
    return created >= startDate && created <= endDate;
  });
  const completedGoals = monthlyGoals.filter(g => g.is_completed).length;
  const goalSuccessRate = monthlyGoals.length > 0 
    ? Math.round((completedGoals / monthlyGoals.length) * 100) 
    : 0;

  const monthlySuggestions = suggestions.filter(s => {
    const created = new Date(s.created_at);
    return created >= startDate && created <= endDate;
  });
  const completedSuggestions = monthlySuggestions.filter(s => s.status === "completed").length;
  const suggestionSuccessRate = monthlySuggestions.length > 0 
    ? Math.round((completedSuggestions / monthlySuggestions.length) * 100) 
    : 0;

  const monthlyMoods = moodEntries.filter(m => {
    const recorded = new Date(m.recorded_at);
    return recorded >= startDate && recorded <= endDate;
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
    doc.setTextColor(79, 70, 229); // Primary color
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

    // Goals
    doc.text(`Goals Completed: ${completedGoals} of ${monthlyGoals.length} (${goalSuccessRate}% success rate)`, 20, y);
    y += 7;

    // Suggestions
    doc.text(`Suggestions Completed: ${completedSuggestions} of ${monthlySuggestions.length} (${suggestionSuccessRate}% success rate)`, 20, y);
    y += 7;

    // Mood
    if (monthlyMoods.length > 0) {
      doc.text(`Average Mood: ${moodLabels[Math.round(avgMood)] || "N/A"} (${avgMood.toFixed(1)}/5)`, 20, y);
      y += 7;
    }

    // Streaks
    if (streakData) {
      doc.text(`Current Streak: ${streakData.currentStreak} days | Best Streak: ${streakData.longestStreak} days`, 20, y);
      y += 7;
    }

    doc.text(`Mood Entries Recorded: ${monthlyMoods.length}`, 20, y);
    y += 15;

    // Category Breakdown
    if (categoryStats.length > 0) {
      doc.setFontSize(16);
      doc.setTextColor(0);
      doc.text("Category Breakdown", 20, y);
      y += 10;

      doc.setFontSize(11);
      doc.setTextColor(60);
      categoryStats.forEach(cat => {
        const rate = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0;
        doc.text(`${cat.category.charAt(0).toUpperCase() + cat.category.slice(1)}: ${cat.completed}/${cat.total} (${rate}%)`, 25, y);
        y += 7;
      });
      y += 8;
    }

    // Insights
    doc.setFontSize(16);
    doc.setTextColor(0);
    doc.text("Insights", 20, y);
    y += 10;

    doc.setFontSize(11);
    doc.setTextColor(60);

    if (goalSuccessRate >= 75) {
      doc.text("• Excellent goal completion rate! Keep up the great work.", 20, y);
      y += 7;
    } else if (goalSuccessRate >= 50) {
      doc.text("• Good progress on goals. Consider setting smaller, achievable targets.", 20, y);
      y += 7;
    } else if (monthlyGoals.length > 0) {
      doc.text("• Consider breaking goals into smaller steps for better success.", 20, y);
      y += 7;
    }

    if (streakData && streakData.currentStreak >= 7) {
      doc.text(`• Amazing! You've maintained a ${streakData.currentStreak}-day streak.`, 20, y);
      y += 7;
    }

    if (avgMood >= 4) {
      doc.text("• Your mood has been consistently positive this month.", 20, y);
      y += 7;
    }

    y += 10;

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
      `Goals: ${completedGoals}/${monthlyGoals.length} completed (${goalSuccessRate}%)\n` +
      `Suggestions: ${completedSuggestions}/${monthlySuggestions.length} completed (${suggestionSuccessRate}%)\n` +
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Monthly Wellness Report
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Generate a comprehensive PDF report of your wellness progress for <strong>{monthLabel}</strong>.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="p-3 text-center">
                <Target className="w-5 h-5 text-primary mx-auto mb-1" />
                <div className="text-lg font-bold">{goalSuccessRate}%</div>
                <div className="text-xs text-muted-foreground">Goals Success</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <Sparkles className="w-5 h-5 text-purple-500 mx-auto mb-1" />
                <div className="text-lg font-bold">{suggestionSuccessRate}%</div>
                <div className="text-xs text-muted-foreground">Suggestions Done</div>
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
      </DialogContent>
    </Dialog>
  );
}
