import { 
  Heart, 
  FileText,
  Pill,
  Calendar,
  AlertTriangle,
  Bot,
  Bell,
  Cloud,
  ChevronRight,
  Activity,
  QrCode
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { DrugInteractionAlert } from "@/components/medications/DrugInteractionAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useActiveMedications } from "@/hooks/useMedications";
import { useUnacknowledgedInteractions, useAcknowledgeInteraction } from "@/hooks/useDrugInteractions";
import { useUpcomingAppointments } from "@/hooks/useAppointments";
import { useProfile } from "@/hooks/useProfile";

const Index = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  
  const { data: activeMedications, isLoading: medsLoading } = useActiveMedications();
  const { data: interactions, isLoading: interactionsLoading } = useUnacknowledgedInteractions();
  const { data: upcomingAppointments } = useUpcomingAppointments();
  const acknowledgeInteraction = useAcknowledgeInteraction();

  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const userName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'User';

  const weatherAlert = {
    type: "pollen",
    message: "High pollen levels today — consider taking antihistamine",
  };

  return (
    <AppLayout>
      <PageHeader 
        title={`Hello, ${userName}`}
        subtitle={today}
        action={
          <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full relative">
            <Bell className="w-5 h-5" />
            {(interactions?.length ?? 0) > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            )}
          </Button>
        }
      />

      <div className="px-4 py-6 space-y-6">
        {/* Drug Interaction Alert - Clickable Banner */}
        {!interactionsLoading && interactions && interactions.length > 0 && (
          <DrugInteractionAlert
            level={interactions[0].severity as "mild" | "moderate" | "severe"}
            drug1={interactions[0].medication_1_id}
            drug2={interactions[0].medication_2_id}
            description={interactions[0].description || "Potential drug interaction detected."}
            onDismiss={() => acknowledgeInteraction.mutate(interactions[0].id)}
            onLearnMore={() => navigate("/medical/medications")}
          />
        )}

        {/* Quick Stats Row */}
        <section>
          <div className="grid grid-cols-3 gap-3">
            {medsLoading ? (
              <>
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </>
            ) : (
              <>
                <Card 
                  className="bg-primary/10 border-primary/20 cursor-pointer hover:bg-primary/15 transition-colors"
                  onClick={() => navigate("/medical/medications")}
                >
                  <CardContent className="p-3 text-center">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-1">
                      <Pill className="w-4 h-4 text-primary" />
                    </div>
                    <p className="text-2xl font-bold text-primary">{activeMedications?.length || 0}</p>
                    <p className="text-xs text-muted-foreground">Medications</p>
                  </CardContent>
                </Card>

                <Card 
                  className="bg-green-500/10 border-green-500/20 cursor-pointer hover:bg-green-500/15 transition-colors"
                  onClick={() => navigate("/appointments")}
                >
                  <CardContent className="p-3 text-center">
                    <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-1">
                      <Calendar className="w-4 h-4 text-green-600" />
                    </div>
                    <p className="text-2xl font-bold text-green-600">{upcomingAppointments?.length || 0}</p>
                    <p className="text-xs text-muted-foreground">Appointments</p>
                  </CardContent>
                </Card>

                <Card 
                  className="bg-destructive/10 border-destructive/20 cursor-pointer hover:bg-destructive/15 transition-colors"
                  onClick={() => navigate("/settings")}
                >
                  <CardContent className="p-3 text-center">
                    <div className="w-8 h-8 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-1">
                      <QrCode className="w-4 h-4 text-destructive" />
                    </div>
                    <p className="text-lg font-bold text-destructive">QR</p>
                    <p className="text-xs text-muted-foreground">Emergency</p>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </section>

        {/* Navigation Tiles */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">Quick Access</h2>
          <div className="grid grid-cols-2 gap-3">
            {/* Health Overview */}
            <Card 
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate("/health-overview")}
            >
              <CardContent className="p-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                  <Activity className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground">Health Overview</h3>
                <p className="text-xs text-muted-foreground mt-1">View metrics & export PDF</p>
              </CardContent>
            </Card>

            {/* Medical Records */}
            <Card 
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate("/medical/records")}
            >
              <CardContent className="p-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-3">
                  <FileText className="w-6 h-6 text-blue-500" />
                </div>
                <h3 className="font-semibold text-foreground">Medical Records</h3>
                <p className="text-xs text-muted-foreground mt-1">Documents & prescriptions</p>
              </CardContent>
            </Card>

            {/* Medications */}
            <Card 
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate("/medical/medications")}
            >
              <CardContent className="p-4">
                <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center mb-3">
                  <Pill className="w-6 h-6 text-green-500" />
                </div>
                <h3 className="font-semibold text-foreground">Medications</h3>
                <p className="text-xs text-muted-foreground mt-1">Track & manage meds</p>
              </CardContent>
            </Card>

            {/* Appointments */}
            <Card 
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate("/appointments")}
            >
              <CardContent className="p-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-3">
                  <Calendar className="w-6 h-6 text-purple-500" />
                </div>
                <h3 className="font-semibold text-foreground">Appointments</h3>
                <p className="text-xs text-muted-foreground mt-1">Upcoming visits</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* AI Assistant Card */}
        <Card 
          className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 cursor-pointer hover:shadow-md transition-all"
          onClick={() => navigate("/chat")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0">
                <Bot className="w-6 h-6 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">AI Health Assistant</h3>
                <p className="text-sm text-muted-foreground">Ask about medications, interactions, or health questions</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        {/* Weather Alert */}
        <Card className="bg-warning/5 border-warning/20">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
              <Cloud className="w-5 h-5 text-warning" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-foreground font-medium">{weatherAlert.message}</p>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Reminders */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground">Upcoming</h2>
            <Badge variant="secondary" className="text-xs">
              {upcomingAppointments?.length || 0} appointments
            </Badge>
          </div>
          <Card>
            <CardContent className="p-4 space-y-3">
              {upcomingAppointments && upcomingAppointments.length > 0 ? (
                upcomingAppointments.slice(0, 3).map((apt) => (
                  <div 
                    key={apt.id} 
                    className="flex items-center justify-between cursor-pointer hover:bg-muted/50 -mx-2 px-2 py-1 rounded-lg"
                    onClick={() => navigate("/appointments")}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{apt.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(apt.appointment_date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">
                  No upcoming appointments
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => navigate("/chat")}>
        <Bot className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Index;
