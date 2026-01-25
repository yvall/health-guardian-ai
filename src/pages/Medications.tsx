import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Filter, AlertTriangle, Pill, Clock, Bell, ChevronDown, ChevronUp, X, BellRing, Edit2, Trash2, Upload, Loader2, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { MedicationCard } from "@/components/medications/MedicationCard";
import { DrugInteractionAlert } from "@/components/medications/DrugInteractionAlert";
import { PrescriptionUpload } from "@/components/upload/PrescriptionUpload";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { useMedications, useAddMedication, useUpdateMedication, useDeleteMedication } from "@/hooks/useMedications";
import { useMedicationReminders } from "@/hooks/useMedicationReminders";
import { useUnacknowledgedInteractions, useAcknowledgeInteraction, useDrugInteractions } from "@/hooks/useDrugInteractions";
import { useDocumentParser, ParsedMedicalDocument } from "@/hooks/useDocumentParser";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { toast } from "sonner";

const Medications = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [recordFilter, setRecordFilter] = useState<string>("all"); // "all", "none", or record id
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showParsedDialog, setShowParsedDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingMed, setEditingMed] = useState<any>(null);
  const [parsedData, setParsedData] = useState<ParsedMedicalDocument | null>(null);
  const [editableMeds, setEditableMeds] = useState<Array<{
    name: string;
    dosage: string;
    frequency: string;
    instructions: string;
    included: boolean;
  }>>([]);
  const [activeTab, setActiveTab] = useState("medications");
  
  // Form state for manual entry
  const [newMed, setNewMed] = useState({
    name: "",
    dosage: "",
    frequency: "",
    instructions: "",
    reminder_enabled: false,
    reminder_times: [] as string[],
    medical_record_id: null as string | null,
  });

  // Form state for editing
  const [editForm, setEditForm] = useState({
    name: "",
    dosage: "",
    frequency: "",
    instructions: "",
    reminder_enabled: false,
    reminder_times: [] as string[],
    is_active: true,
    medical_record_id: null as string | null,
  });

  const [newReminderTime, setNewReminderTime] = useState("08:00");

  // Translation state for medications
  const [translationMap, setTranslationMap] = useState<Record<string, { name: string; instructions: string | null }>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [lastTranslatedLanguage, setLastTranslatedLanguage] = useState<string | null>(null);

  const { data: medications, isLoading } = useMedications();
  const { data: medicalRecords } = useMedicalRecords();
  const { data: unacknowledgedInteractions } = useUnacknowledgedInteractions();
  const { data: allInteractions } = useDrugInteractions();
  const acknowledgeInteraction = useAcknowledgeInteraction();
  const addMedication = useAddMedication();
  const updateMedication = useUpdateMedication();
  const deleteMedication = useDeleteMedication();
  const { getNotificationState, requestPermission, setupReminders } = useMedicationReminders();
  const { parseDocument, isProcessing, error: parseError } = useDocumentParser();

  // Update editForm when editingMed changes
  useEffect(() => {
    if (editingMed) {
      setEditForm({
        name: editingMed.name || "",
        dosage: editingMed.dosage || "",
        frequency: editingMed.frequency || "",
        instructions: editingMed.instructions || "",
        reminder_enabled: editingMed.reminder_enabled || false,
        reminder_times: Array.isArray(editingMed.reminder_times) ? editingMed.reminder_times : [],
        is_active: editingMed.is_active ?? true,
        medical_record_id: editingMed.medical_record_id || null,
      });
    }
  }, [editingMed]);
  
  const notificationState = getNotificationState();

  // Auto-translate medications when language changes
  const translateMedications = useCallback(async (targetLanguage: string) => {
    if (!medications || medications.length === 0) return;
    
    setIsTranslating(true);
    try {
      const itemsToTranslate = medications.map(med => ({
        id: med.id,
        title: med.name,
        description: med.instructions || undefined,
      }));

      const { data, error } = await supabase.functions.invoke('translate-medical-content', {
        body: { items: itemsToTranslate, targetLanguage }
      });

      if (error) throw error;
      
      if (data?.translations) {
        const newMap: Record<string, { name: string; instructions: string | null }> = {};
        Object.entries(data.translations).forEach(([id, translation]: [string, any]) => {
          newMap[id] = {
            name: translation.title,
            instructions: translation.description,
          };
        });
        setTranslationMap(newMap);
        setLastTranslatedLanguage(targetLanguage);
      }
    } catch (error) {
      console.error('Translation error:', error);
    } finally {
      setIsTranslating(false);
    }
  }, [medications]);

  // Auto-translate on language change
  useEffect(() => {
    const currentLang = i18n.language?.split('-')[0] || 'en';
    
    if (currentLang === 'en') {
      setTranslationMap({});
      setLastTranslatedLanguage(null);
      return;
    }

    if (medications && medications.length > 0 && currentLang !== lastTranslatedLanguage) {
      translateMedications(currentLang);
    }
  }, [i18n.language, medications, lastTranslatedLanguage, translateMedications]);

  // Helper to get display name for medication
  const getDisplayName = (med: { id: string; name: string }) => {
    return translationMap[med.id]?.name || med.name;
  };

  // Helper to get display instructions for medication
  const getDisplayInstructions = (med: { id: string; instructions: string | null }) => {
    return translationMap[med.id]?.instructions || med.instructions;
  };

  // Request notification permission when enabling reminders
  const handleEnableReminders = async () => {
    if (notificationState.permission !== 'granted') {
      const granted = await requestPermission();
      if (granted) {
        setupReminders();
      }
    }
  };

  const handleUpload = async (file: File) => {
    const result = await parseDocument(file);
    if (result) {
      setParsedData(result);
      // Initialize editable medications from parsed data
      setEditableMeds(
        (result.medications || []).map(med => ({
          name: med.name || '',
          dosage: med.dosage || '',
          frequency: med.frequency || '',
          instructions: med.instructions || '',
          included: true,
        }))
      );
      toast.success("Prescription analyzed successfully!");
    } else if (parseError) {
      toast.error(parseError);
    }
  };

  const updateEditableMed = (index: number, field: string, value: string | boolean) => {
    setEditableMeds(prev => prev.map((med, i) => 
      i === index ? { ...med, [field]: value } : med
    ));
  };

  const removeEditableMed = (index: number) => {
    setEditableMeds(prev => prev.filter((_, i) => i !== index));
  };

  const addReminderTime = () => {
    if (!newMed.reminder_times.includes(newReminderTime)) {
      setNewMed({
        ...newMed,
        reminder_times: [...newMed.reminder_times, newReminderTime].sort(),
      });
    }
  };

  const removeReminderTime = (time: string) => {
    setNewMed({
      ...newMed,
      reminder_times: newMed.reminder_times.filter(t => t !== time),
    });
  };

  const handleAddManually = async () => {
    if (!newMed.name.trim()) {
      toast.error("Please enter a medication name");
      return;
    }

    try {
      await addMedication.mutateAsync({
        name: newMed.name,
        dosage: newMed.dosage || null,
        frequency: newMed.frequency || null,
        instructions: newMed.instructions || null,
        is_active: true,
        reminder_enabled: newMed.reminder_enabled,
        reminder_times: newMed.reminder_times.length > 0 ? newMed.reminder_times : null,
        medical_record_id: newMed.medical_record_id,
      });
      toast.success("Medication added successfully");
      setShowAddDialog(false);
      setNewMed({ 
        name: "", 
        dosage: "", 
        frequency: "", 
        instructions: "",
        reminder_enabled: false,
        reminder_times: [],
        medical_record_id: null,
      });
    } catch (error) {
      toast.error("Failed to add medication");
    }
  };

  const handleEditMedication = async () => {
    if (!editingMed) return;

    try {
      await updateMedication.mutateAsync({
        id: editingMed.id,
        name: editForm.name,
        dosage: editForm.dosage || null,
        frequency: editForm.frequency || null,
        instructions: editForm.instructions || null,
        reminder_enabled: editForm.reminder_enabled,
        reminder_times: editForm.reminder_times.length > 0 ? editForm.reminder_times : null,
        is_active: editForm.is_active,
        medical_record_id: editForm.medical_record_id,
      });
      toast.success("Medication updated successfully");
      setShowEditDialog(false);
      setEditingMed(null);
    } catch (error) {
      toast.error("Failed to update medication");
    }
  };

  const handleDeleteMedication = async (id: string) => {
    try {
      await deleteMedication.mutateAsync(id);
      toast.success("Medication deleted");
    } catch (error) {
      toast.error("Failed to delete medication");
    }
  };

  const openEditDialog = (med: any) => {
    setEditingMed(med);
    setShowEditDialog(true);
  };

  const toggleMedicationReminder = async (med: any) => {
    try {
      await updateMedication.mutateAsync({
        id: med.id,
        reminder_enabled: !med.reminder_enabled,
      });
      toast.success(med.reminder_enabled ? "Reminder disabled" : "Reminder enabled");
    } catch (error) {
      toast.error("Failed to update reminder");
    }
  };

  const activeMeds = medications?.filter((m) => m.is_active) || [];
  const pastMeds = medications?.filter((m) => !m.is_active) || [];
  const interactionCount = allInteractions?.length || 0;

  // Filter by search query and linked record
  const filterMedications = (meds: typeof activeMeds) => {
    return meds.filter((m) => {
      const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRecord = 
        recordFilter === "all" ||
        (recordFilter === "none" && !m.medical_record_id) ||
        m.medical_record_id === recordFilter;
      return matchesSearch && matchesRecord;
    });
  };

  const filteredActiveMeds = filterMedications(activeMeds);
  const filteredPastMeds = filterMedications(pastMeds);

  const getMedicationName = (id: string) => {
    const med = medications?.find(m => m.id === id);
    return med?.name || "Unknown";
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "severe": return "bg-destructive/10 border-destructive/20 text-destructive";
      case "moderate": return "bg-warning/10 border-warning/20 text-warning";
      case "mild": return "bg-primary/10 border-primary/20 text-primary";
      default: return "bg-muted";
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title={t("medications.title")}
        subtitle={`${activeMeds.length} ${t("medications.activeMedications")}`}
        showBack
        action={
          <Button size="sm" className="gap-2" onClick={() => setShowAddDialog(true)}>
            <Plus className="w-4 h-4" />
            {t("common.add")}
          </Button>
        }
      />

      {/* Unified Add Dialog - Single form with Upload File + Save buttons */}
      <Dialog open={showAddDialog} onOpenChange={(open) => {
        setShowAddDialog(open);
        if (!open) {
          setNewMed({ 
            name: "", 
            dosage: "", 
            frequency: "", 
            instructions: "",
            reminder_enabled: false,
            reminder_times: [],
            medical_record_id: null,
          });
        }
      }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("medications.addMedication")}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Medication Name */}
            <div className="space-y-2">
              <Label htmlFor="med-name">{t("medications.medicationName")} *</Label>
              <Input
                id="med-name"
                value={newMed.name}
                onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                placeholder={t("medications.namePlaceholder") || "e.g., Aspirin"}
              />
            </div>

            {/* Dosage */}
            <div className="space-y-2">
              <Label htmlFor="med-dosage">{t("medications.dosage")}</Label>
              <Input
                id="med-dosage"
                value={newMed.dosage}
                onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                placeholder={t("medications.dosagePlaceholder") || "e.g., 500mg"}
              />
            </div>

            {/* Frequency */}
            <div className="space-y-2">
              <Label htmlFor="med-frequency">{t("medications.frequency")}</Label>
              <Input
                id="med-frequency"
                value={newMed.frequency}
                onChange={(e) => setNewMed({ ...newMed, frequency: e.target.value })}
                placeholder={t("medications.frequencyPlaceholder") || "e.g., Twice daily"}
              />
            </div>

            {/* Instructions */}
            <div className="space-y-2">
              <Label htmlFor="med-instructions">{t("medications.instructions")}</Label>
              <Input
                id="med-instructions"
                value={newMed.instructions}
                onChange={(e) => setNewMed({ ...newMed, instructions: e.target.value })}
                placeholder={t("medications.instructionsPlaceholder") || "e.g., Take with food"}
              />
            </div>

            {/* Link to Medical Record */}
            <div className="space-y-2">
              <Label htmlFor="med-record">{t("medications.linkedRecord") || "Linked Medical Record"}</Label>
              <Select
                value={newMed.medical_record_id || "none"}
                onValueChange={(value) => setNewMed({ ...newMed, medical_record_id: value === "none" ? null : value })}
              >
                <SelectTrigger id="med-record">
                  <SelectValue placeholder={t("medications.selectRecord") || "Select a record (optional)"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("common.none") || "None"}</SelectItem>
                  {medicalRecords?.map((record) => (
                    <SelectItem key={record.id} value={record.id}>
                      {record.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Reminder Toggle */}
            <div className="flex items-center justify-between">
              <Label htmlFor="med-reminder">{t("medications.enableReminder")}</Label>
              <Switch
                id="med-reminder"
                checked={newMed.reminder_enabled}
                onCheckedChange={(checked) => {
                  setNewMed({ ...newMed, reminder_enabled: checked });
                  if (checked) handleEnableReminders();
                }}
              />
            </div>

            {/* Reminder Times */}
            {newMed.reminder_enabled && (
              <div className="space-y-2">
                <Label>{t("medications.reminderTimes")}</Label>
                <div className="flex gap-2">
                  <Input
                    type="time"
                    value={newReminderTime}
                    onChange={(e) => setNewReminderTime(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" size="icon" onClick={addReminderTime}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {newMed.reminder_times.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newMed.reminder_times.map((time) => (
                      <Badge key={time} variant="secondary" className="gap-1">
                        {time}
                        <X
                          className="w-3 h-3 cursor-pointer"
                          onClick={() => removeReminderTime(time)}
                        />
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Hidden file input for prescription upload */}
            <input
              type="file"
              id="prescription-upload-input"
              accept="image/*,.pdf"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setShowAddDialog(false);
                  const result = await parseDocument(file);
                  if (result) {
                    setParsedData(result);
                    setEditableMeds(
                      (result.medications || []).map(med => ({
                        name: med.name || '',
                        dosage: med.dosage || '',
                        frequency: med.frequency || '',
                        instructions: med.instructions || '',
                        included: true,
                      }))
                    );
                    setShowParsedDialog(true);
                    toast.success("Prescription analyzed successfully!");
                  } else if (parseError) {
                    toast.error(parseError);
                    setShowAddDialog(true);
                  }
                }
                e.target.value = '';
              }}
            />

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 gap-2"
                onClick={() => document.getElementById('prescription-upload-input')?.click()}
                disabled={isProcessing}
              >
                <Upload className="w-4 h-4" />
                {isProcessing ? t("common.processing") : t("records.uploadFile")}
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={handleAddManually}
                disabled={addMedication.isPending}
              >
                {t("medications.saveMedication") || "Save Medication"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Parsed Prescription Dialog */}
      <Dialog open={showParsedDialog} onOpenChange={(open) => {
        setShowParsedDialog(open);
        if (!open) {
          setParsedData(null);
          setEditableMeds([]);
        }
      }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("medications.editMedications")}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {parsedData && (
              <p className="text-xs text-muted-foreground">From: {parsedData.title}</p>
            )}
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {editableMeds.filter(m => m.included).length} {t("medications.selected")}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="gap-1 h-7 text-xs"
                onClick={() => setEditableMeds(prev => [...prev, {
                  name: '',
                  dosage: '',
                  frequency: '',
                  instructions: '',
                  included: true,
                }])}
              >
                <Plus className="w-3 h-3" />
                {t("common.add")}
              </Button>
            </div>
            
            {editableMeds.length > 0 ? (
              <div className="space-y-3 max-h-[50vh] overflow-y-auto">
                {editableMeds.map((med, i) => (
                  <div 
                    key={i} 
                    className={`p-3 rounded-lg border space-y-2 ${
                      med.included ? 'bg-background' : 'bg-muted/30 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <Switch
                          checked={med.included}
                          onCheckedChange={(checked) => updateEditableMed(i, 'included', checked)}
                        />
                        <Input
                          value={med.name}
                          onChange={(e) => updateEditableMed(i, 'name', e.target.value)}
                          placeholder={t("medications.medicationName")}
                          className="font-medium"
                          disabled={!med.included}
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeEditableMed(i)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    {med.included && (
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          value={med.dosage}
                          onChange={(e) => updateEditableMed(i, 'dosage', e.target.value)}
                          placeholder={t("medications.dosage")}
                          className="text-sm"
                        />
                        <Input
                          value={med.frequency}
                          onChange={(e) => updateEditableMed(i, 'frequency', e.target.value)}
                          placeholder={t("medications.frequency")}
                          className="text-sm"
                        />
                        <Input
                          value={med.instructions}
                          onChange={(e) => updateEditableMed(i, 'instructions', e.target.value)}
                          placeholder={t("medications.instructions") || "Instructions"}
                          className="text-sm col-span-2"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                {t("medications.noMedsInDocument")}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowParsedDialog(false);
                  setParsedData(null);
                  setEditableMeds([]);
                  setShowAddDialog(true);
                }}
              >
                {t("common.cancel")}
              </Button>
              <Button
                className="flex-1"
                onClick={async () => {
                  const medsToSave = editableMeds.filter(m => m.included && m.name.trim());
                  if (medsToSave.length === 0) {
                    toast.error(t("medications.noMedsToSave") || "No medications to save");
                    return;
                  }
                  
                  try {
                    for (const med of medsToSave) {
                      await addMedication.mutateAsync({
                        name: med.name,
                        dosage: med.dosage || null,
                        frequency: med.frequency || null,
                        instructions: med.instructions || null,
                        is_active: true,
                      });
                    }
                    toast.success(`Added ${medsToSave.length} medication(s) to your list`);
                    setShowParsedDialog(false);
                    setParsedData(null);
                    setEditableMeds([]);
                  } catch (error) {
                      toast.error(t("medications.saveFailed") || "Failed to save medications");
                    }
                  }}
                  disabled={addMedication.isPending || editableMeds.filter(m => m.included && m.name.trim()).length === 0}
                >
                  {addMedication.isPending ? t("common.saving") || "Saving..." : `${t("common.save")} ${editableMeds.filter(m => m.included && m.name.trim()).length} ${t("medications.medication") || "Medication"}(s)`}
                </Button>
              </div>
          </div>
        </DialogContent>
      </Dialog>


      {/* Edit Medication Dialog */}
      <Dialog open={showEditDialog} onOpenChange={(open) => {
        setShowEditDialog(open);
        if (!open) setEditingMed(null);
      }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("common.edit")} {t("medications.title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("medications.medicationName")} *</Label>
              <Input 
                placeholder="e.g., Lisinopril" 
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("medications.dosage")}</Label>
              <Input 
                placeholder="e.g., 10mg" 
                value={editForm.dosage}
                onChange={(e) => setEditForm({ ...editForm, dosage: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("medications.frequency")}</Label>
              <Select 
                value={editForm.frequency} 
                onValueChange={(value) => setEditForm({ ...editForm, frequency: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Once daily">Once daily</SelectItem>
                  <SelectItem value="Twice daily">Twice daily (every 12 hours)</SelectItem>
                  <SelectItem value="Three times daily">Three times daily (every 8 hours)</SelectItem>
                  <SelectItem value="Four times daily">Four times daily (every 6 hours)</SelectItem>
                  <SelectItem value="Once weekly">Once weekly</SelectItem>
                  <SelectItem value="As needed">As needed (PRN)</SelectItem>
                  <SelectItem value="Before meals">Before meals</SelectItem>
                  <SelectItem value="After meals">After meals</SelectItem>
                  <SelectItem value="At bedtime">At bedtime</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("medications.instructions")}</Label>
              <Input 
                placeholder="e.g., Take with food" 
                value={editForm.instructions}
                onChange={(e) => setEditForm({ ...editForm, instructions: e.target.value })}
              />
            </div>

            {/* Link to Medical Record */}
            <div className="space-y-2">
              <Label>{t("medications.linkedRecord") || "Linked Medical Record"}</Label>
              <Select
                value={editForm.medical_record_id || "none"}
                onValueChange={(value) => setEditForm({ ...editForm, medical_record_id: value === "none" ? null : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("medications.selectRecord") || "Select a record (optional)"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("common.none") || "None"}</SelectItem>
                  {medicalRecords?.map((record) => (
                    <SelectItem key={record.id} value={record.id}>
                      {record.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status */}
            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-primary" />
                <Label>{t("medications.active")}</Label>
              </div>
              <Switch
                checked={editForm.is_active}
                onCheckedChange={(checked) => setEditForm({ ...editForm, is_active: checked })}
              />
            </div>

            {/* Reminder Section */}
            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-primary" />
                  <Label>{t("medications.enableReminders")}</Label>
                </div>
                <Switch
                  checked={editForm.reminder_enabled}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, reminder_enabled: checked })}
                />
              </div>

              {editForm.reminder_enabled && (
                <div className="space-y-3 pl-6">
                  <Label className="text-sm text-muted-foreground">{t("medications.reminderTimes")}</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input 
                        type="time"
                        value={newReminderTime}
                        onChange={(e) => setNewReminderTime(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Button 
                      type="button" 
                      onClick={() => {
                        if (!editForm.reminder_times.includes(newReminderTime)) {
                          setEditForm({
                            ...editForm,
                            reminder_times: [...editForm.reminder_times, newReminderTime].sort(),
                          });
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  {editForm.reminder_times.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {editForm.reminder_times.map((time) => (
                        <Badge key={time} variant="secondary" className="gap-1">
                          <Clock className="w-3 h-3" />
                          {time}
                          <button 
                            onClick={() => setEditForm({
                              ...editForm,
                              reminder_times: editForm.reminder_times.filter(t => t !== time),
                            })}
                            className="ml-1 hover:text-destructive"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Button 
              className="w-full" 
              onClick={handleEditMedication}
              disabled={updateMedication.isPending}
            >
              {updateMedication.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="px-4 py-4 space-y-4">
        {/* Notification Permission Banner */}
        {notificationState.supported && notificationState.permission !== 'granted' && medications?.some(m => m.reminder_enabled) && (
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <BellRing className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Enable Notifications</p>
                <p className="text-xs text-muted-foreground">Get reminded when it's time to take your medication</p>
              </div>
              <Button size="sm" onClick={handleEnableReminders}>
                Enable
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Translation Status Indicator */}
        {isTranslating && (
          <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg border border-primary/10">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">{t("records.translating") || "Translating medications..."}</span>
          </div>
        )}

        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t("medications.searchPlaceholder") || "Search medications..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-muted/50 border-0"
            />
          </div>
          <Select value={recordFilter} onValueChange={setRecordFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t("medications.filterByRecord") || "Filter by record"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all") || "All"}</SelectItem>
              <SelectItem value="none">{t("medications.noLinkedRecord") || "No linked record"}</SelectItem>
              {medicalRecords?.map((record) => (
                <SelectItem key={record.id} value={record.id}>
                  {record.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Main Tabs - Medications / Interactions */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted/50">
            <TabsTrigger value="medications" className="gap-2">
              <Pill className="w-4 h-4" />
              Medications
            </TabsTrigger>
            <TabsTrigger value="interactions" className="gap-2">
              <AlertTriangle className="w-4 h-4" />
              Interactions
              {interactionCount > 0 && (
                <Badge variant="destructive" className="text-xs px-1.5 py-0 h-5">
                  {interactionCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Medications Tab Content */}
          <TabsContent value="medications" className="mt-4 space-y-4">
            {/* Interaction Warning */}
            {(unacknowledgedInteractions?.length || 0) > 0 && (
              <div 
                className="flex items-center gap-2 p-3 bg-warning/10 rounded-xl border border-warning/20 cursor-pointer"
                onClick={() => setActiveTab("interactions")}
              >
                <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
                <p className="text-sm text-foreground flex-1">
                  <span className="font-medium">{unacknowledgedInteractions?.length} potential interactions</span> detected
                </p>
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              </div>
            )}

            {/* Active/Past Tabs */}
            <Tabs defaultValue="active" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-muted/30 h-9">
                <TabsTrigger value="active" className="gap-1 text-xs">
                  Active
                  <Badge variant="secondary" className="text-xs px-1.5 py-0 h-4">
                    {activeMeds.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="past" className="text-xs">Past</TabsTrigger>
              </TabsList>

              <TabsContent value="active" className="mt-4 space-y-3">
                {isLoading ? (
                  <>
                    <Skeleton className="h-20 rounded-xl" />
                    <Skeleton className="h-20 rounded-xl" />
                    <Skeleton className="h-20 rounded-xl" />
                  </>
                ) : filteredActiveMeds.length > 0 ? (
                  filteredActiveMeds.map((med) => (
                    <Card key={med.id}>
                      <CardContent className="p-0">
                        <div className="flex items-center">
                          <div className="flex-1" onClick={() => openEditDialog(med)}>
                            <MedicationCard 
                              name={getDisplayName(med)}
                              dosage={med.dosage || ""}
                              frequency={med.frequency || ""}
                              linkedRecordTitle={med.medical_record_id ? medicalRecords?.find(r => r.id === med.medical_record_id)?.title : null}
                              onLinkedRecordClick={med.medical_record_id ? () => navigate(`/medical/records?record=${med.medical_record_id}`) : undefined}
                            />
                          </div>
                          <div className="pr-2 flex flex-col justify-center gap-1 border-l pl-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEditDialog(med)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => handleDeleteMedication(med.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <EmptyState
                    icon={Pill}
                    title="No active medications"
                    description="Add your medications to track them and check for interactions."
                    actionLabel="Add Medication"
                    onAction={() => setShowAddDialog(true)}
                  />
                )}
              </TabsContent>

              <TabsContent value="past" className="mt-4 space-y-3">
                {isLoading ? (
                  <Skeleton className="h-20 rounded-xl" />
                ) : filteredPastMeds.length > 0 ? (
                  filteredPastMeds.map((med) => (
                    <Card key={med.id}>
                      <CardContent className="p-0">
                        <div className="flex items-center">
                          <div className="flex-1" onClick={() => openEditDialog(med)}>
                            <MedicationCard 
                              name={getDisplayName(med)}
                              dosage={med.dosage || ""}
                              frequency={med.frequency || ""}
                              linkedRecordTitle={med.medical_record_id ? medicalRecords?.find(r => r.id === med.medical_record_id)?.title : null}
                              onLinkedRecordClick={med.medical_record_id ? () => navigate(`/medical/records?record=${med.medical_record_id}`) : undefined}
                            />
                          </div>
                          <div className="pr-2 flex flex-col justify-center gap-1 border-l pl-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEditDialog(med)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => handleDeleteMedication(med.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No past medications</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Interactions Tab Content */}
          <TabsContent value="interactions" className="mt-4 space-y-4">
            {allInteractions && allInteractions.length > 0 ? (
              <div className="space-y-3">
                {allInteractions.map((interaction) => (
                  <InteractionCard
                    key={interaction.id}
                    interaction={interaction}
                    getMedicationName={getMedicationName}
                    getSeverityColor={getSeverityColor}
                    onAcknowledge={() => acknowledgeInteraction.mutate(interaction.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <AlertTriangle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-medium text-foreground mb-1">No Interactions Detected</h3>
                <p className="text-sm text-muted-foreground">
                  Your current medications don't have any known interactions
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowAddDialog(true)}>
        <Plus className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

// Interaction Card Component
const InteractionCard = ({ 
  interaction, 
  getMedicationName, 
  getSeverityColor,
  onAcknowledge 
}: { 
  interaction: any; 
  getMedicationName: (id: string) => string;
  getSeverityColor: (severity: string) => string;
  onAcknowledge: () => void;
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className={`${getSeverityColor(interaction.severity)} border`}>
      <CardContent className="p-4">
        <div 
          className="flex items-start justify-between cursor-pointer"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium">{getMedicationName(interaction.medication_1_id)}</span>
                <span className="text-muted-foreground">+</span>
                <span className="font-medium">{getMedicationName(interaction.medication_2_id)}</span>
              </div>
              <Badge 
                variant="outline" 
                className={`mt-1 capitalize ${
                  interaction.severity === 'severe' ? 'border-destructive text-destructive' :
                  interaction.severity === 'moderate' ? 'border-warning text-warning' :
                  'border-primary text-primary'
                }`}
              >
                {interaction.severity}
              </Badge>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
        
        {expanded && (
          <div className="mt-4 pt-4 border-t border-current/10 space-y-3">
            {interaction.description && (
              <div>
                <h4 className="text-sm font-medium mb-1">Description</h4>
                <p className="text-sm opacity-80">{interaction.description}</p>
              </div>
            )}
            {interaction.mechanism && (
              <div>
                <h4 className="text-sm font-medium mb-1">Mechanism</h4>
                <p className="text-sm opacity-80">{interaction.mechanism}</p>
              </div>
            )}
            {interaction.recommendation && (
              <div>
                <h4 className="text-sm font-medium mb-1">Recommendation</h4>
                <p className="text-sm opacity-80">{interaction.recommendation}</p>
              </div>
            )}
            {!interaction.is_acknowledged && (
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full mt-2"
                onClick={(e) => {
                  e.stopPropagation();
                  onAcknowledge();
                }}
              >
                Acknowledge
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default Medications;
