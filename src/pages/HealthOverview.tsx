import { useState } from "react";
import { Heart, Activity, Droplets, Thermometer, Weight, Wind, FileDown, Plus, Share2 } from "lucide-react";
import { jsPDF } from "jspdf";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLatestHealthMetrics, useHealthMetrics } from "@/hooks/useHealthMetrics";
import { useProfile } from "@/hooks/useProfile";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { useAllergies } from "@/hooks/useAllergies";
import { useMedications } from "@/hooks/useMedications";
import { toast } from "sonner";
import { format } from "date-fns";

const HealthOverview = () => {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const { data: latestMetrics, isLoading: metricsLoading } = useLatestHealthMetrics();
  const { data: allMetrics } = useHealthMetrics();
  const { data: profile } = useProfile();
  const { data: records } = useMedicalRecords();
  const { data: allergies } = useAllergies();
  const { data: medications } = useMedications();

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

  const generateHealthSummaryPDF = async () => {
    setIsGeneratingPDF(true);
    
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPos = 20;
      const lineHeight = 7;
      const margin = 20;

      // Helper function to add text with word wrap
      const addWrappedText = (text: string, x: number, y: number, maxWidth: number) => {
        const lines = doc.splitTextToSize(text, maxWidth);
        doc.text(lines, x, y);
        return lines.length * lineHeight;
      };

      // Title
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("Health Summary Report", pageWidth / 2, yPos, { align: "center" });
      yPos += 15;

      // Date
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated: ${format(new Date(), "MMMM d, yyyy")}`, pageWidth / 2, yPos, { align: "center" });
      yPos += 15;

      // Personal Information
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Personal Information", margin, yPos);
      yPos += 10;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Name: ${profile?.full_name || "Not specified"}`, margin, yPos);
      yPos += lineHeight;
      doc.text(`Date of Birth: ${profile?.date_of_birth ? format(new Date(profile.date_of_birth), "MMMM d, yyyy") : "Not specified"}`, margin, yPos);
      yPos += lineHeight;
      doc.text(`Height: ${profile?.height ? `${profile.height} cm` : "Not specified"}`, margin, yPos);
      yPos += lineHeight;
      doc.text(`Weight: ${profile?.weight ? `${profile.weight} kg` : "Not specified"}`, margin, yPos);
      yPos += 15;

      // Allergies
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Allergies", margin, yPos);
      yPos += 10;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      if (allergies && allergies.length > 0) {
        allergies.forEach((allergy) => {
          doc.text(`• ${allergy.allergen}${allergy.reaction ? ` - ${allergy.reaction}` : ""}${allergy.severity ? ` (${allergy.severity})` : ""}`, margin, yPos);
          yPos += lineHeight;
        });
      } else {
        doc.text("No known allergies", margin, yPos);
        yPos += lineHeight;
      }
      yPos += 10;

      // Current Medications
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Current Medications", margin, yPos);
      yPos += 10;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const activeMeds = medications?.filter(m => m.is_active) || [];
      if (activeMeds.length > 0) {
        activeMeds.forEach((med) => {
          const medText = `• ${med.name}${med.dosage ? ` - ${med.dosage}` : ""}${med.frequency ? ` (${med.frequency})` : ""}`;
          yPos += addWrappedText(medText, margin, yPos, pageWidth - 2 * margin);
        });
      } else {
        doc.text("No current medications", margin, yPos);
        yPos += lineHeight;
      }
      yPos += 10;

      // Check if we need a new page
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      // Medical History (from records) - chronologically organized
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Medical History", margin, yPos);
      yPos += 10;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      
      // Sort records by date (most recent first)
      const sortedRecords = [...(records || [])].sort((a, b) => {
        const dateA = a.record_date ? new Date(a.record_date).getTime() : 0;
        const dateB = b.record_date ? new Date(b.record_date).getTime() : 0;
        return dateB - dateA;
      });

      // Filter to relevant medical history (exclude vitals-related records)
      const medicalHistoryRecords = sortedRecords.filter(r => 
        r.record_type !== "lab_result" || 
        !r.title.toLowerCase().includes("blood pressure") &&
        !r.title.toLowerCase().includes("heart rate") &&
        !r.title.toLowerCase().includes("temperature")
      );

      if (medicalHistoryRecords.length > 0) {
        medicalHistoryRecords.forEach((record) => {
          // Check if we need a new page
          if (yPos > 270) {
            doc.addPage();
            yPos = 20;
          }
          
          const dateStr = record.record_date ? format(new Date(record.record_date), "MMM d, yyyy") : "No date";
          doc.setFont("helvetica", "bold");
          doc.text(`${dateStr}`, margin, yPos);
          doc.setFont("helvetica", "normal");
          doc.text(` - ${record.title}`, margin + 25, yPos);
          yPos += lineHeight;
          
          if (record.description) {
            const descLines = doc.splitTextToSize(record.description, pageWidth - 2 * margin - 10);
            descLines.forEach((line: string) => {
              if (yPos > 280) {
                doc.addPage();
                yPos = 20;
              }
              doc.text(`  ${line}`, margin + 5, yPos);
              yPos += lineHeight - 1;
            });
          }
          
          if (record.doctor_name) {
            doc.text(`  Doctor: ${record.doctor_name}`, margin + 5, yPos);
            yPos += lineHeight;
          }
          
          yPos += 3;
        });
      } else {
        doc.text("No medical history records", margin, yPos);
        yPos += lineHeight;
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(128);
        doc.text(
          `Page ${i} of ${pageCount} | HealthGuardian - Personal Health Record`,
          pageWidth / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }

      // Save or share the PDF
      const pdfBlob = doc.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);
      
      // Try to use Web Share API if available
      if (navigator.share && navigator.canShare) {
        const file = new File([pdfBlob], "health-summary.pdf", { type: "application/pdf" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: "Health Summary Report",
              text: "My Health Summary from HealthGuardian",
            });
            toast.success("PDF shared successfully");
          } catch (err) {
            // User cancelled or share failed, fall back to download
            doc.save("health-summary.pdf");
            toast.success("PDF downloaded successfully");
          }
        } else {
          doc.save("health-summary.pdf");
          toast.success("PDF downloaded successfully");
        }
      } else {
        doc.save("health-summary.pdf");
        toast.success("PDF downloaded successfully");
      }
      
      URL.revokeObjectURL(pdfUrl);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsGeneratingPDF(false);
    }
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
          <Button 
            className="flex-1 gap-2" 
            onClick={generateHealthSummaryPDF}
            disabled={isGeneratingPDF}
          >
            {isGeneratingPDF ? (
              <>Generating...</>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                Health Summary PDF
              </>
            )}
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

        {/* Info Card about PDF */}
        <Card className="bg-muted/30">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Share2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-foreground text-sm">Share Your Health Summary</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Generate a PDF containing your medical history, allergies, medications, and health records. 
                  Share via WhatsApp, email, or any app.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default HealthOverview;
