import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, Plus, Trash2, Clock, Calendar, Power } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useBackupSchedules,
  useCreateBackupSchedule,
  useUpdateBackupSchedule,
  useDeleteBackupSchedule,
  BackupType,
  BackupFrequency,
} from "@/hooks/useBackupSchedule";
import { format } from "date-fns";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export function BackupScheduleSettings() {
  const { t } = useTranslation();
  const { data: schedules, isLoading } = useBackupSchedules();
  const createSchedule = useCreateBackupSchedule();
  const updateSchedule = useUpdateBackupSchedule();
  const deleteSchedule = useDeleteBackupSchedule();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    backup_type: "both" as BackupType,
    frequency: "weekly" as BackupFrequency,
    day_of_week: 1,
    day_of_month: 1,
    include_attachments: false,
  });

  const handleCreate = async () => {
    await createSchedule.mutateAsync({
      backup_type: newSchedule.backup_type,
      frequency: newSchedule.frequency,
      day_of_week: newSchedule.frequency === "weekly" ? newSchedule.day_of_week : undefined,
      day_of_month: newSchedule.frequency === "monthly" ? newSchedule.day_of_month : undefined,
      include_attachments: newSchedule.include_attachments,
    });
    setShowCreateDialog(false);
    setNewSchedule({
      backup_type: "both",
      frequency: "weekly",
      day_of_week: 1,
      day_of_month: 1,
      include_attachments: false,
    });
  };

  const getBackupTypeLabel = (type: BackupType) => {
    switch (type) {
      case "medical_records":
        return "Medical Records";
      case "journals":
        return "Journals";
      case "both":
        return "Records & Journals";
    }
  };

  const getFrequencyLabel = (schedule: any) => {
    if (schedule.frequency === "daily") return "Daily at 8:00 AM";
    if (schedule.frequency === "weekly") {
      const day = DAYS_OF_WEEK.find((d) => d.value === schedule.day_of_week);
      return `Weekly on ${day?.label || "Monday"}`;
    }
    if (schedule.frequency === "monthly") {
      return `Monthly on day ${schedule.day_of_month}`;
    }
    return schedule.frequency;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg">Email Backups</CardTitle>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Add Schedule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Backup Schedule</DialogTitle>
                <DialogDescription>
                  Configure automatic email backups of your health data.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>What to backup</Label>
                  <Select
                    value={newSchedule.backup_type}
                    onValueChange={(v) =>
                      setNewSchedule({ ...newSchedule, backup_type: v as BackupType })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="medical_records">Medical Records Only</SelectItem>
                      <SelectItem value="journals">Journals Only</SelectItem>
                      <SelectItem value="both">Both Records & Journals</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={newSchedule.frequency}
                    onValueChange={(v) =>
                      setNewSchedule({ ...newSchedule, frequency: v as BackupFrequency })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {newSchedule.frequency === "weekly" && (
                  <div className="space-y-2">
                    <Label>Day of Week</Label>
                    <Select
                      value={String(newSchedule.day_of_week)}
                      onValueChange={(v) =>
                        setNewSchedule({ ...newSchedule, day_of_week: parseInt(v) })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DAYS_OF_WEEK.map((day) => (
                          <SelectItem key={day.value} value={String(day.value)}>
                            {day.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {newSchedule.frequency === "monthly" && (
                  <div className="space-y-2">
                    <Label>Day of Month</Label>
                    <Select
                      value={String(newSchedule.day_of_month)}
                      onValueChange={(v) =>
                        setNewSchedule({ ...newSchedule, day_of_month: parseInt(v) })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                          <SelectItem key={day} value={String(day)}>
                            {day}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <Label htmlFor="include-attachments">Include file attachments</Label>
                  <Switch
                    id="include-attachments"
                    checked={newSchedule.include_attachments}
                    onCheckedChange={(checked) =>
                      setNewSchedule({ ...newSchedule, include_attachments: checked })
                    }
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={createSchedule.isPending}>
                  {createSchedule.isPending ? "Creating..." : "Create Schedule"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <CardDescription>
          Automatically receive your health data via email on a schedule.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-4">Loading...</p>
        ) : schedules?.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No backup schedules configured. Create one to automatically receive your data via email.
          </p>
        ) : (
          schedules?.map((schedule) => (
            <div
              key={schedule.id}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={schedule.is_active ? "default" : "secondary"}>
                    {getBackupTypeLabel(schedule.backup_type)}
                  </Badge>
                  {!schedule.is_active && (
                    <Badge variant="outline" className="text-muted-foreground">
                      Paused
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {getFrequencyLabel(schedule)}
                </p>
                {schedule.next_backup_at && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Next: {format(new Date(schedule.next_backup_at), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    updateSchedule.mutate({ id: schedule.id, is_active: !schedule.is_active })
                  }
                >
                  <Power
                    className={`w-4 h-4 ${
                      schedule.is_active ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteSchedule.mutate(schedule.id)}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
