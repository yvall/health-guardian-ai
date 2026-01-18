import { FileText, Pill, Upload, Bot, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { useMedications } from "@/hooks/useMedications";
import { format } from "date-fns";

const Medical = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: records } = useMedicalRecords();
  const { data: medications } = useMedications();

  const tiles = [
    {
      icon: FileText,
      label: t('medical.records'),
      subtitle: `${records?.length || 0} ${t('common.documents')}`,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      path: "/medical/records",
    },
    {
      icon: Pill,
      label: t('medical.medications'),
      subtitle: `${medications?.length || 0} ${t('common.medications')}`,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      path: "/medical/medications",
    },
    {
      icon: Upload,
      label: t('medical.uploadDocument'),
      subtitle: t('medical.scanOrUpload'),
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
      path: "/medical/records?upload=true",
    },
    {
      icon: Bot,
      label: t('medical.aiAssistant'),
      subtitle: t('medical.askAboutRecords'),
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      path: "/chat",
    },
  ];

  return (
    <AppLayout>
      <PageHeader
        title={t("medical.title")}
        subtitle={t("medical.subtitle")}
      />

      <div className="px-4 py-6 space-y-4">
        {/* Summary Banner */}
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">{t('medical.yourMedicalHub')}</h3>
                <p className="text-sm text-muted-foreground">
                  {records?.length || 0} {t('common.documents')} • {medications?.length || 0} {t('common.medications')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation Tiles */}
        <div className="grid grid-cols-2 gap-4">
          {tiles.map((tile) => (
            <Card
              key={tile.path}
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

        {/* Recent Activity */}
        <section>
          <h2 className="font-semibold text-foreground mb-3">{t('medical.recentActivity')}</h2>
          <Card>
            <CardContent className="p-4 space-y-3">
              {records && records.length > 0 ? (
                records.slice(0, 3).map((record) => (
                  <div 
                    key={record.id} 
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => navigate("/medical/records")}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{record.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {record.created_at ? format(new Date(record.created_at), "MMM d, h:mm a") : t('common.noData')}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {t('medical.noRecentRecords')}
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
};

export default Medical;