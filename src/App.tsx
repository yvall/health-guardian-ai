import { Toaster } from "@/components/ui/toaster"; //test
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { MedicationReminderProvider } from "@/components/providers/MedicationReminderProvider";
import { AppointmentReminderProvider } from "@/components/providers/AppointmentReminderProvider";
import { PredictionNotificationProvider } from "@/components/providers/PredictionNotificationProvider";
import { SuggestionFollowupProvider } from "@/components/providers/SuggestionFollowupProvider";
import { GoalDeadlineReminderProvider } from "@/components/providers/GoalDeadlineReminderProvider";
import { GoalStreakNotificationProvider } from "@/components/providers/GoalStreakNotificationProvider";
import { WeeklySummaryNotificationProvider } from "@/components/providers/WeeklySummaryNotificationProvider";
import { RTLProvider } from "@/components/providers/RTLProvider";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import Index from "./pages/Index";
import Medical from "./pages/Medical";
import Medications from "./pages/Medications";
import Records from "./pages/Records";
import RecordsRecycleBin from "./pages/RecordsRecycleBin";
import SharedRecord from "./pages/SharedRecord";
import Appointments from "./pages/Appointments";
import Settings from "./pages/Settings";
import MentalWellness from "./pages/MentalWellness";
import MoodTracking from "./pages/MoodTracking";
import Journals from "./pages/Journals";
import AllJournals from "./pages/AllJournals";
import JournalRecycleBin from "./pages/JournalRecycleBin";
import WellnessChat from "./pages/WellnessChat";
import SuggestionHistory from "./pages/SuggestionHistory";
import AllSuggestions from "./pages/AllSuggestions";
import GoalHistory from "./pages/GoalHistory";
import AIInsights from "./pages/AIInsights";
import AllJournalSummaries from "./pages/AllJournalSummaries";
import HealthOverview from "./pages/HealthOverview";
import AIChat from "./pages/AIChat";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Mindfulness from "./pages/Mindfulness";
import MindfulnessStats from "./pages/MindfulnessStats";
import EmergencyInfo from "./pages/EmergencyInfo";
import CommunityHub from "./pages/CommunityHub";
import WellnessPlans from "./pages/WellnessPlans";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <RTLProvider>
            <ScrollToTop />
            <MedicationReminderProvider>
              <AppointmentReminderProvider>
                <PredictionNotificationProvider>
                  <SuggestionFollowupProvider>
                    <WeeklySummaryNotificationProvider>
                      <GoalDeadlineReminderProvider />
                      <GoalStreakNotificationProvider />
                  <Routes>
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
                  <Route path="/medical" element={<ProtectedRoute><Medical /></ProtectedRoute>} />
                  <Route path="/medical/records" element={<ProtectedRoute><Records /></ProtectedRoute>} />
                  <Route path="/medical/records/bin" element={<ProtectedRoute><RecordsRecycleBin /></ProtectedRoute>} />
                  <Route path="/medical/medications" element={<ProtectedRoute><Medications /></ProtectedRoute>} />
                  <Route path="/mental" element={<ProtectedRoute><MentalWellness /></ProtectedRoute>} />
                  <Route path="/mental/mood" element={<ProtectedRoute><MoodTracking /></ProtectedRoute>} />
                  <Route path="/mental/journals" element={<ProtectedRoute><Journals /></ProtectedRoute>} />
                  <Route path="/mental/journals/all" element={<ProtectedRoute><AllJournals /></ProtectedRoute>} />
                  <Route path="/mental/journals/bin" element={<ProtectedRoute><JournalRecycleBin /></ProtectedRoute>} />
                  <Route path="/mental/chat" element={<ProtectedRoute><WellnessChat /></ProtectedRoute>} />
                  <Route path="/mental/progress" element={<ProtectedRoute><SuggestionHistory /></ProtectedRoute>} />
                  <Route path="/mental/progress/all" element={<ProtectedRoute><AllSuggestions /></ProtectedRoute>} />
                  <Route path="/mental/goals/history" element={<ProtectedRoute><GoalHistory /></ProtectedRoute>} />
                  <Route path="/mental/insights" element={<ProtectedRoute><AIInsights /></ProtectedRoute>} />
                  <Route path="/mental/summaries" element={<ProtectedRoute><AllJournalSummaries /></ProtectedRoute>} />
                  <Route path="/mental/mindfulness" element={<ProtectedRoute><Mindfulness /></ProtectedRoute>} />
                  <Route path="/mental/mindfulness/stats" element={<ProtectedRoute><MindfulnessStats /></ProtectedRoute>} />
                  <Route path="/mental/community" element={<ProtectedRoute><CommunityHub /></ProtectedRoute>} />
                  <Route path="/mental/plans" element={<ProtectedRoute><WellnessPlans /></ProtectedRoute>} />
                  <Route path="/appointments" element={<ProtectedRoute><Appointments /></ProtectedRoute>} />
                  <Route path="/health-overview" element={<ProtectedRoute><HealthOverview /></ProtectedRoute>} />
                  <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                  <Route path="/chat" element={<ProtectedRoute><AIChat /></ProtectedRoute>} />
                  <Route path="/shared-record/:token" element={<SharedRecord />} />
                  <Route path="/emergency/:token" element={<EmergencyInfo />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </WeeklySummaryNotificationProvider>
                  </SuggestionFollowupProvider>
                </PredictionNotificationProvider>
              </AppointmentReminderProvider>
            </MedicationReminderProvider>
          </RTLProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
