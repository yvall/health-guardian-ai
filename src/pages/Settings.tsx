import { useState, useEffect, useRef } from "react";
import {
  Settings as SettingsIcon,
  QrCode,
  Share2,
  Edit2,
  Phone,
  AlertCircle,
  Globe,
  Bell,
  LogOut,
  Download,
  User,
  Users,
  Shield,
  ChevronRight,
  Printer
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmergencyCard } from "@/components/emergency/EmergencyCard";
import { PersonalizationCard } from "@/components/settings/PersonalizationCard";
import { SharedLinksManager } from "@/components/settings/SharedLinksManager";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProfile, useUpdateProfile } from "@/hooks/useProfile";
import { useAllergies, useAddAllergy } from "@/hooks/useAllergies";
import { useActiveMedications } from "@/hooks/useMedications";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { usePredictionNotifications } from "@/hooks/usePredictionNotifications";
import { useMedicationReminders } from "@/hooks/useMedicationReminders";
import { useUserSettings, useUpdateUserSettings } from "@/hooks/useUserSettings";
import { toast } from "sonner";

import { PushNotificationsCard, EmailNotificationsCard } from "@/components/settings/NotificationsSettings";
import { BackupScheduleSettings } from "@/components/settings/BackupScheduleSettings";

const Settings = () => {
  const qrRef = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddAllergyDialog, setShowAddAllergyDialog] = useState(false);
  const [emergencyShareToken, setEmergencyShareToken] = useState<string | null>(null);
  const [newAllergy, setNewAllergy] = useState({ allergen: "", reaction: "" });
  const [isExporting, setIsExporting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { user, signOut } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: allergies, isLoading: allergiesLoading } = useAllergies();
  const { data: medications, isLoading: medsLoading } = useActiveMedications();
  const updateProfile = useUpdateProfile();
  const addAllergy = useAddAllergy();
  
  // Get current language from i18n (synced from profile on app load)
  const currentLanguage = i18n.language?.split('-')[0] || 'en';
  
  // Handle language change - update i18n and save to profile
  const handleLanguageChange = async (newLanguage: string) => {
    i18n.changeLanguage(newLanguage);
    localStorage.setItem('i18nextLng', newLanguage);
    
    // Save to profile in database (only for supported DB languages)
    const supportedDbLanguages = ['en', 'fr', 'ar', 'de', 'es', 'it', 'pt', 'zh'];
    try {
      if (supportedDbLanguages.includes(newLanguage)) {
        await updateProfile.mutateAsync({
          language: newLanguage as 'en' | 'fr' | 'ar' | 'de',
        });
      }
      toast.success(t('settings.languageUpdated') || 'Language updated');
    } catch (error) {
      console.error('Failed to save language preference:', error);
    }
  };

  // Fetch or create emergency share token
  useEffect(() => {
    const getOrCreateShareToken = async () => {
      if (!user?.id) return;
      
      try {
        const { data: existing, error: fetchError } = await supabase
          .from('emergency_shares')
          .select('share_token')
          .eq('user_id', user.id)
          .maybeSingle();
        
        if (fetchError) {
          console.error('Error fetching emergency share:', fetchError);
          return;
        }
        
        if (existing) {
          setEmergencyShareToken(existing.share_token);
        } else {
          // Create a new token
          const newToken = crypto.randomUUID();
          const { error: insertError } = await supabase
            .from('emergency_shares')
            .insert({ user_id: user.id, share_token: newToken });
          
          if (insertError) {
            console.error('Error creating emergency share:', insertError);
            return;
          }
          
          setEmergencyShareToken(newToken);
        }
      } catch (err) {
        console.error('Unexpected error in getOrCreateShareToken:', err);
      }
    };
    
    getOrCreateShareToken();
  }, [user?.id]);

  const [editForm, setEditForm] = useState({
    full_name: "",
    date_of_birth: "",
    height: "",
    weight: "",
    gender: "" as "male" | "female" | "other" | "prefer_not_to_say" | "",
    blood_type: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  });

  const isLoading = profileLoading || allergiesLoading || medsLoading;

  const emergencyInfo = {
    name: profile?.full_name || "Not set",
    dateOfBirth: profile?.date_of_birth 
      ? new Date(profile.date_of_birth).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : "Not set",
    bloodType: profile?.blood_type || "Not set",
    allergies: allergies?.map(a => a.allergen) || [],
    conditions: [],
    medications: medications?.map(m => ({ 
      name: m.name, 
      dosage: m.dosage ? `${m.dosage} ${m.frequency || ''}`.trim() : "" 
    })) || [],
    emergencyContact: {
      name: profile?.emergency_contact_name || "Not set",
      phone: profile?.emergency_contact_phone || "Not set",
    },
  };

  // Generate QR code data as a URL link - prefer published domain for public access
  const getPublicAppUrl = () => {
    const configuredUrl = import.meta.env.VITE_PUBLIC_APP_URL;
    if (configuredUrl && configuredUrl.trim()) {
      return configuredUrl.trim().replace(/\/$/, ''); // Remove trailing slash
    }
    // Fallback to current origin (works for published app)
    return window.location.origin;
  };

  const generateQRData = () => {
    if (!emergencyShareToken) return '';
    return `${getPublicAppUrl()}/emergency/${emergencyShareToken}`;
  };

  const handleDownloadQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    
    img.onload = () => {
      const exportSize = 512;
      canvas.width = exportSize;
      canvas.height = exportSize;
      if (ctx) {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, exportSize, exportSize);
      }
      
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = "emergency-qr-code.png";
      downloadLink.href = pngFile;
      downloadLink.click();
      toast.success(t("emergencyQR.qrDownloaded"));
    };
    
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handlePrintQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      const printTitle = t("emergencyQR.printTitle");
      const bloodTypeLabel = t("emergencyQR.bloodType");
      const scanText = t("emergencyQR.scanForDetails");
      
      printWindow.document.write(`
        <html>
          <head>
            <title>${printTitle}</title>
            <style>
              body { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; font-family: system-ui, sans-serif; }
              h1 { color: #dc2626; margin-bottom: 20px; }
              .info { margin-top: 20px; text-align: center; max-width: 300px; }
              .warning { color: #dc2626; font-weight: bold; margin-top: 10px; }
            </style>
          </head>
          <body>
            <h1>🚨 ${printTitle}</h1>
            ${svgData}
            <div class="info">
              <p><strong>${emergencyInfo.name}</strong></p>
              <p>${bloodTypeLabel}: <strong style="color: #dc2626;">${emergencyInfo.bloodType}</strong></p>
              <p class="warning">${scanText}</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleShareQR = async () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    
    const noneText = t("emergencyQR.none");
    const allergiesText = emergencyInfo.allergies.join(", ") || noneText;
    const medicationsText = emergencyInfo.medications.map(m => m.name).join(", ") || noneText;
    
    img.onload = async () => {
      const exportSize = 512;
      canvas.width = exportSize;
      canvas.height = exportSize;
      if (ctx) {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, exportSize, exportSize);
      }
      
      try {
        // Convert canvas to blob
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Failed to create blob"));
          }, "image/png");
        });

        const file = new File([blob], "emergency-qr-code.png", { type: "image/png" });
        
        // Check if Web Share API with files is supported
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: t("emergencyQR.shareTitle"),
            text: t("emergencyQR.shareText", { name: emergencyInfo.name, bloodType: emergencyInfo.bloodType }),
            files: [file],
          });
          toast.success(t("emergencyQR.sharedSuccessfully"));
        } else if (navigator.share) {
          // Fallback: share without file (just text)
          await navigator.share({
            title: t("emergencyQR.title"),
            text: t("emergencyQR.shareTextFull", { 
              name: emergencyInfo.name, 
              bloodType: emergencyInfo.bloodType,
              allergies: allergiesText,
              medications: medicationsText,
              contactName: emergencyInfo.emergencyContact.name,
              contactPhone: emergencyInfo.emergencyContact.phone
            }),
          });
          toast.success(t("emergencyQR.sharedSuccessfully"));
        } else {
          // Fallback for desktop: copy to clipboard
          await navigator.clipboard.writeText(
            t("emergencyQR.shareTextFull", { 
              name: emergencyInfo.name, 
              bloodType: emergencyInfo.bloodType,
              allergies: allergiesText,
              medications: medicationsText,
              contactName: emergencyInfo.emergencyContact.name,
              contactPhone: emergencyInfo.emergencyContact.phone
            })
          );
          toast.success(t("emergencyQR.copiedToClipboard"));
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          toast.error(t("emergencyQR.failedToShare"));
        }
      }
    };
    
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleEditProfile = async () => {
    try {
      await updateProfile.mutateAsync({
        full_name: editForm.full_name || null,
        date_of_birth: editForm.date_of_birth || null,
        height: editForm.height ? parseFloat(editForm.height) : null,
        weight: editForm.weight ? parseFloat(editForm.weight) : null,
        gender: editForm.gender || null,
        blood_type: editForm.blood_type || null,
        emergency_contact_name: editForm.emergency_contact_name || null,
        emergency_contact_phone: editForm.emergency_contact_phone || null,
      });
      toast.success("Profile updated");
      setShowEditDialog(false);
    } catch (error) {
      toast.error("Failed to update profile");
    }
  };

  const handleAddAllergy = async () => {
    if (!newAllergy.allergen.trim()) {
      toast.error("Please enter an allergen");
      return;
    }
    try {
      await addAllergy.mutateAsync({
        allergen: newAllergy.allergen,
        reaction: newAllergy.reaction || null,
      });
      toast.success("Allergy added");
      setShowAddAllergyDialog(false);
      setNewAllergy({ allergen: "", reaction: "" });
    } catch (error) {
      toast.error("Failed to add allergy");
    }
  };

  const openEditDialog = () => {
    setEditForm({
      full_name: profile?.full_name || "",
      date_of_birth: profile?.date_of_birth || "",
      height: profile?.height?.toString() || "",
      weight: profile?.weight?.toString() || "",
      gender: profile?.gender || "",
      blood_type: profile?.blood_type || "",
      emergency_contact_name: profile?.emergency_contact_name || "",
      emergency_contact_phone: profile?.emergency_contact_phone || "",
    });
    setShowEditDialog(true);
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      // Gather all user data
      const exportData: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        profile: profile || null,
        allergies: allergies || [],
        medications: medications || [],
      };

      // Fetch additional data
      const [
        { data: records },
        { data: appointments },
        { data: journals },
        { data: healthMetrics },
        { data: moodEntries },
      ] = await Promise.all([
        supabase.from('medical_records').select('*').eq('user_id', user!.id).is('deleted_at', null),
        supabase.from('appointments').select('*').eq('user_id', user!.id),
        supabase.from('journals').select('*').eq('user_id', user!.id).is('deleted_at', null),
        supabase.from('health_metrics').select('*').eq('user_id', user!.id),
        supabase.from('mood_entries').select('*').eq('user_id', user!.id),
      ]);

      exportData.medicalRecords = records || [];
      exportData.appointments = appointments || [];
      exportData.journals = journals || [];
      exportData.healthMetrics = healthMetrics || [];
      exportData.moodEntries = moodEntries || [];

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `health-data-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(t('settings.exportSuccess') || 'Data exported successfully');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error(t('settings.exportFailed') || 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      window.location.href = '/auth';
    } catch (error) {
      console.error('Logout failed:', error);
      toast.error(t('settings.logoutFailed') || 'Failed to log out');
      setIsLoggingOut(false);
    }
  };

  const languages = [
    { code: "en", label: "English", flag: "🇬🇧" },
    { code: "de", label: "Deutsch", flag: "🇩🇪" },
    { code: "fr", label: "Français", flag: "🇫🇷" },
    { code: "ar", label: "العربية", flag: "🇸🇦" },
    { code: "es", label: "Español", flag: "🇪🇸" },
    { code: "it", label: "Italiano", flag: "🇮🇹" },
    { code: "pt", label: "Português", flag: "🇵🇹" },
    { code: "zh", label: "中文", flag: "🇨🇳" },
  ];

  if (isLoading) {
    return (
      <AppLayout>
        <PageHeader title="Settings" subtitle="Manage your preferences" />
        <div className="px-4 py-4 space-y-4">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader
        title={t("settings.title")}
        subtitle={t("settings.general")}
        showBack
      />

      <div className="px-4 py-4">
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-muted/50">
            <TabsTrigger value="general" className="gap-1 text-xs sm:text-sm">
              <SettingsIcon className="w-4 h-4 hidden sm:block" />
              {t("settings.general")}
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1 text-xs sm:text-sm">
              <Bell className="w-4 h-4 hidden sm:block" />
              {t("settings.notifications")}
            </TabsTrigger>
            <TabsTrigger value="profiles" className="gap-1 text-xs sm:text-sm">
              <Users className="w-4 h-4 hidden sm:block" />
              {t("settings.profiles")}
            </TabsTrigger>
            <TabsTrigger value="privacy" className="gap-1 text-xs sm:text-sm">
              <Shield className="w-4 h-4 hidden sm:block" />
              {t("settings.privacy")}
            </TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value="general" className="mt-4 space-y-4">
            {/* Language Selector */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Globe className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <Label className="font-medium">{t("settings.language")}</Label>
                      <p className="text-sm text-muted-foreground">{t("settings.chooseLanguage")}</p>
                    </div>
                  </div>
                  <Select value={currentLanguage} onValueChange={handleLanguageChange}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {languages.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          <span className="flex items-center gap-2">
                            <span>{lang.flag}</span>
                            <span>{lang.label}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Emergency QR Code */}
            <Card className="cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => setShowQRDialog(true)}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                      <QrCode className="w-5 h-5 text-destructive" />
                    </div>
                    <div>
                      <Label className="font-medium">{t("settings.emergencyQR")}</Label>
                      <p className="text-sm text-muted-foreground">{t("settings.emergencyQRDesc")}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            {/* Export Data */}
            <Card 
              className="cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={handleExportData}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      {isExporting ? (
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Download className="w-5 h-5 text-primary" />
                      )}
                    </div>
                    <div>
                      <Label className="font-medium">{t("settings.exportData")}</Label>
                      <p className="text-sm text-muted-foreground">{t("settings.exportDataDesc")}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            {/* Account Section */}
            <div className="space-y-3 pt-4">
              <h3 className="font-semibold text-foreground">{t("settings.account")}</h3>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <User className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{user?.email}</p>
                      <p className="text-xs text-muted-foreground">{t("common.loggedIn")}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Button 
                variant="outline" 
                className="w-full gap-2 text-destructive hover:text-destructive"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? (
                  <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                {isLoggingOut ? t("common.loading") : t("settings.logout")}
              </Button>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="mt-4 space-y-4">
            <PushNotificationsCard />
            <EmailNotificationsCard />
            <BackupScheduleSettings />
          </TabsContent>

          {/* Profiles Tab */}
          <TabsContent value="profiles" className="mt-4 space-y-4">
            {/* Personalization */}
            <PersonalizationCard />

            {/* Personal Profile */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">{t("settings.personalProfile")}</h3>
                  <Button variant="ghost" size="sm" onClick={openEditDialog}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("settings.name")}</span>
                    <span className="text-sm font-medium">{profile?.full_name || t("common.notSet")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("settings.dateOfBirth")}</span>
                    <span className="text-sm font-medium">
                      {profile?.date_of_birth 
                        ? new Date(profile.date_of_birth).toLocaleDateString(i18n.language)
                        : t("common.notSet")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("health.height")}</span>
                    <span className="text-sm font-medium">{profile?.height ? `${profile.height} cm` : t("common.notSet")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("health.weight")}</span>
                    <span className="text-sm font-medium">{profile?.weight ? `${profile.weight} kg` : t("common.notSet")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("settings.gender")}</span>
                    <span className="text-sm font-medium capitalize">{profile?.gender ? t(`settings.${profile.gender}`) : t("common.notSet")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("health.bloodType")}</span>
                    <span className="text-sm font-medium text-destructive">{profile?.blood_type || t("common.notSet")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{t("settings.emergencyContact")}</span>
                    <span className="text-sm font-medium">
                      {profile?.emergency_contact_name || t("common.notSet")}
                      {profile?.emergency_contact_phone && ` (${profile.emergency_contact_phone})`}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Allergies */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">{t("settings.allergies")}</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowAddAllergyDialog(true)}>
                    {t("common.add")}
                  </Button>
                </div>
                {allergies && allergies.length > 0 ? (
                  <div className="space-y-2">
                    {allergies.map((allergy) => (
                      <div key={allergy.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
                        <AlertCircle className="w-4 h-4 text-warning" />
                        <span className="text-sm">{allergy.allergen}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("settings.noAllergies")}</p>
                )}
              </CardContent>
            </Card>

            {/* Emergency Card Preview */}
            <EmergencyCard
              info={emergencyInfo}
              onGenerateQR={() => setShowQRDialog(true)}
              onShare={() => toast.info("Sharing coming soon")}
            />
          </TabsContent>

          {/* Privacy Tab */}
          <TabsContent value="privacy" className="mt-4 space-y-4">
            {/* Shared Medical Records Manager */}
            <SharedLinksManager />
            <Card>
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-medium">{t("settings.dataSharing")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.dataSharingDesc")}
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-medium">{t("settings.biometricLogin")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.biometricLoginDesc")}
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-medium">{t("settings.lockScreenAccess")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.lockScreenAccessDesc")}
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("settings.privacyNote")}
                </p>
              </CardContent>
            </Card>

            {/* Call Emergency Button */}
            <Button 
              variant="outline" 
              className="w-full h-auto py-4 flex items-center justify-center gap-3 border-destructive/20 hover:bg-destructive/5"
              onClick={() => window.location.href = 'tel:911'}
            >
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <Phone className="w-5 h-5 text-destructive" />
              </div>
              <span className="text-sm font-medium">{t("settings.callEmergency")}</span>
            </Button>
          </TabsContent>
        </Tabs>
      </div>

      {/* QR Code Dialog */}
      <Dialog open={showQRDialog} onOpenChange={setShowQRDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-destructive" />
              Emergency QR Code
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center py-4">
            <div 
              ref={qrRef}
              className="p-4 bg-white rounded-xl shadow-sm"
            >
              <QRCodeSVG 
                value={generateQRData()} 
                size={320}
                level="H"
                includeMargin={true}
                bgColor="#ffffff"
                fgColor="#000000"
                marginSize={4}
              />
            </div>
            <div className="mt-4 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                {emergencyInfo.name}
              </p>
              <p className="text-xs text-muted-foreground">
                Blood Type: <span className="font-semibold text-destructive">{emergencyInfo.bloodType}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Scan with any phone camera to view medical info
              </p>
            </div>
            <div className="flex flex-wrap gap-2 mt-4 justify-center">
              <Button variant="outline" size="sm" className="gap-2" onClick={handleDownloadQR}>
                <Download className="w-4 h-4" />
                Download
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={handlePrintQR}>
                <Printer className="w-4 h-4" />
                Print
              </Button>
              <Button variant="default" size="sm" className="gap-2" onClick={handleShareQR}>
                <Share2 className="w-4 h-4" />
                Share
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Profile Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("settings.editProfile")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("settings.fullName")}</Label>
              <Input 
                placeholder="Your full name" 
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("settings.dateOfBirth")}</Label>
              <Input 
                type="date" 
                value={editForm.date_of_birth}
                onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("health.height")} (cm)</Label>
                <Input 
                  type="number"
                  placeholder="e.g., 175" 
                  value={editForm.height}
                  onChange={(e) => setEditForm({ ...editForm, height: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t("health.weight")} (kg)</Label>
                <Input 
                  type="number"
                  placeholder="e.g., 70" 
                  value={editForm.weight}
                  onChange={(e) => setEditForm({ ...editForm, weight: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("settings.gender")}</Label>
              <Select 
                value={editForm.gender} 
                onValueChange={(value: "male" | "female" | "other" | "prefer_not_to_say") => setEditForm({ ...editForm, gender: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("settings.selectGender")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">{t("settings.male")}</SelectItem>
                  <SelectItem value="female">{t("settings.female")}</SelectItem>
                  <SelectItem value="other">{t("settings.other")}</SelectItem>
                  <SelectItem value="prefer_not_to_say">{t("settings.preferNotToSay")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("health.bloodType")}</Label>
              <Select 
                value={editForm.blood_type} 
                onValueChange={(value) => setEditForm({ ...editForm, blood_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("settings.selectBloodType")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A+">A+</SelectItem>
                  <SelectItem value="A-">A-</SelectItem>
                  <SelectItem value="B+">B+</SelectItem>
                  <SelectItem value="B-">B-</SelectItem>
                  <SelectItem value="AB+">AB+</SelectItem>
                  <SelectItem value="AB-">AB-</SelectItem>
                  <SelectItem value="O+">O+</SelectItem>
                  <SelectItem value="O-">O-</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">{t("settings.emergencyContact")}</h4>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t("settings.emergencyContactName")}</Label>
                  <Input 
                    placeholder="e.g., John Doe" 
                    value={editForm.emergency_contact_name}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value })}
                    maxLength={100}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("settings.emergencyContactPhone")}</Label>
                  <Input 
                    type="tel"
                    placeholder="e.g., +1 234 567 8900" 
                    value={editForm.emergency_contact_phone}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })}
                    maxLength={20}
                  />
                </div>
              </div>
            </div>
            <Button 
              className="w-full" 
              onClick={handleEditProfile}
              disabled={updateProfile.isPending}
            >
              {updateProfile.isPending ? t("common.saving") : t("settings.saveChanges")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Allergy Dialog */}
      <Dialog open={showAddAllergyDialog} onOpenChange={setShowAddAllergyDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settings.addAllergy")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("settings.allergen")} *</Label>
              <Input 
                placeholder="e.g., Penicillin" 
                value={newAllergy.allergen}
                onChange={(e) => setNewAllergy({ ...newAllergy, allergen: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("settings.reaction")}</Label>
              <Input 
                placeholder="e.g., Rash, difficulty breathing" 
                value={newAllergy.reaction}
                onChange={(e) => setNewAllergy({ ...newAllergy, reaction: e.target.value })}
              />
            </div>
            <Button 
              className="w-full" 
              onClick={handleAddAllergy}
              disabled={addAllergy.isPending}
            >
              {addAllergy.isPending ? t("common.adding") : t("settings.addAllergy")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default Settings;
