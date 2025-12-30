import { useState } from "react";
import { 
  Heart, 
  Activity, 
  Droplets, 
  Thermometer, 
  Plus,
  Bot,
  Bell,
  Cloud,
  AlertTriangle,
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
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [showInteractionAlert, setShowInteractionAlert] = useState(true);

  // Mock data
  const upcomingMedications = [
    { name: "Lisinopril", dosage: "10mg", frequency: "Once daily", nextDose: "2:00 PM" },
    { name: "Metformin", dosage: "500mg", frequency: "Twice daily", nextDose: "6:00 PM" },
  ];

  const weatherAlert = {
    type: "pollen",
    message: "High pollen levels today — consider taking antihistamine",
    severity: "warning",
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
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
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
            <HealthMetricCard
              icon={<Heart className="w-5 h-5 text-primary" />}
              label="Heart Rate"
              value="72"
              unit="bpm"
              trend="stable"
              trendValue="Normal range"
              status="normal"
            />
            <HealthMetricCard
              icon={<Activity className="w-5 h-5 text-primary" />}
              label="Blood Pressure"
              value="120/80"
              unit="mmHg"
              trend="down"
              trendValue="-5% from last week"
              status="normal"
            />
            <HealthMetricCard
              icon={<Droplets className="w-5 h-5 text-primary" />}
              label="Blood Sugar"
              value="95"
              unit="mg/dL"
              trend="stable"
              trendValue="Fasting"
              status="normal"
            />
            <HealthMetricCard
              icon={<Thermometer className="w-5 h-5 text-primary" />}
              label="Temperature"
              value="98.6"
              unit="°F"
              status="normal"
            />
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

        {/* Drug Interaction Alert */}
        {showInteractionAlert && (
          <DrugInteractionAlert
            level="moderate"
            drug1="Lisinopril"
            drug2="Ibuprofen"
            description="NSAIDs like Ibuprofen can reduce the blood pressure lowering effect of ACE inhibitors like Lisinopril. They may also increase the risk of kidney problems. Consider using acetaminophen instead for pain relief."
            onDismiss={() => setShowInteractionAlert(false)}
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
            {upcomingMedications.map((med, index) => (
              <MedicationCard
                key={index}
                {...med}
                hasInteraction={index === 0}
                interactionLevel="moderate"
                onClick={() => navigate("/medications")}
              />
            ))}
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
            <Badge variant="secondary" className="text-xs">2 today</Badge>
          </div>
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Blood Pressure Check</p>
                    <p className="text-xs text-muted-foreground">Daily at 8:00 AM</p>
                  </div>
                </div>
                <Badge className="bg-success/10 text-success border-0">Done</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-warning" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Eye Exam Appointment</p>
                    <p className="text-xs text-muted-foreground">In 2 days</p>
                  </div>
                </div>
                <Badge variant="secondary">Pending</Badge>
              </div>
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
