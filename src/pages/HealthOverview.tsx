import { useState, useMemo } from "react";
import { Heart, Activity, Droplets, Thermometer, Weight, Wind, FileDown, Plus, Share2, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { jsPDF } from "jspdf";
import { loadArabicFont, isRTLLanguage } from "@/lib/pdfFonts";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useLatestHealthMetrics, useHealthMetrics, useAddHealthMetric } from "@/hooks/useHealthMetrics";
import { useProfile } from "@/hooks/useProfile";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { useAllergies } from "@/hooks/useAllergies";
import { useMedications } from "@/hooks/useMedications";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, subDays } from "date-fns";
import { enUS, de, fr, es, it, pt, ar, zhCN, Locale } from "date-fns/locale";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

// Map i18n language codes to date-fns locales
const dateLocales: Record<string, Locale> = {
  en: enUS,
  de: de,
  fr: fr,
  es: es,
  it: it,
  pt: pt,
  ar: ar,
  zh: zhCN,
};

const HealthOverview = () => {
  const { t, i18n } = useTranslation();
  
  // Get the date-fns locale based on current language
  const currentDateLocale = useMemo(() => {
    return dateLocales[i18n.language] || dateLocales.en;
  }, [i18n.language]);

  // Helper to translate record types
  const getRecordTypeLabel = (recordType: string) => {
    const typeMap: Record<string, string> = {
      prescription: t('records.prescription'),
      lab_result: t('records.labResult'),
      imaging: t('records.imaging'),
      report: t('records.report'),
      other: t('records.other'),
    };
    return typeMap[recordType] || recordType;
  };
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showPdfOptionsDialog, setShowPdfOptionsDialog] = useState(false);
  const [translateContent, setTranslateContent] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [selectedMetricTab, setSelectedMetricTab] = useState("heart_rate");
  const [showMeasurementDialog, setShowMeasurementDialog] = useState(false);
  const [measurementData, setMeasurementData] = useState({
    metric_type: "heart_rate" as "heart_rate" | "blood_pressure" | "blood_sugar" | "weight" | "temperature" | "oxygen_saturation" | "height" | "bmi",
    value: "",
    secondary_value: "",
    unit: "",
    notes: "",
  });
  
  const { data: latestMetrics, isLoading: metricsLoading } = useLatestHealthMetrics();
  const { data: allMetrics } = useHealthMetrics();
  const { data: profile } = useProfile();
  const { data: records } = useMedicalRecords();
  const { data: allergies } = useAllergies();
  const { data: medications } = useMedications();
  const addHealthMetric = useAddHealthMetric();

  const getMetricValue = (type: string) => {
    const metric = latestMetrics?.[type];
    if (!metric) return { value: "--", unit: "" };
    if (type === "blood_pressure" && metric.secondary_value) {
      return { value: `${metric.value}/${metric.secondary_value}`, unit: metric.unit || "mmHg" };
    }
    return { value: String(metric.value), unit: metric.unit || "" };
  };

  const metrics = [
    { type: "heart_rate", icon: Heart, labelKey: "health.heartRate", color: "#ec4899", bgColor: "bg-pink-500/10", unit: "bpm" },
    { type: "blood_pressure", icon: Activity, labelKey: "health.bloodPressure", color: "#ef4444", bgColor: "bg-red-500/10", unit: "mmHg" },
    { type: "blood_sugar", icon: Droplets, labelKey: "health.bloodSugar", color: "#3b82f6", bgColor: "bg-blue-500/10", unit: "mg/dL" },
    { type: "weight", icon: Weight, labelKey: "health.weight", color: "#22c55e", bgColor: "bg-green-500/10", unit: "kg" },
    { type: "temperature", icon: Thermometer, labelKey: "health.temperature", color: "#f97316", bgColor: "bg-orange-500/10", unit: "°F" },
    { type: "oxygen_saturation", icon: Wind, labelKey: "health.oxygen", color: "#a855f7", bgColor: "bg-purple-500/10", unit: "%" },
  ];

  const getMetricUnit = (type: string) => {
    const metric = metrics.find(m => m.type === type);
    return metric?.unit || "";
  };

  const handleAddMeasurement = async () => {
    if (!measurementData.value) {
      toast.error("Please enter a value");
      return;
    }

    try {
      await addHealthMetric.mutateAsync({
        metric_type: measurementData.metric_type,
        value: parseFloat(measurementData.value),
        secondary_value: measurementData.secondary_value ? parseFloat(measurementData.secondary_value) : null,
        unit: getMetricUnit(measurementData.metric_type),
        notes: measurementData.notes || null,
      });
      toast.success("Measurement added successfully");
      setShowMeasurementDialog(false);
      setMeasurementData({
        metric_type: "heart_rate",
        value: "",
        secondary_value: "",
        unit: "",
        notes: "",
      });
    } catch (error) {
      toast.error("Failed to add measurement");
    }
  };

  // Get historical data for a specific metric type
  const getMetricHistory = (metricType: string) => {
    if (!allMetrics) return [];
    
    const filtered = allMetrics
      .filter(m => m.metric_type === metricType)
      .sort((a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime())
      .slice(-30); // Last 30 entries

    return filtered.map(m => ({
      date: format(new Date(m.measured_at), "MMM d", { locale: currentDateLocale }),
      value: m.value,
      secondary: m.secondary_value,
      fullDate: format(new Date(m.measured_at), "PPp", { locale: currentDateLocale }),
    }));
  };

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const metric = metrics.find(m => m.type === selectedMetricTab);
      return (
        <div className="bg-popover border rounded-lg shadow-lg p-3">
          <p className="text-sm text-muted-foreground">{payload[0].payload.fullDate}</p>
          <p className="font-bold text-lg">
            {payload[0].value}
            {payload[0].payload.secondary && `/${payload[0].payload.secondary}`}
            {' '}<span className="text-sm font-normal text-muted-foreground">{metric?.unit}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  const generateHealthSummaryPDF = async (shouldTranslate: boolean = false) => {
    setIsGeneratingPDF(true);
    setShowPdfOptionsDialog(false);
    
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPos = 20;
      const lineHeight = 7;
      const margin = 20;
      
      // Check if we need Arabic font support
      const isArabic = isRTLLanguage(i18n.language);
      
      // Load Arabic font if needed
      if (isArabic) {
        try {
          await loadArabicFont(doc);
        } catch (fontError) {
          console.error("Failed to load Arabic font:", fontError);
          toast.error(t('health.arabicFontError') || "Failed to load Arabic font");
          setIsGeneratingPDF(false);
          return;
        }
      }

      // Helper function to set font based on language
      const setDocFont = (style: "normal" | "bold" = "normal") => {
        if (isArabic) {
          doc.setFont("Amiri", "normal"); // Amiri doesn't have bold variant
        } else {
          doc.setFont("helvetica", style);
        }
      };

      // Helper function for text positioning in RTL
      const getTextX = (defaultX: number, isHeader: boolean = false) => {
        if (isArabic) {
          return isHeader ? pageWidth / 2 : pageWidth - margin;
        }
        return defaultX;
      };

      // Helper function for text alignment in RTL
      const getTextAlign = (defaultAlign: "left" | "center" | "right"): "left" | "center" | "right" => {
        if (isArabic) {
          if (defaultAlign === "left") return "right";
          if (defaultAlign === "right") return "left";
        }
        return defaultAlign;
      };

      // Prepare records for potential translation
      const sortedRecords = [...(records || [])].sort((a, b) => {
        const dateA = a.record_date ? new Date(a.record_date).getTime() : 0;
        const dateB = b.record_date ? new Date(b.record_date).getTime() : 0;
        return dateB - dateA;
      });

      const medicalHistoryRecords = sortedRecords.filter(r => 
        r.record_type !== "lab_result" || 
        !r.title.toLowerCase().includes("blood pressure") &&
        !r.title.toLowerCase().includes("heart rate") &&
        !r.title.toLowerCase().includes("temperature")
      );

      // Translation map for medical records
      let translationMap: Record<string, { title: string; description: string | null }> = {};

      // Translate content if requested and not in English
      if (shouldTranslate && i18n.language !== 'en' && medicalHistoryRecords.length > 0) {
        setIsTranslating(true);
        try {
          const itemsToTranslate = medicalHistoryRecords.map(r => ({
            id: r.id,
            title: r.title,
            description: r.description || undefined,
          }));

          const { data, error } = await supabase.functions.invoke('translate-medical-content', {
            body: {
              items: itemsToTranslate,
              targetLanguage: i18n.language,
            },
          });

          if (error) {
            console.error('Translation error:', error);
            toast.error(t('health.translationFailed'));
          } else if (data?.translations) {
            translationMap = data.translations;
          }
        } catch (translationError) {
          console.error('Translation failed:', translationError);
          toast.error(t('health.translationFailed'));
        } finally {
          setIsTranslating(false);
        }
      }

      // Title - translated
      doc.setFontSize(20);
      setDocFont("bold");
      doc.text(t('health.pdfTitle'), pageWidth / 2, yPos, { align: "center" });
      yPos += 15;

      // Date - translated
      doc.setFontSize(10);
      setDocFont("normal");
      doc.text(`${t('health.pdfGenerated')}: ${format(new Date(), "PPP", { locale: currentDateLocale })}`, getTextX(pageWidth / 2, true), yPos, { align: "center" });
      yPos += 15;

      // Personal Information - translated
      doc.setFontSize(14);
      setDocFont("bold");
      doc.text(t('health.pdfPersonalInfo'), getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += 10;
      
      doc.setFontSize(10);
      setDocFont("normal");
      doc.text(`${t('health.pdfName')}: ${profile?.full_name || t('health.pdfNotSpecified')}`, getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += lineHeight;
      doc.text(`${t('health.pdfDateOfBirth')}: ${profile?.date_of_birth ? format(new Date(profile.date_of_birth), "PPP", { locale: currentDateLocale }) : t('health.pdfNotSpecified')}`, getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += lineHeight;
      doc.text(`${t('health.height')}: ${profile?.height ? `${profile.height} cm` : t('health.pdfNotSpecified')}`, getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += lineHeight;
      doc.text(`${t('health.weight')}: ${profile?.weight ? `${profile.weight} kg` : t('health.pdfNotSpecified')}`, getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += 15;

      // Allergies - translated
      doc.setFontSize(14);
      setDocFont("bold");
      doc.text(t('health.pdfAllergies'), getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += 10;
      
      doc.setFontSize(10);
      setDocFont("normal");
      if (allergies && allergies.length > 0) {
        allergies.forEach((allergy) => {
          doc.text(`• ${allergy.allergen}${allergy.reaction ? ` - ${allergy.reaction}` : ""}${allergy.severity ? ` (${allergy.severity})` : ""}`, getTextX(margin), yPos, { align: getTextAlign("left") });
          yPos += lineHeight;
        });
      } else {
        doc.text(t('health.pdfNoKnownAllergies'), getTextX(margin), yPos, { align: getTextAlign("left") });
        yPos += lineHeight;
      }
      yPos += 10;

      // Current Medications - translated
      doc.setFontSize(14);
      setDocFont("bold");
      doc.text(t('health.pdfCurrentMedications'), getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += 10;
      
      doc.setFontSize(10);
      setDocFont("normal");
      const activeMeds = medications?.filter(m => m.is_active) || [];
      if (activeMeds.length > 0) {
        activeMeds.forEach((med) => {
          const medText = `• ${med.name}${med.dosage ? ` - ${med.dosage}` : ""}${med.frequency ? ` (${med.frequency})` : ""}`;
          const lines = doc.splitTextToSize(medText, pageWidth - 2 * margin);
          doc.text(lines, getTextX(margin), yPos, { align: getTextAlign("left") });
          yPos += lines.length * lineHeight;
        });
      } else {
        doc.text(t('health.pdfNoCurrentMedications'), getTextX(margin), yPos, { align: getTextAlign("left") });
        yPos += lineHeight;
      }
      yPos += 10;

      // Check if we need a new page
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      // Medical History - translated
      doc.setFontSize(14);
      setDocFont("bold");
      doc.text(t('health.pdfMedicalHistory'), getTextX(margin), yPos, { align: getTextAlign("left") });
      yPos += 10;
      
      doc.setFontSize(10);
      setDocFont("normal");

      if (medicalHistoryRecords.length > 0) {
        medicalHistoryRecords.forEach((record) => {
          if (yPos > 270) {
            doc.addPage();
            yPos = 20;
          }
          
          // Use translated content if available
          const translated = translationMap[record.id];
          const displayTitle = translated?.title || record.title;
          const displayDescription = translated?.description !== undefined ? translated.description : record.description;
          
          const dateStr = record.record_date ? format(new Date(record.record_date), "PP", { locale: currentDateLocale }) : t('health.pdfNoDate');
          const recordTypeLabel = getRecordTypeLabel(record.record_type);
          setDocFont("bold");
          
          if (isArabic) {
            // For Arabic, combine date and title on one line with proper alignment
            doc.text(`${displayTitle} (${recordTypeLabel}) - ${dateStr}`, getTextX(margin), yPos, { align: getTextAlign("left") });
          } else {
            doc.text(`${dateStr}`, margin, yPos);
            setDocFont("normal");
            doc.text(` - ${displayTitle} (${recordTypeLabel})`, margin + 30, yPos);
          }
          yPos += lineHeight;
          
          setDocFont("normal");
          if (displayDescription) {
            const descLines = doc.splitTextToSize(displayDescription, pageWidth - 2 * margin - 10);
            descLines.forEach((line: string) => {
              if (yPos > 280) {
                doc.addPage();
                yPos = 20;
              }
              doc.text(`  ${line}`, getTextX(isArabic ? margin : margin + 5), yPos, { align: getTextAlign("left") });
              yPos += lineHeight - 1;
            });
          }
          
          if (record.doctor_name) {
            doc.text(`  ${t('health.pdfDoctor')}: ${record.doctor_name}`, getTextX(isArabic ? margin : margin + 5), yPos, { align: getTextAlign("left") });
            yPos += lineHeight;
          }
          
          yPos += 3;
        });
      } else {
        doc.text(t('health.pdfNoMedicalHistory'), getTextX(margin), yPos, { align: getTextAlign("left") });
        yPos += lineHeight;
      }

      // Footer - translated
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        setDocFont("normal");
        doc.setTextColor(128);
        // Handle Chinese page numbering format differently
        const pageText = i18n.language === 'zh' 
          ? `${t('health.pdfPage')}${i}${t('health.pdfOf')}${pageCount}页 | ${t('health.pdfFooter')}`
          : `${t('health.pdfPage')} ${i} ${t('health.pdfOf')} ${pageCount} | ${t('health.pdfFooter')}`;
        doc.text(
          pageText,
          pageWidth / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }

      // Get translated filename
      const pdfFilename = `${t('health.pdfFilename')}.pdf`;

      // Save or share the PDF
      const pdfBlob = doc.output("blob");
      
      if (navigator.share && navigator.canShare) {
        const file = new File([pdfBlob], pdfFilename, { type: "application/pdf" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: t('health.pdfShareTitle'),
              text: t('health.pdfShareText'),
            });
            toast.success(t('health.pdfShared'));
          } catch (err) {
            doc.save(pdfFilename);
            toast.success(t('health.pdfDownloaded'));
          }
        } else {
          doc.save(pdfFilename);
          toast.success(t('health.pdfDownloaded'));
        }
      } else {
        doc.save(pdfFilename);
        toast.success(t('health.pdfDownloaded'));
      }
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(t('health.pdfFailed'));
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const currentMetric = metrics.find(m => m.type === selectedMetricTab);
  const chartData = getMetricHistory(selectedMetricTab);

  return (
    <AppLayout>
      <PageHeader
        title={t("health.title")}
        subtitle={t("health.subtitle")}
        showBack
      />

      <div className="px-4 py-6 space-y-6">
        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button 
            className="flex-1 gap-2" 
            onClick={() => setShowPdfOptionsDialog(true)}
            disabled={isGeneratingPDF || isTranslating}
          >
            {isGeneratingPDF || isTranslating ? (
              <>{isTranslating ? t('health.translating') : t('health.generating')}</>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                {t('health.healthSummaryPDF')}
              </>
            )}
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowMeasurementDialog(true)}>
            <Plus className="w-4 h-4" />
            {t('health.addMeasurement')}
          </Button>
        </div>

        {/* Profile Summary */}
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-4">
            <div className="flex justify-around text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">{profile?.height || "--"}</p>
                <p className="text-xs text-muted-foreground">{t('health.height')} (cm)</p>
              </div>
              <div className="border-l border-border px-4">
                <p className="text-2xl font-bold text-foreground">{profile?.weight || "--"}</p>
                <p className="text-xs text-muted-foreground">{t('health.weight')} (kg)</p>
              </div>
              <div className="border-l border-border pl-4">
                <p className="text-2xl font-bold text-destructive">{profile?.blood_type || "--"}</p>
                <p className="text-xs text-muted-foreground">{t('health.bloodType')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Health Metrics Grid */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">{t('health.currentMetrics')}</h2>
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
                  <Card 
                    key={metric.type}
                    className={`cursor-pointer transition-all ${
                      selectedMetricTab === metric.type ? 'ring-2 ring-primary' : 'hover:shadow-md'
                    }`}
                    onClick={() => setSelectedMetricTab(metric.type)}
                  >
                    <CardContent className="p-4">
                      <div className={`w-10 h-10 rounded-xl ${metric.bgColor} flex items-center justify-center mb-2`}>
                        <metric.icon className="w-5 h-5" style={{ color: metric.color }} />
                      </div>
                      <p className="text-xs text-muted-foreground">{t(metric.labelKey)}</p>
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

        {/* Metric History Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              {currentMetric && <currentMetric.icon className="w-5 h-5" style={{ color: currentMetric.color }} />}
              {currentMetric && t(currentMetric.labelKey)} {t('health.history')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`gradient-${selectedMetricTab}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={currentMetric?.color} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={currentMetric?.color} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      axisLine={{ stroke: 'hsl(var(--border))' }}
                    />
                    <YAxis 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      axisLine={{ stroke: 'hsl(var(--border))' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke={currentMetric?.color}
                      strokeWidth={2}
                      fill={`url(#gradient-${selectedMetricTab})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center">
                <div className="text-center">
                  <currentMetric.icon className="w-12 h-12 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {t('health.noDataYet')}
                  </p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowMeasurementDialog(true)}>
                    {t('health.addMeasurement')}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Card about PDF */}
        <Card className="bg-muted/30">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Share2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-foreground text-sm">{t('health.shareHealthSummary')}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('health.shareDescription')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* PDF Options Dialog */}
      <Dialog open={showPdfOptionsDialog} onOpenChange={setShowPdfOptionsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileDown className="w-5 h-5" />
              {t('health.healthSummaryPDF')}
            </DialogTitle>
            <DialogDescription>
              {t('health.translateContentHint')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Only show translation option when not in English */}
            {i18n.language !== 'en' && (
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
                <div className="flex items-center gap-3">
                  <Languages className="w-5 h-5 text-primary" />
                  <div>
                    <Label htmlFor="translate-toggle" className="text-sm font-medium cursor-pointer">
                      {t('health.translateContent')}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {t('health.translateContentHint')}
                    </p>
                  </div>
                </div>
                <Switch
                  id="translate-toggle"
                  checked={translateContent}
                  onCheckedChange={setTranslateContent}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPdfOptionsDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button 
              onClick={() => generateHealthSummaryPDF(translateContent)}
              disabled={isGeneratingPDF || isTranslating}
            >
              {isTranslating ? (
                <>{t('health.translating')}</>
              ) : isGeneratingPDF ? (
                <>{t('health.generating')}</>
              ) : (
                <>
                  <FileDown className="w-4 h-4 mr-2" />
                  {t('health.healthSummaryPDF')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Measurement Dialog */}
      <Dialog open={showMeasurementDialog} onOpenChange={setShowMeasurementDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('health.addMeasurement')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t('health.metricType')}</Label>
              <Select 
                value={measurementData.metric_type} 
                onValueChange={(value: any) => setMeasurementData({ ...measurementData, metric_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('health.selectMetric')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="heart_rate">{t('health.heartRate')} (bpm)</SelectItem>
                  <SelectItem value="blood_pressure">{t('health.bloodPressure')} (mmHg)</SelectItem>
                  <SelectItem value="blood_sugar">{t('health.bloodSugar')} (mg/dL)</SelectItem>
                  <SelectItem value="weight">{t('health.weight')} (kg)</SelectItem>
                  <SelectItem value="temperature">{t('health.temperature')} (°F)</SelectItem>
                  <SelectItem value="oxygen_saturation">{t('health.oxygen')} (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {measurementData.metric_type === "blood_pressure" ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Systolic</Label>
                  <Input 
                    type="number"
                    placeholder="e.g., 120" 
                    value={measurementData.value}
                    onChange={(e) => setMeasurementData({ ...measurementData, value: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Diastolic</Label>
                  <Input 
                    type="number"
                    placeholder="e.g., 80" 
                    value={measurementData.secondary_value}
                    onChange={(e) => setMeasurementData({ ...measurementData, secondary_value: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>{t('health.value')}</Label>
                <Input 
                  type="number"
                  placeholder={t('health.value')}
                  value={measurementData.value}
                  onChange={(e) => setMeasurementData({ ...measurementData, value: e.target.value })}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>{t('health.notes')} ({t('common.cancel').toLowerCase()})</Label>
              <Input 
                placeholder={t('health.notes')} 
                value={measurementData.notes}
                onChange={(e) => setMeasurementData({ ...measurementData, notes: e.target.value })}
              />
            </div>

            <Button 
              className="w-full" 
              onClick={handleAddMeasurement}
              disabled={addHealthMetric.isPending}
            >
              {addHealthMetric.isPending ? t('common.loading') : t('common.save')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default HealthOverview;
