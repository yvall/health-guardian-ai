import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { BreathingExercise } from "@/components/mindfulness/BreathingExercise";
import { MeditationTimer } from "@/components/mindfulness/MeditationTimer";
import { GroundingExercise } from "@/components/mindfulness/GroundingExercise";
import { BodyScanGuide } from "@/components/mindfulness/BodyScanGuide";
import { PersonalizedRecommendations } from "@/components/mindfulness/PersonalizedRecommendations";
import { QuickCalmingExercises } from "@/components/mindfulness/QuickCalmingExercises";
import { MindfulnessStreakWidget } from "@/components/mindfulness/MindfulnessStreakWidget";
import { MindfulnessSessionHistory } from "@/components/mindfulness/MindfulnessSessionHistory";

const Mindfulness = () => {
  const { t } = useTranslation();
  
  return (
    <AppLayout>
      <PageHeader
        title={t("mental.mindfulness")}
        subtitle={t("mental.guidedExercises")}
        showBack
      />

      <div className="px-4 py-6 space-y-4">
        {/* Streak & Progress Tracking */}
        <MindfulnessStreakWidget />

        {/* Personalized Recommendations */}
        <PersonalizedRecommendations />

        {/* Breathing Exercises */}
        <div id="breathing">
          <BreathingExercise />
        </div>

        {/* Meditation Timer with Ambient Sounds */}
        <div id="meditation">
          <MeditationTimer />
        </div>

        {/* Session History */}
        <MindfulnessSessionHistory />

        {/* Grounding Exercise */}
        <div id="grounding">
          <GroundingExercise />
        </div>

        {/* Quick Calming Techniques */}
        <QuickCalmingExercises />

        {/* Body Scan Guide */}
        <div id="bodyscan">
          <BodyScanGuide />
        </div>
      </div>
    </AppLayout>
  );
};

export default Mindfulness;
