import { useState, useEffect } from "react";
import { Clock, MapPin, Sparkles, Trash2, Check, Loader2, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProfile } from "@/hooks/useProfile";
import { useHdProfile, useCalculateHdProfile, useDeleteHdProfile } from "@/hooks/useHdProfile";
import { useUserSettings, useUpdateUserSettings } from "@/hooks/useUserSettings";
import { toast } from "sonner";

// Common timezones grouped by region
const TIMEZONES = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Paris", label: "Paris, Berlin, Rome (CET)" },
  { value: "Europe/Moscow", label: "Moscow (MSK)" },
  { value: "America/New_York", label: "New York (EST/EDT)" },
  { value: "America/Chicago", label: "Chicago (CST/CDT)" },
  { value: "America/Denver", label: "Denver (MST/MDT)" },
  { value: "America/Los_Angeles", label: "Los Angeles (PST/PDT)" },
  { value: "America/Sao_Paulo", label: "São Paulo (BRT)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Asia/Shanghai", label: "China (CST)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
  { value: "Australia/Sydney", label: "Sydney (AEST/AEDT)" },
  { value: "Pacific/Auckland", label: "Auckland (NZST/NZDT)" },
];

export function PersonalizationCard() {
  const { data: profile } = useProfile();
  const { data: hdProfile, isLoading: hdLoading } = useHdProfile();
  const { data: settings } = useUserSettings();
  const calculateHd = useCalculateHdProfile();
  const deleteHd = useDeleteHdProfile();
  const updateSettings = useUpdateUserSettings();

  const [birthTime, setBirthTime] = useState("");
  const [birthLocation, setBirthLocation] = useState("");
  const [birthTimezone, setBirthTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  // Initialize from profile data
  useEffect(() => {
    if (profile) {
      setBirthTime((profile as any).birth_time || "");
      setBirthLocation((profile as any).birth_location || "");
      setBirthTimezone((profile as any).birth_timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
  }, [profile]);

  const hasRequiredData = profile?.date_of_birth && birthTime && birthLocation;
  const isPersonalizationEnabled = settings?.mood_predictions_enabled ?? true;

  const handleCalculate = async () => {
    if (!profile?.date_of_birth) {
      toast.error("Please add your date of birth in your profile first");
      return;
    }
    if (!birthTime) {
      toast.error("Please enter your birth time");
      return;
    }
    if (!birthLocation || birthLocation.trim().length < 2) {
      toast.error("Please enter a valid birth location (city, country)");
      return;
    }

    try {
      await calculateHd.mutateAsync({
        birth_date: profile.date_of_birth,
        birth_time: birthTime,
        birth_location: birthLocation.trim(),
        birth_timezone: birthTimezone,
      });
      toast.success("Personalization profile created");
    } catch (error: any) {
      toast.error(error?.message || "Failed to create personalization profile");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteHd.mutateAsync();
      toast.success("Personalization data removed");
    } catch (error) {
      toast.error("Failed to remove data");
    }
  };

  const handleToggle = async (checked: boolean) => {
    try {
      await updateSettings.mutateAsync({ mood_predictions_enabled: checked });
    } catch (error) {
      toast.error("Failed to update setting");
    }
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Personalized Insights</h3>
              <p className="text-sm text-muted-foreground">
                Enhance AI insights with your birth details
              </p>
            </div>
          </div>
          <Switch
            checked={isPersonalizationEnabled}
            onCheckedChange={handleToggle}
            disabled={updateSettings.isPending}
          />
        </div>

        {isPersonalizationEnabled && (
          <div className="space-y-4">
            {hdProfile ? (
              // Show status when profile exists
              <div className="p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium">Personalization active</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDelete}
                    disabled={deleteHd.isPending}
                    className="text-destructive hover:text-destructive"
                  >
                    {deleteHd.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Your AI insights are personalized based on your birth details
                </p>
              </div>
            ) : (
              // Show form to enter birth details
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Providing your exact birth time and location helps us create more personalized wellness insights.
                </p>
                
                {!profile?.date_of_birth && (
                  <p className="text-xs text-amber-600">
                    Please add your date of birth in your profile first.
                  </p>
                )}

                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Birth Time
                    </Label>
                    <Input
                      type="time"
                      value={birthTime}
                      onChange={(e) => setBirthTime(e.target.value)}
                      placeholder="e.g., 14:30"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      Birth Timezone
                    </Label>
                    <Select value={birthTimezone} onValueChange={setBirthTimezone}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        {TIMEZONES.map((tz) => (
                          <SelectItem key={tz.value} value={tz.value}>
                            {tz.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Birth Location
                    </Label>
                    <Input
                      type="text"
                      value={birthLocation}
                      onChange={(e) => setBirthLocation(e.target.value)}
                      placeholder="City, Country (e.g., London, UK)"
                    />
                  </div>

                  <Button
                    onClick={handleCalculate}
                    disabled={!hasRequiredData || calculateHd.isPending}
                    className="w-full"
                    size="sm"
                  >
                    {calculateHd.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Enable Personalization"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
