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

import { usePredictionNotifications } from "@/hooks/usePredictionNotifications";
import { useMedicationReminders } from "@/hooks/useMedicationReminders";
import { useUserSettings, useUpdateUserSettings } from "@/hooks/useUserSettings";
import { toast } from "sonner";

// Push Notifications Card Component with Master Switch
function PushNotificationsCard() {
  const { getNotificationState, requestPermission } = usePredictionNotifications();
  const { data: settings } = useUserSettings();
  const updateSettings = useUpdateUserSettings();

  const [permissionState, setPermissionState] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    const { supported, permission } = getNotificationState();
    setPermissionState(supported ? permission : "unsupported");
  }, [getNotificationState]);

  // Option 2: masterEnabled is based on DB preference, independent of browser permission
  const masterEnabled = !!settings?.notifications_enabled;

  const handleMasterToggle = async (checked: boolean) => {
    if (checked) {
      // Request browser permission when enabling master switch (if not already granted/denied)
      if (permissionState === "default") {
        await requestPermission();
        const { permission } = getNotificationState();
        setPermissionState(permission);
      }
      // Always save to DB regardless of browser permission result (Option 2)
      await updateSettings.mutateAsync({ notifications_enabled: true });
    } else {
      await updateSettings.mutateAsync({ notifications_enabled: false });
    }
  };

  const setSubEnabled = async (key: "medication_reminders" | "appointment_reminders" | "mood_predictions_enabled" | "weekly_email_digest" | "goal_deadline_reminders" | "goal_streak_notifications" | "weekly_summary_notification", checked: boolean) => {
    await updateSettings.mutateAsync({ [key]: checked });
  };

  if (permissionState === "unsupported") return null;

  const medsChecked = !!settings?.medication_reminders;
  const appointmentsChecked = !!settings?.appointment_reminders;
  const wellnessChecked = !!settings?.mood_predictions_enabled;
  const emailDigestChecked = !!settings?.weekly_email_digest;
  const goalDeadlineChecked = !!settings?.goal_deadline_reminders;
  const goalStreakChecked = !!settings?.goal_streak_notifications;
  const weeklySummaryChecked = !!settings?.weekly_summary_notification;

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <div>
              <Label className="font-medium">Push Notifications</Label>
              <p className="text-sm text-muted-foreground">Receive browser notifications</p>
            </div>
          </div>
          <Switch
            checked={masterEnabled}
            onCheckedChange={handleMasterToggle}
            disabled={updateSettings.isPending}
          />
        </div>

        {/* Sub-settings always visible when master is on */}
        {masterEnabled && (
          <div className="ml-[52px] space-y-3">
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Medication Reminders</p>
                <p className="text-xs text-muted-foreground">Daily medication alerts</p>
              </div>
              <Switch
                checked={medsChecked}
                onCheckedChange={(checked) => setSubEnabled("medication_reminders", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Appointment Reminders</p>
                <p className="text-xs text-muted-foreground">Upcoming appointment alerts</p>
              </div>
              <Switch
                checked={appointmentsChecked}
                onCheckedChange={(checked) => setSubEnabled("appointment_reminders", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Wellness Follow-ups</p>
                <p className="text-xs text-muted-foreground">Suggestion check-ins & mood predictions</p>
              </div>
              <Switch
                checked={wellnessChecked}
                onCheckedChange={(checked) => setSubEnabled("mood_predictions_enabled", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Weekly Email Digest</p>
                <p className="text-xs text-muted-foreground">Wellness progress summary via email</p>
              </div>
              <Switch
                checked={emailDigestChecked}
                onCheckedChange={(checked) => setSubEnabled("weekly_email_digest", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Goal Deadline Reminders</p>
                <p className="text-xs text-muted-foreground">Alerts when goals are about to expire</p>
              </div>
              <Switch
                checked={goalDeadlineChecked}
                onCheckedChange={(checked) => setSubEnabled("goal_deadline_reminders", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Goal Streak Notifications</p>
                <p className="text-xs text-muted-foreground">Celebrate when you're on a streak</p>
              </div>
              <Switch
                checked={goalStreakChecked}
                onCheckedChange={(checked) => setSubEnabled("goal_streak_notifications", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/50">
              <div className="flex-1">
                <p className="text-sm font-medium">Weekly Summary Notification</p>
                <p className="text-xs text-muted-foreground">Weekly goals & suggestions completion summary</p>
              </div>
              <Switch
                checked={weeklySummaryChecked}
                onCheckedChange={(checked) => setSubEnabled("weekly_summary_notification", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
          </div>
        )}

        {/* Unblock instructions when browser has blocked notifications */}
        {permissionState === "denied" && (
          <div className="ml-[52px] p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-500 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  Notifications blocked by browser
                </p>
                <p className="text-xs text-muted-foreground">
                  To enable notifications, click the lock/info icon in your browser's address bar, 
                  find "Notifications" and change it to "Allow", then refresh the page.
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const Settings = () => {
  const qrRef = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddAllergyDialog, setShowAddAllergyDialog] = useState(false);
  const [language, setLanguage] = useState(i18n.language || "en");
  
  // Sync language changes with i18n
  useEffect(() => {
    if (language !== i18n.language) {
      i18n.changeLanguage(language);
    }
  }, [language, i18n]);
  const [newAllergy, setNewAllergy] = useState({ allergen: "", reaction: "" });

  const { user, signOut } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: allergies, isLoading: allergiesLoading } = useAllergies();
  const { data: medications, isLoading: medsLoading } = useActiveMedications();
  const updateProfile = useUpdateProfile();
  const addAllergy = useAddAllergy();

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

  // Generate QR code data in plain text format - displays all info directly when scanned
  // NOTE: Many QR scanner apps try to "smart-detect" phone numbers and will show only a Call action.
  // To avoid that, we format the phone with separators so it remains readable but not auto-detected.
  const generateQRData = () => {
    const allergyList = emergencyInfo.allergies.length > 0
      ? emergencyInfo.allergies.join(", ")
      : "None";

    const medicationList = emergencyInfo.medications.length > 0
      ? emergencyInfo.medications
          .map((m) => `${m.name}${m.dosage ? ` (${m.dosage})` : ""}`)
          .join(", ")
      : "None";

    const gender = profile?.gender
      ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1).replace(/_/g, " ")
      : "Not set";

    const height = profile?.height ? `${profile.height} cm` : "Not set";
    const weight = profile?.weight ? `${profile.weight} kg` : "Not set";

    const rawPhone = emergencyInfo.emergencyContact.phone;
    const safePhone = rawPhone && rawPhone !== "Not set"
      ? rawPhone.replace(/\d/g, (d) => `${d} `).replace(/\s+/g, " ").trim()
      : "Not set";

    return [
      "EMERGENCY MEDICAL INFO",
      "---",
      `Patient: ${emergencyInfo.name}`,
      `DOB: ${emergencyInfo.dateOfBirth}`,
      `Gender: ${gender}`,
      `Height: ${height}`,
      `Weight: ${weight}`,
      `Blood Type: ${emergencyInfo.bloodType}`,
      "---",
      `Allergies: ${allergyList}`,
      `Medications: ${medicationList}`,
      "---",
      `Emergency Contact Name: ${emergencyInfo.emergencyContact.name}`,
      `Emergency Contact Phone: ${safePhone}`,
    ].join("\n");
  };

  const handleDownloadQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    
    img.onload = () => {
      canvas.width = 300;
      canvas.height = 300;
      ctx?.fillRect(0, 0, canvas.width, canvas.height);
      ctx!.fillStyle = "white";
      ctx?.fillRect(0, 0, canvas.width, canvas.height);
      ctx?.drawImage(img, 0, 0, 300, 300);
      
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = "emergency-qr-code.png";
      downloadLink.href = pngFile;
      downloadLink.click();
      toast.success("QR code downloaded");
    };
    
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handlePrintQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Emergency QR Code</title>
            <style>
              body { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; font-family: system-ui, sans-serif; }
              h1 { color: #dc2626; margin-bottom: 20px; }
              .info { margin-top: 20px; text-align: center; max-width: 300px; }
              .warning { color: #dc2626; font-weight: bold; margin-top: 10px; }
            </style>
          </head>
          <body>
            <h1>🚨 EMERGENCY MEDICAL INFO</h1>
            ${svgData}
            <div class="info">
              <p><strong>${emergencyInfo.name}</strong></p>
              <p>Blood Type: <strong style="color: #dc2626;">${emergencyInfo.bloodType}</strong></p>
              <p class="warning">Scan QR for full medical details</p>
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
    
    img.onload = async () => {
      canvas.width = 300;
      canvas.height = 300;
      ctx!.fillStyle = "white";
      ctx?.fillRect(0, 0, canvas.width, canvas.height);
      ctx?.drawImage(img, 0, 0, 300, 300);
      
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
            title: "Emergency Medical Info QR Code",
            text: `Emergency medical information for ${emergencyInfo.name}. Blood type: ${emergencyInfo.bloodType}. Scan the QR code for full details.`,
            files: [file],
          });
          toast.success("Shared successfully");
        } else if (navigator.share) {
          // Fallback: share without file (just text)
          await navigator.share({
            title: "Emergency Medical Info",
            text: `🚨 Emergency Medical Info for ${emergencyInfo.name}\n\nBlood Type: ${emergencyInfo.bloodType}\nAllergies: ${emergencyInfo.allergies.join(", ") || "None"}\nMedications: ${emergencyInfo.medications.map(m => m.name).join(", ") || "None"}\n\nEmergency Contact: ${emergencyInfo.emergencyContact.name} (${emergencyInfo.emergencyContact.phone})`,
          });
          toast.success("Shared successfully");
        } else {
          // Fallback for desktop: copy to clipboard
          await navigator.clipboard.writeText(
            `🚨 Emergency Medical Info for ${emergencyInfo.name}\n\nBlood Type: ${emergencyInfo.bloodType}\nAllergies: ${emergencyInfo.allergies.join(", ") || "None"}\nMedications: ${emergencyInfo.medications.map(m => m.name).join(", ") || "None"}\n\nEmergency Contact: ${emergencyInfo.emergencyContact.name} (${emergencyInfo.emergencyContact.phone})`
          );
          toast.success("Emergency info copied to clipboard");
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          toast.error("Failed to share");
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
              General
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1 text-xs sm:text-sm">
              <Bell className="w-4 h-4 hidden sm:block" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="profiles" className="gap-1 text-xs sm:text-sm">
              <Users className="w-4 h-4 hidden sm:block" />
              Profiles
            </TabsTrigger>
            <TabsTrigger value="privacy" className="gap-1 text-xs sm:text-sm">
              <Shield className="w-4 h-4 hidden sm:block" />
              Privacy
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
                      <Label className="font-medium">Language</Label>
                      <p className="text-sm text-muted-foreground">Choose your preferred language</p>
                    </div>
                  </div>
                  <Select value={language} onValueChange={setLanguage}>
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
                      <Label className="font-medium">Emergency QR Code</Label>
                      <p className="text-sm text-muted-foreground">Generate scannable emergency info</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            {/* Export Data */}
            <Card className="cursor-pointer hover:bg-muted/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Download className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <Label className="font-medium">Export Data</Label>
                      <p className="text-sm text-muted-foreground">Download your health data</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            {/* Account Section */}
            <div className="space-y-3 pt-4">
              <h3 className="font-semibold text-foreground">Account</h3>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <User className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{user?.email}</p>
                      <p className="text-xs text-muted-foreground">Logged in</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Button 
                variant="outline" 
                className="w-full gap-2 text-destructive hover:text-destructive"
                onClick={signOut}
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </Button>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="mt-4 space-y-4">
            <PushNotificationsCard />
          </TabsContent>

          {/* Profiles Tab */}
          <TabsContent value="profiles" className="mt-4 space-y-4">
            {/* Personalization */}
            <PersonalizationCard />

            {/* Personal Profile */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Personal Profile</h3>
                  <Button variant="ghost" size="sm" onClick={openEditDialog}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Name</span>
                    <span className="text-sm font-medium">{profile?.full_name || "Not set"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Date of Birth</span>
                    <span className="text-sm font-medium">
                      {profile?.date_of_birth 
                        ? new Date(profile.date_of_birth).toLocaleDateString()
                        : "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Height</span>
                    <span className="text-sm font-medium">{profile?.height ? `${profile.height} cm` : "Not set"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Weight</span>
                    <span className="text-sm font-medium">{profile?.weight ? `${profile.weight} kg` : "Not set"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Gender</span>
                    <span className="text-sm font-medium capitalize">{profile?.gender?.replace(/_/g, ' ') || "Not set"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Blood Type</span>
                    <span className="text-sm font-medium text-destructive">{profile?.blood_type || "Not set"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Emergency Contact</span>
                    <span className="text-sm font-medium">
                      {profile?.emergency_contact_name || "Not set"}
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
                  <h3 className="font-semibold">Allergies</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowAddAllergyDialog(true)}>
                    Add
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
                  <p className="text-sm text-muted-foreground">No allergies recorded</p>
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
                    <Label className="font-medium">Data Sharing</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow anonymous data for research
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-medium">Biometric Login</Label>
                    <p className="text-sm text-muted-foreground">
                      Use fingerprint or face to unlock
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-medium">Lock Screen Access</Label>
                    <p className="text-sm text-muted-foreground">
                      Show emergency info without unlocking
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your health data is stored securely and encrypted. We never share your 
                  personal information with third parties without your explicit consent.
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
              <span className="text-sm font-medium">Call Emergency Services</span>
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
                size={200}
                level="M"
                includeMargin={true}
                bgColor="#ffffff"
                fgColor="#000000"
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
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input 
                placeholder="Your full name" 
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Date of Birth</Label>
              <Input 
                type="date" 
                value={editForm.date_of_birth}
                onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Height (cm)</Label>
                <Input 
                  type="number"
                  placeholder="e.g., 175" 
                  value={editForm.height}
                  onChange={(e) => setEditForm({ ...editForm, height: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Weight (kg)</Label>
                <Input 
                  type="number"
                  placeholder="e.g., 70" 
                  value={editForm.weight}
                  onChange={(e) => setEditForm({ ...editForm, weight: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <Select 
                value={editForm.gender} 
                onValueChange={(value: "male" | "female" | "other" | "prefer_not_to_say") => setEditForm({ ...editForm, gender: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Blood Type</Label>
              <Select 
                value={editForm.blood_type} 
                onValueChange={(value) => setEditForm({ ...editForm, blood_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood type" />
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
              <h4 className="font-medium mb-3">Emergency Contact</h4>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Contact Name</Label>
                  <Input 
                    placeholder="e.g., John Doe" 
                    value={editForm.emergency_contact_name}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value })}
                    maxLength={100}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Contact Phone</Label>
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
              {updateProfile.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Allergy Dialog */}
      <Dialog open={showAddAllergyDialog} onOpenChange={setShowAddAllergyDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Allergy</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Allergen *</Label>
              <Input 
                placeholder="e.g., Penicillin" 
                value={newAllergy.allergen}
                onChange={(e) => setNewAllergy({ ...newAllergy, allergen: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Reaction</Label>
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
              {addAllergy.isPending ? "Adding..." : "Add Allergy"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default Settings;
