import { useEffect } from "react";
import { Brain, BookOpen, Wind, Moon, Heart, ChevronRight, Sparkles, Trophy, Users, Calendar } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { MentalWellnessSettings } from "@/components/mental/MentalWellnessSettings";
import { useSummaryDueCheck } from "@/hooks/useJournalSummaries";
import { MoodPredictionBanner } from "@/components/journals/MoodPredictionBanner";
import { CompactInsightsCard } from "@/components/journals/CompactInsightsCard";
import { CompactSummariesCard } from "@/components/journals/CompactSummariesCard";
import { useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { ActiveSuggestionsWidget } from "@/components/wellness-chat/ActiveSuggestionsWidget";
import { ActiveGoalsWidget } from "@/components/wellness/ActiveGoalsWidget";
import { ProgressDashboardWidget } from "@/components/wellness/ProgressDashboardWidget";
import { ProgressReportCard } from "@/components/wellness-chat/ProgressReportCard";
import { GamificationWidget } from "@/components/wellness/GamificationWidget";
import { ThisWeekGoalsCard } from "@/components/wellness/ThisWeekGoalsCard";
import { MonthlyWellnessReport } from "@/components/wellness/MonthlyWellnessReport";
import { MoodCorrelationCard } from "@/components/wellness/MoodCorrelationCard";

const MentalWellness = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { checkAndGenerateSummary } = useSummaryDueCheck();
  const { data: suggestions = [] } = useSuggestionHistory();

  const completedCount = suggestions.filter(s => s.status === "completed").length;
  const activeCount = suggestions.filter(s => s.status === "accepted").length;

  useEffect(() => {
    const timer = setTimeout(() => {
      checkAndGenerateSummary();
    }, 2000);
    return () => clearTimeout(timer);
  }, [checkAndGenerateSummary]);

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
      label: t("mental.mindfulness"),
      subtitle: t("mental.guidedExercises"),
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      path: "/mental/mindfulness",
    },
    {
      icon: Moon,
      label: t("mental.sleep"),
      subtitle: t("mental.trackPatterns"),
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      path: "/mental/sleep",
    },
  ];

  return (
    <AppLayout>
      <PageHeader
        title={t("mental.title")}
        subtitle={t("mental.subtitle")}
        action={<MentalWellnessSettings />}
      />

      <div className="px-4 py-6 space-y-4">
        {/* AI Prediction Banner */}
        <MoodPredictionBanner />

        {/* Navigation Tiles */}
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((tile) => (
            <Card
              key={tile.path}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate(tile.path)}
            >
              <CardContent className="p-3">
                <div className={`w-9 h-9 rounded-lg ${tile.bgColor} flex items-center justify-center mb-2`}>
                  <tile.icon className={`w-5 h-5 ${tile.color}`} />
                </div>
                <h3 className="font-medium text-sm text-foreground">{tile.label}</h3>
                <p className="text-xs text-muted-foreground line-clamp-1">{tile.subtitle}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* AI Wellness Assistant Card */}
        <Card 
          className="bg-gradient-to-br from-primary/10 to-purple-500/10 border-primary/20 cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/mental/chat")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">{t('mental.aiWellnessAssistant')}</h3>
                <p className="text-sm text-muted-foreground">{t('mental.personalizedSupport')}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        {/* Gamification Widget */}
        <GamificationWidget />

        {/* Active Suggestions Widget */}
        <ActiveSuggestionsWidget />

        {/* Active Goals Widget */}
        <ActiveGoalsWidget />

        {/* Mood Correlation Card */}
        <MoodCorrelationCard />

        {/* Progress Dashboard */}
        <ProgressDashboardWidget />

        {/* Weekly Progress Cards */}
        <ProgressReportCard period="weekly" />
        <ThisWeekGoalsCard />

        {/* My Progress Card */}
        <Card 
          className="cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/mental/progress")}
        >
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-sm text-foreground">{t('mental.myProgress')}</h3>
              <p className="text-xs text-muted-foreground">
                {completedCount > 0 
                  ? `${completedCount} ${t('common.completed').toLowerCase()}${activeCount > 0 ? `, ${activeCount} ${t('common.active').toLowerCase()}` : ""}`
                  : t('mental.trackJourney')}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Community Hub Card */}
        <Card 
          className="cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/mental/community")}
        >
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-sm text-foreground">Community Hub</h3>
              <p className="text-xs text-muted-foreground">
                Challenges & Leaderboards
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Wellness Plans Card */}
        <Card 
          className="cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/mental/plans")}
        >
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-green-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-sm text-foreground">Wellness Plans</h3>
              <p className="text-xs text-muted-foreground">
                7-day & 30-day programs
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Monthly Wellness Report */}
        <MonthlyWellnessReport />

        {/* Stress Management Card */}
        <Card 
          className="cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/mental/stress")}
        >
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-orange-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-sm text-foreground">{t('mental.stressManagement')}</h3>
              <p className="text-xs text-muted-foreground">
                {t('mental.stressTools')}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Compact AI Insights */}
        <CompactInsightsCard />

        {/* Compact Summaries */}
        <CompactSummariesCard />

        {/* Footer Reminder */}
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground text-center leading-relaxed">
              <strong>{t('common.none') === 'None' ? 'Remember' : t('common.none')}:</strong> {t('mental.footerReminder')}
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default MentalWellness;