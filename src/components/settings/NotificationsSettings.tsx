import { useState, useEffect } from "react";
import { Bell, Mail, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePredictionNotifications } from "@/hooks/usePredictionNotifications";
import { useUserSettings, useUpdateUserSettings } from "@/hooks/useUserSettings";

export function PushNotificationsCard() {
  const { getNotificationState, requestPermission } = usePredictionNotifications();
  const { data: settings } = useUserSettings();
  const updateSettings = useUpdateUserSettings();

  const [permissionState, setPermissionState] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    const { supported, permission } = getNotificationState();
    setPermissionState(supported ? permission : "unsupported");
  }, [getNotificationState]);

  const masterEnabled = !!settings?.notifications_enabled;

  const handleMasterToggle = async (checked: boolean) => {
    if (checked) {
      if (permissionState === "default") {
        await requestPermission();
        const { permission } = getNotificationState();
        setPermissionState(permission);
      }
      await updateSettings.mutateAsync({ notifications_enabled: true });
    } else {
      await updateSettings.mutateAsync({ notifications_enabled: false });
    }
  };

  const setSubEnabled = async (key: "medication_reminders" | "appointment_reminders" | "mood_predictions_enabled" | "goal_deadline_reminders" | "goal_streak_notifications" | "weekly_summary_notification", checked: boolean) => {
    await updateSettings.mutateAsync({ [key]: checked });
  };

  if (permissionState === "unsupported") return null;

  const medsChecked = !!settings?.medication_reminders;
  const appointmentsChecked = !!settings?.appointment_reminders;
  const wellnessChecked = !!settings?.mood_predictions_enabled;
  const goalDeadlineChecked = !!settings?.goal_deadline_reminders;
  const goalStreakChecked = !!settings?.goal_streak_notifications;
  const weeklySummaryChecked = !!settings?.weekly_summary_notification;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" />
          Push Notifications
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        <div className="flex items-center justify-between py-2">
          <div>
            <Label className="font-medium">Enable Push Notifications</Label>
            <p className="text-xs text-muted-foreground">Receive browser notifications</p>
          </div>
          <Switch
            checked={masterEnabled}
            onCheckedChange={handleMasterToggle}
            disabled={updateSettings.isPending}
          />
        </div>

        {masterEnabled && (
          <div className="space-y-2 pt-2 border-t border-border/50">
            <div className="flex items-center justify-between py-1.5">
              <div className="flex-1">
                <p className="text-sm">Medication Reminders</p>
                <p className="text-xs text-muted-foreground">Daily medication alerts</p>
              </div>
              <Switch
                checked={medsChecked}
                onCheckedChange={(checked) => setSubEnabled("medication_reminders", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <div className="flex-1">
                <p className="text-sm">Appointment Reminders</p>
                <p className="text-xs text-muted-foreground">Upcoming appointment alerts</p>
              </div>
              <Switch
                checked={appointmentsChecked}
                onCheckedChange={(checked) => setSubEnabled("appointment_reminders", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <div className="flex-1">
                <p className="text-sm">Wellness Follow-ups</p>
                <p className="text-xs text-muted-foreground">Suggestion check-ins & mood predictions</p>
              </div>
              <Switch
                checked={wellnessChecked}
                onCheckedChange={(checked) => setSubEnabled("mood_predictions_enabled", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <div className="flex-1">
                <p className="text-sm">Goal Deadline Reminders</p>
                <p className="text-xs text-muted-foreground">Alerts when goals are about to expire</p>
              </div>
              <Switch
                checked={goalDeadlineChecked}
                onCheckedChange={(checked) => setSubEnabled("goal_deadline_reminders", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <div className="flex-1">
                <p className="text-sm">Goal Streak Notifications</p>
                <p className="text-xs text-muted-foreground">Celebrate when you're on a streak</p>
              </div>
              <Switch
                checked={goalStreakChecked}
                onCheckedChange={(checked) => setSubEnabled("goal_streak_notifications", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <div className="flex-1">
                <p className="text-sm">Weekly Summary</p>
                <p className="text-xs text-muted-foreground">Weekly goals & suggestions recap</p>
              </div>
              <Switch
                checked={weeklySummaryChecked}
                onCheckedChange={(checked) => setSubEnabled("weekly_summary_notification", checked)}
                disabled={updateSettings.isPending}
              />
            </div>
          </div>
        )}

        {permissionState === "denied" && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-500 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  Notifications blocked by browser
                </p>
                <p className="text-xs text-muted-foreground">
                  Click the lock icon in your browser's address bar, find "Notifications" and change it to "Allow".
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function EmailNotificationsCard() {
  const { data: settings } = useUserSettings();
  const updateSettings = useUpdateUserSettings();

  const emailDigestChecked = !!settings?.weekly_email_digest;

  const handleToggle = async (key: "weekly_email_digest", checked: boolean) => {
    await updateSettings.mutateAsync({ [key]: checked });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Mail className="w-4 h-4 text-primary" />
          Email Notifications
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        <div className="flex items-center justify-between py-1.5">
          <div className="flex-1">
            <p className="text-sm">Weekly Email Digest</p>
            <p className="text-xs text-muted-foreground">Wellness progress summary via email</p>
          </div>
          <Switch
            checked={emailDigestChecked}
            onCheckedChange={(checked) => handleToggle("weekly_email_digest", checked)}
            disabled={updateSettings.isPending}
          />
        </div>
      </CardContent>
    </Card>
  );
}
