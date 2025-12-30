import { Heart, Activity, Droplets, Thermometer, Weight, Wind, FileDown, Plus } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLatestHealthMetrics } from "@/hooks/useHealthMetrics";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "sonner";

const HealthOverview = () => {
  const { data: latestMetrics, isLoading: metricsLoading } = useLatestHealthMetrics();
  const { data: profile } = useProfile();

  const getMetricValue = (type: string) => {
    const metric = latestMetrics?.[type];
    if (!metric) return { value: "--", unit: "" };
    if (type === "blood_pressure" && metric.secondary_value) {
      return { value: `${metric.value}/${metric.secondary_value}`, unit: metric.unit || "mmHg" };
    }
    return { value: String(metric.value), unit: metric.unit || "" };
  };

  const metrics = [
    { type: "blood_pressure", icon: Activity, label: "Blood Pressure", color: "text-red-500", bgColor: "bg-red-500/10" },
    { type: "blood_sugar", icon: Droplets, label: "Blood Sugar", color: "text-blue-500", bgColor: "bg-blue-500/10" },
    { type: "weight", icon: Weight, label: "Weight", color: "text-green-500", bgColor: "bg-green-500/10" },
    { type: "temperature", icon: Thermometer, label: "Temperature", color: "text-orange-500", bgColor: "bg-orange-500/10" },
    { type: "heart_rate", icon: Heart, label: "Heart Rate", color: "text-pink-500", bgColor: "bg-pink-500/10" },
    { type: "oxygen_saturation", icon: Wind, label: "Oxygen", color: "text-purple-500", bgColor: "bg-purple-500/10" },
  ];

  const handleExportPDF = () => {
    toast.info("PDF export coming soon");
  };

  return (
    <AppLayout>
      <PageHeader
        title="Health Overview"
        subtitle="Your health metrics at a glance"
      />

      <div className="px-4 py-6 space-y-6">
        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button className="flex-1 gap-2" onClick={handleExportPDF}>
            <FileDown className="w-4 h-4" />
            Health Summary PDF
          </Button>
          <Button variant="outline" className="gap-2">
            <Plus className="w-4 h-4" />
            Add Measurement
          </Button>
        </div>

        {/* Profile Summary */}
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-4">
            <div className="flex justify-around text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">{profile?.height || "--"}</p>
                <p className="text-xs text-muted-foreground">Height (cm)</p>
              </div>
              <div className="border-l border-border px-4">
                <p className="text-2xl font-bold text-foreground">{profile?.weight || "--"}</p>
                <p className="text-xs text-muted-foreground">Weight (kg)</p>
              </div>
              <div className="border-l border-border pl-4">
                <p className="text-2xl font-bold text-foreground">--</p>
                <p className="text-xs text-muted-foreground">Blood Type</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Health Metrics Grid */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">Current Metrics</h2>
          {metricsLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-28 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {metrics.map((metric) => {
                const data = getMetricValue(metric.type);
                return (
                  <Card key={metric.type}>
                    <CardContent className="p-4">
                      <div className={`w-10 h-10 rounded-xl ${metric.bgColor} flex items-center justify-center mb-2`}>
                        <metric.icon className={`w-5 h-5 ${metric.color}`} />
                      </div>
                      <p className="text-xs text-muted-foreground">{metric.label}</p>
                      <p className="text-xl font-bold text-foreground">
                        {data.value} <span className="text-sm font-normal text-muted-foreground">{data.unit}</span>
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
};

export default HealthOverview;
