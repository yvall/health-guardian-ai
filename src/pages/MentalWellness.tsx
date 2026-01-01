import { useEffect } from "react";
import { Brain, BookOpen, Wind, Moon, Heart, ChevronRight, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { useTodayMood, useAddMoodEntry } from "@/hooks/useMoodEntries";
import { toast } from "sonner";
import { JournalSummarySettings } from "@/components/journals/JournalSummarySettings";
import { JournalSummariesList } from "@/components/journals/JournalSummariesList";
import { useSummaryDueCheck } from "@/hooks/useJournalSummaries";
import { MoodPredictionBanner } from "@/components/journals/MoodPredictionBanner";
import { InsightsCard } from "@/components/journals/InsightsCard";
const MentalWellness = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: todayMood } = useTodayMood();
  const addMoodEntry = useAddMoodEntry();
  const { checkAndGenerateSummary } = useSummaryDueCheck();

  // Check if a summary is due when the page loads
  useEffect(() => {
    const timer = setTimeout(() => {
      checkAndGenerateSummary();
    }, 2000); // Delay to ensure settings are loaded
    return () => clearTimeout(timer);
  }, [checkAndGenerateSummary]);

  const moods = [
    { emoji: "😊", label: t("mood.great"), value: "great" },
    { emoji: "🙂", label: t("mood.good"), value: "good" },
    { emoji: "😐", label: t("mood.okay"), value: "okay" },
    { emoji: "😔", label: t("mood.low"), value: "low" },
    { emoji: "😢", label: t("mood.sad"), value: "sad" },
  ];

  const tiles = [
    {
      icon: Heart,
      label: t("mental.moodTracking"),
      subtitle: t("mood.subtitle"),
      color: "text-pink-500",
      bgColor: "bg-pink-500/10",
      path: "/mental/mood",
    },
    {
      icon: BookOpen,
      label: t("mental.journals"),
      subtitle: t("mental.writeReflect"),
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      path: "/mental/journals",
    },
    {
      icon: Wind,
      label: "Mindfulness",
      subtitle: "Guided meditation and breathing exercises",
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      path: "/mental/mindfulness",
    },
    {
      icon: Moon,
      label: "Sleep Tracking",
      subtitle: "Monitor your sleep patterns",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      path: "/mental/sleep",
    },
  ];

  const handleMoodSelect = async (mood: string) => {
    try {
      await addMoodEntry.mutateAsync({ mood });
      toast.success("Mood recorded!");
    } catch (error) {
      toast.error("Failed to record mood");
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title={t("mental.title")}
        subtitle={t("mental.subtitle")}
        action={<JournalSummarySettings />}
      />

      <div className="px-4 py-6 space-y-6">
        {/* AI Prediction Banner */}
        <MoodPredictionBanner />

        {/* How are you feeling today? */}
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-6 text-center">
            <div className="text-5xl mb-3">
              {todayMood ? moods.find(m => m.value === todayMood.mood)?.emoji || "😊" : "😊"}
            </div>
            <h3 className="font-semibold text-lg text-foreground mb-4">
              How are you feeling today?
            </h3>
            <div className="flex justify-center gap-3">
              {moods.map((mood) => (
                <button
                  key={mood.value}
                  onClick={() => handleMoodSelect(mood.value)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all hover:scale-110 ${
                    todayMood?.mood === mood.value 
                      ? "bg-primary/20 ring-2 ring-primary" 
                      : "bg-muted/50 hover:bg-muted"
                  }`}
                  disabled={addMoodEntry.isPending}
                >
                  {mood.emoji}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Navigation Tiles */}
        <div className="grid grid-cols-2 gap-4">
          {tiles.map((tile) => (
            <Card
              key={tile.label}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate(tile.path)}
            >
              <CardContent className="p-4">
                <div className={`w-12 h-12 rounded-xl ${tile.bgColor} flex items-center justify-center mb-3`}>
                  <tile.icon className={`w-6 h-6 ${tile.color}`} />
                </div>
                <h3 className="font-medium text-foreground">{tile.label}</h3>
                <p className="text-sm text-muted-foreground">{tile.subtitle}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stress Management Card */}
        <Card 
          className="cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/mental/stress")}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <Brain className="w-6 h-6 text-orange-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground">Stress Management</h3>
              <p className="text-sm text-muted-foreground">
                Tools and techniques to manage stress
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* AI Insights Section */}
        <div className="pt-2 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-lg">AI Insights</h2>
          </div>
          <InsightsCard />
          <JournalSummariesList />
        </div>

        {/* Footer Reminder */}
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground text-center leading-relaxed">
              <strong>Remember:</strong> It's okay to ask for help. If you're experiencing 
              mental health concerns, please reach out to a mental health professional.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default MentalWellness;
