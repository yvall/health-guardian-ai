import { 
  Heart, 
  Activity, 
  Droplets, 
  Thermometer, 
  Bot,
  Bell,
  Cloud,
  ChevronRight,
  FileText,
  Pill,
  LogOut
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { HealthMetricCard } from "@/components/health/HealthMetricCard";
import { MedicationCard } from "@/components/medications/MedicationCard";
import { DrugInteractionAlert } from "@/components/medications/DrugInteractionAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useLatestHealthMetrics } from "@/hooks/useHealthMetrics";
import { useActiveMedications } from "@/hooks/useMedications";
import { useUnacknowledgedInteractions, useAcknowledgeInteraction } from "@/hooks/useDrugInteractions";
import { useUpcomingAppointments } from "@/hooks/useAppointments";

const Index = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  
  const { data: latestMetrics, isLoading: metricsLoading } = useLatestHealthMetrics();
  const { data: activeMedications, isLoading: medsLoading } = useActiveMedications();
  const { data: interactions, isLoading: interactionsLoading } = useUnacknowledgedInteractions();
  const { data: upcomingAppointments } = useUpcomingAppointments();
  const acknowledgeInteraction = useAcknowledgeInteraction();

  const weatherAlert = {
    type: "pollen",
    message: "High pollen levels today — consider taking antihistamine",
  };

  const getMetricValue = (type: string) => {
    const metric = latestMetrics?.[type];
    if (!metric) return { value: "--", unit: "" };
    
    if (type === "blood_pressure" && metric.secondary_value) {
      return { value: `${metric.value}/${metric.secondary_value}`, unit: metric.unit || "mmHg" };
    }
    return { value: String(metric.value), unit: metric.unit || "" };
  };

  return (
    <AppLayout>
      <PageHeader 
        title="HealthGuardian" 
        subtitle={user?.email ? `Welcome back` : "Your health companion"}
        action={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full relative">
              <Bell className="w-5 h-5" />
              {(interactions?.length ?? 0) > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
              )}
            </Button>
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" onClick={signOut}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        }
      />

      <div className="px-4 py-6 space-y-6">
        {/* Quick Stats */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground">Health Overview</h2>
            <Button variant="ghost" size="sm" className="text-primary h-8">
              View All
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {metricsLoading ? (
              <>
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
              </>
            ) : (
              <>
                <HealthMetricCard
                  icon={<Heart className="w-5 h-5 text-primary" />}
                  label="Heart Rate"
                  value={getMetricValue("heart_rate").value}
                  unit={getMetricValue("heart_rate").unit || "bpm"}
                  status={latestMetrics?.heart_rate ? "normal" : undefined}
                />
                <HealthMetricCard
                  icon={<Activity className="w-5 h-5 text-primary" />}
                  label="Blood Pressure"
                  value={getMetricValue("blood_pressure").value}
                  unit={getMetricValue("blood_pressure").unit || "mmHg"}
                  status={latestMetrics?.blood_pressure ? "normal" : undefined}
                />
                <HealthMetricCard
                  icon={<Droplets className="w-5 h-5 text-primary" />}
                  label="Blood Sugar"
                  value={getMetricValue("blood_sugar").value}
                  unit={getMetricValue("blood_sugar").unit || "mg/dL"}
                  status={latestMetrics?.blood_sugar ? "normal" : undefined}
                />
                <HealthMetricCard
                  icon={<Thermometer className="w-5 h-5 text-primary" />}
                  label="Temperature"
                  value={getMetricValue("temperature").value}
                  unit={getMetricValue("temperature").unit || "°F"}
                  status={latestMetrics?.temperature ? "normal" : undefined}
                />
              </>
            )}
          </div>
        </section>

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

        {/* Drug Interaction Alerts */}
        {!interactionsLoading && interactions && interactions.length > 0 && (
          <DrugInteractionAlert
            level={interactions[0].severity as "mild" | "moderate" | "severe"}
            drug1={interactions[0].medication_1_id}
            drug2={interactions[0].medication_2_id}
            description={interactions[0].description || "Potential drug interaction detected."}
            onDismiss={() => acknowledgeInteraction.mutate(interactions[0].id)}
            onLearnMore={() => navigate("/chat")}
          />
        )}

        {/* AI Assistant Card */}
        <Card 
          className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 cursor-pointer hover:shadow-[var(--shadow-soft)] transition-all"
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

        {/* Upcoming Medications */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground">Today's Medications</h2>
            <Button variant="ghost" size="sm" className="text-primary h-8" onClick={() => navigate("/medications")}>
              See All
            </Button>
          </div>
          <div className="space-y-3">
            {medsLoading ? (
              <>
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </>
            ) : activeMedications && activeMedications.length > 0 ? (
              activeMedications.slice(0, 3).map((med) => (
                <MedicationCard
                  key={med.id}
                  name={med.name}
                  dosage={med.dosage || ""}
                  frequency={med.frequency || ""}
                  onClick={() => navigate("/medications")}
                />
              ))
            ) : (
              <Card className="border-dashed">
                <CardContent className="p-6 text-center">
                  <Pill className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No medications yet</p>
                  <Button variant="link" size="sm" onClick={() => navigate("/medications")}>
                    Add your first medication
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* Quick Actions */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Button 
              variant="outline" 
              className="h-auto py-4 flex flex-col items-center gap-2"
              onClick={() => navigate("/medications?upload=true")}
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm">Upload Prescription</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-auto py-4 flex flex-col items-center gap-2"
              onClick={() => navigate("/medications")}
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Pill className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm">Add Medication</span>
            </Button>
          </div>
        </section>

        {/* Upcoming Reminders */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground">Reminders</h2>
            <Badge variant="secondary" className="text-xs">
              {upcomingAppointments?.length || 0} upcoming
            </Badge>
          </div>
          <Card>
            <CardContent className="p-4 space-y-3">
              {upcomingAppointments && upcomingAppointments.length > 0 ? (
                upcomingAppointments.slice(0, 2).map((apt) => (
                  <div key={apt.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{apt.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(apt.appointment_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary">Upcoming</Badge>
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
