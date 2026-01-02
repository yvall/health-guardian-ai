import { useState, useEffect } from "react";
import { Search, Filter, Upload, FolderOpen, Plus, Edit2, Trash2, Sparkles, X, Eye, Download, FileImage, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { RecordCard } from "@/components/records/RecordCard";
import { PrescriptionUpload } from "@/components/upload/PrescriptionUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { useMedicalRecords, useAddMedicalRecord, useUpdateMedicalRecord, useSoftDeleteMedicalRecord } from "@/hooks/useMedicalRecords";
import { useDocumentParser, ParsedMedicalDocument } from "@/hooks/useDocumentParser";
import { useAddMedication } from "@/hooks/useMedications";
import { useFileUpload } from "@/hooks/useFileUpload";
import { toast } from "sonner";
import { ShareRecordDialog } from "@/components/records/ShareRecordDialog";

const Records = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showManualDialog, setShowManualDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [shareRecord, setShareRecord] = useState<{ id: string; title: string } | null>(null);

  const { data: records, isLoading } = useMedicalRecords();
  const addRecord = useAddMedicalRecord();
  const updateRecord = useUpdateMedicalRecord();
  const softDeleteRecord = useSoftDeleteMedicalRecord();
  const { parseDocument, isProcessing: isParsingDocument, error: parseError } = useDocumentParser();
  const addMedication = useAddMedication();
  const { uploadFile, getSignedUrl, downloadFile, isUploading } = useFileUpload();
  const [parsedData, setParsedData] = useState<ParsedMedicalDocument | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [viewingRecord, setViewingRecord] = useState<any>(null);
  const [viewUrl, setViewUrl] = useState<string | null>(null);
  const [editableMeds, setEditableMeds] = useState<Array<{
    name: string;
    dosage: string;
    frequency: string;
    instructions: string;
    included: boolean;
  }>>([]);

  const updateEditableMed = (index: number, field: string, value: string | boolean) => {
    setEditableMeds(prev => prev.map((med, i) => 
      i === index ? { ...med, [field]: value } : med
    ));
  };

  const removeEditableMed = (index: number) => {
    setEditableMeds(prev => prev.filter((_, i) => i !== index));
  };

  const [newRecord, setNewRecord] = useState({
    title: "",
    description: "",
    record_type: "other" as const,
    category: "",
    record_date: "",
    doctor_name: "",
  });

  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    record_type: "other" as const,
    category: "",
    record_date: "",
    doctor_name: "",
  });

  // Update editForm when editingRecord changes
  useEffect(() => {
    if (editingRecord) {
      setEditForm({
        title: editingRecord.title || "",
        description: editingRecord.description || "",
        record_type: editingRecord.record_type || "other",
        category: editingRecord.category || "",
        record_date: editingRecord.record_date || "",
        doctor_name: editingRecord.doctor_name || "",
      });
    }
  }, [editingRecord]);

  const recordTypes = [
    { value: "prescription", label: "Prescription" },
    { value: "lab_result", label: "Lab Result" },
    { value: "imaging", label: "Imaging" },
    { value: "report", label: "Report" },
    { value: "other", label: "Other" },
  ];

  const categories = ["all", "Diagnosis", "Illness & Symptoms", "Laboratory", "Imaging", "Prescription", "General", "Other"];

  const handleAddRecord = async () => {
    if (!newRecord.title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    try {
      await addRecord.mutateAsync({
        title: newRecord.title,
        description: newRecord.description || null,
        record_type: newRecord.record_type,
        category: newRecord.category || null,
        record_date: newRecord.record_date || null,
        doctor_name: newRecord.doctor_name || null,
      });
      toast.success("Record added successfully");
      setShowManualDialog(false);
      setNewRecord({
        title: "",
        description: "",
        record_type: "other",
        category: "",
        record_date: "",
        doctor_name: "",
      });
    } catch (error) {
      toast.error("Failed to add record");
    }
  };

  const handleEditRecord = async () => {
    if (!editingRecord) return;

    try {
      await updateRecord.mutateAsync({
        id: editingRecord.id,
        title: editForm.title,
        description: editForm.description || null,
        record_type: editForm.record_type,
        category: editForm.category || null,
        record_date: editForm.record_date || null,
        doctor_name: editForm.doctor_name || null,
      });
      toast.success("Record updated successfully");
      setShowEditDialog(false);
      setEditingRecord(null);
    } catch (error) {
      toast.error("Failed to update record");
    }
  };

  const handleDeleteRecord = async () => {
    if (!deleteConfirmId) return;
    try {
      await softDeleteRecord.mutateAsync(deleteConfirmId);
      toast.success("Record moved to recycle bin");
    } catch (error) {
      toast.error("Failed to delete record");
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const openEditDialog = (record: any) => {
    setEditingRecord(record);
    setShowEditDialog(true);
  };

  const openViewDialog = async (record: any) => {
    setViewingRecord(record);
    setShowViewDialog(true);
    
    // Get signed URL for viewing
    if (record.file_url) {
      const url = await getSignedUrl(record.file_url);
      setViewUrl(url);
    } else {
      setViewUrl(null);
    }
  };

  const handleDownload = async (record: any) => {
    if (!record.file_url) {
      toast.error("No file attached to this record");
      return;
    }

    try {
      const blob = await downloadFile(record.file_url);
      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = record.title + '.' + record.file_url.split('.').pop();
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success("File downloaded");
      } else {
        toast.error("Failed to download file");
      }
    } catch (error) {
      toast.error("Failed to download file");
    }
  };

  const filteredRecords = records?.filter((record) => {
    const matchesSearch = record.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || record.category === categoryFilter;
    return matchesSearch && matchesCategory;
  }) || [];

  const getRecordTypeDisplay = (type: string): "blood_test" | "mri" | "prescription" | "xray" | "report" => {
    switch (type) {
      case "lab_result": return "blood_test";
      case "imaging": return "mri";
      case "prescription": return "prescription";
      default: return "report";
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title={t("records.title")}
        subtitle={`${records?.length || 0} ${t("common.documents")}`}
        showBack
        action={
          <Button size="sm" className="gap-2" onClick={() => setShowManualDialog(true)}>
            <Plus className="w-4 h-4" />
            {t("common.add")}
          </Button>
        }
      />

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={(open) => {
        setShowUploadDialog(open);
        if (!open) {
          setParsedData(null);
          setEditableMeds([]);
          setUploadedFile(null);
        }
      }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              AI Document Analysis
            </DialogTitle>
          </DialogHeader>
          
          {!parsedData ? (
            <div className="space-y-4">
              <PrescriptionUpload
                onUpload={async (file) => {
                  setUploadedFile(file);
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
                    toast.success("Document analyzed successfully!");
                  } else if (parseError) {
                    toast.error(parseError);
                  }
                }}
                isProcessing={isParsingDocument}
              />
              {parseError && (
                <p className="text-sm text-destructive text-center">{parseError}</p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Extracted Data Preview */}
              <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                <h4 className="font-semibold text-foreground">{parsedData.title}</h4>
                <p className="text-sm text-muted-foreground">{parsedData.description}</p>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <span className="ml-2 capitalize">{parsedData.record_type.replace('_', ' ')}</span>
                  </div>
                  {parsedData.record_date && (
                    <div>
                      <span className="text-muted-foreground">Date:</span>
                      <span className="ml-2">{parsedData.record_date}</span>
                    </div>
                  )}
                  {parsedData.doctor_name && (
                    <div>
                      <span className="text-muted-foreground">Doctor:</span>
                      <span className="ml-2">{parsedData.doctor_name}</span>
                    </div>
                  )}
                  {parsedData.facility_name && (
                    <div>
                      <span className="text-muted-foreground">Facility:</span>
                      <span className="ml-2">{parsedData.facility_name}</span>
                    </div>
                  )}
                </div>

                {/* Editable Medications */}
                <div className="border-t pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-foreground">
                      Medications to Add ({editableMeds.filter(m => m.included).length}):
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 h-6 text-xs"
                      onClick={() => setEditableMeds(prev => [...prev, {
                        name: '',
                        dosage: '',
                        frequency: '',
                        instructions: '',
                        included: true,
                      }])}
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </Button>
                  </div>
                  {editableMeds.length > 0 ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {editableMeds.map((med, i) => (
                        <div 
                          key={i} 
                          className={`p-2 rounded border space-y-2 ${
                            med.included ? 'bg-background' : 'bg-muted/30 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={med.included}
                              onCheckedChange={(checked) => updateEditableMed(i, 'included', checked)}
                            />
                            <Input
                              value={med.name}
                              onChange={(e) => updateEditableMed(i, 'name', e.target.value)}
                              placeholder="Medication name"
                              className="h-8 text-sm font-medium"
                              disabled={!med.included}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-muted-foreground hover:text-destructive flex-shrink-0"
                              onClick={() => removeEditableMed(i)}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                          
                          {med.included && (
                            <div className="grid grid-cols-2 gap-1 pl-10">
                              <Input
                                value={med.dosage}
                                onChange={(e) => updateEditableMed(i, 'dosage', e.target.value)}
                                placeholder="Dosage"
                                className="h-7 text-xs"
                              />
                              <Input
                                value={med.frequency}
                                onChange={(e) => updateEditableMed(i, 'frequency', e.target.value)}
                                placeholder="Frequency"
                                className="h-7 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-2">
                      No medications found. Click "Add" to add manually.
                    </p>
                  )}
                </div>

                {/* Diagnoses */}
                {parsedData.diagnoses && parsedData.diagnoses.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-foreground mb-1">Diagnoses:</p>
                    <div className="flex flex-wrap gap-1">
                      {parsedData.diagnoses.map((diagnosis, i) => (
                        <Badge key={i} variant="outline">{diagnosis}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lab Results */}
                {parsedData.lab_results && parsedData.lab_results.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-foreground mb-1">Lab Results:</p>
                    <div className="space-y-1 text-sm">
                      {parsedData.lab_results.map((result, i) => (
                        <div key={i} className="flex justify-between">
                          <span>{result.test_name}</span>
                          <span className={result.status === 'abnormal' || result.status === 'high' || result.status === 'low' ? 'text-destructive' : 'text-foreground'}>
                            {result.value} {result.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setParsedData(null);
                    setEditableMeds([]);
                    setUploadedFile(null);
                  }}
                >
                  Scan Another
                </Button>
                <Button
                  className="flex-1"
                  onClick={async () => {
                    try {
                      let fileUrl: string | null = null;
                      
                      // Upload the file to storage first
                      if (uploadedFile) {
                        const uploadResult = await uploadFile(uploadedFile);
                        if (uploadResult) {
                          fileUrl = uploadResult.path;
                        }
                      }

                      // Add the medical record with file URL
                      await addRecord.mutateAsync({
                        title: parsedData.title,
                        description: parsedData.description || null,
                        record_type: parsedData.record_type,
                        category: parsedData.category || null,
                        record_date: parsedData.record_date || null,
                        doctor_name: parsedData.doctor_name || null,
                        facility_name: parsedData.facility_name || null,
                        extracted_data: parsedData as any,
                        file_url: fileUrl,
                      });

                      // Add included medications
                      const medsToSave = editableMeds.filter(m => m.included && m.name.trim());
                      if (medsToSave.length > 0) {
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
                      }

                      toast.success("Record saved with file");
                      setShowUploadDialog(false);
                      setParsedData(null);
                      setEditableMeds([]);
                      setUploadedFile(null);
                    } catch (error) {
                      console.error('Save error:', error);
                      toast.error("Failed to save record");
                    }
                  }}
                  disabled={addRecord.isPending || isUploading}
                >
                  {isUploading ? "Uploading..." : addRecord.isPending ? "Saving..." : "Save Record"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Manual Entry Dialog */}
      <Dialog open={showManualDialog} onOpenChange={setShowManualDialog}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Medical Record</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input 
                placeholder="e.g., Back pain consultation" 
                value={newRecord.title}
                onChange={(e) => setNewRecord({ ...newRecord, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea 
                placeholder="e.g., Had a back pain during the night and visited Dr. Mayer..." 
                value={newRecord.description}
                onChange={(e) => setNewRecord({ ...newRecord, description: e.target.value })}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label>Record Type</Label>
              <Select 
                value={newRecord.record_type} 
                onValueChange={(value: any) => setNewRecord({ ...newRecord, record_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {recordTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select 
                value={newRecord.category} 
                onValueChange={(value) => setNewRecord({ ...newRecord, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.filter(c => c !== "all").map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input 
                type="date" 
                value={newRecord.record_date}
                onChange={(e) => setNewRecord({ ...newRecord, record_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Doctor Name</Label>
              <Input 
                placeholder="e.g., Dr. Smith" 
                value={newRecord.doctor_name}
                onChange={(e) => setNewRecord({ ...newRecord, doctor_name: e.target.value })}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowUploadDialog(true)}
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload File
              </Button>
              <Button 
                className="flex-1" 
                onClick={handleAddRecord}
                disabled={addRecord.isPending}
              >
                {addRecord.isPending ? "Adding..." : "Save Record"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={(open) => {
        setShowEditDialog(open);
        if (!open) setEditingRecord(null);
      }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Medical Record</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input 
                placeholder="e.g., Back pain consultation" 
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea 
                placeholder="e.g., Had a back pain during the night and visited Dr. Mayer..." 
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label>Record Type</Label>
              <Select 
                value={editForm.record_type} 
                onValueChange={(value: any) => setEditForm({ ...editForm, record_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {recordTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select 
                value={editForm.category} 
                onValueChange={(value) => setEditForm({ ...editForm, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.filter(c => c !== "all").map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input 
                type="date" 
                value={editForm.record_date}
                onChange={(e) => setEditForm({ ...editForm, record_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Doctor Name</Label>
              <Input 
                placeholder="e.g., Dr. Smith" 
                value={editForm.doctor_name}
                onChange={(e) => setEditForm({ ...editForm, doctor_name: e.target.value })}
              />
            </div>
            <Button 
              className="w-full" 
              onClick={handleEditRecord}
              disabled={updateRecord.isPending}
            >
              {updateRecord.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="px-4 py-4 space-y-4">
        {/* Search & Filter */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search records..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-muted/50 border-0"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[130px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat === "all" ? "All Types" : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Category Badges */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
          {categories.map((cat) => (
            <Badge
              key={cat}
              variant={categoryFilter === cat ? "default" : "secondary"}
              className="cursor-pointer whitespace-nowrap"
              onClick={() => setCategoryFilter(cat)}
            >
              {cat === "all" ? "All" : cat}
            </Badge>
          ))}
        </div>

        {/* AI Analysis Card */}
        <div 
          className="p-4 bg-primary/5 rounded-xl border border-primary/20 cursor-pointer hover:bg-primary/10 transition-colors"
          onClick={() => setShowUploadDialog(true)}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground">AI Document Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Upload documents and let AI extract medications, diagnoses & more
              </p>
            </div>
          </div>
        </div>

        {/* Records List */}
        <div className="space-y-3">
          {isLoading ? (
            <>
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </>
          ) : filteredRecords.length > 0 ? (
            filteredRecords.map((record) => (
              <Card key={record.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex overflow-hidden">
                    <div className="flex-1 min-w-0" onClick={() => openEditDialog(record)}>
                      <RecordCard
                        title={record.title}
                        type={getRecordTypeDisplay(record.record_type)}
                        date={record.record_date ? new Date(record.record_date).toLocaleDateString() : "No date"}
                        category={record.category || "General"}
                        hasFile={!!record.file_url}
                      />
                    </div>
                    <div className="flex flex-col justify-center px-2 border-l gap-1 shrink-0">
                      {record.file_url && (
                        <>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => openViewDialog(record)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleDownload(record)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => setShareRecord({ id: record.id, title: record.title })}
                      >
                        <Share2 className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => openEditDialog(record)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteConfirmId(record.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12">
              <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No records found</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setShowManualDialog(true)}
              >
                Add your first record
              </Button>
            </div>
          )}
        </div>

        {/* Recycle Bin Link */}
        <div className="pt-4">
          <Button
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={() => navigate('/medical/records/bin')}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            View Recycle Bin
          </Button>
        </div>
      </div>

      {/* View File Dialog */}
      <Dialog open={showViewDialog} onOpenChange={(open) => {
        setShowViewDialog(open);
        if (!open) {
          setViewingRecord(null);
          setViewUrl(null);
        }
      }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileImage className="w-5 h-5" />
              {viewingRecord?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {viewUrl ? (
              <div className="flex flex-col items-center">
                <img 
                  src={viewUrl} 
                  alt={viewingRecord?.title}
                  className="max-w-full max-h-[60vh] object-contain rounded-lg border"
                />
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={() => handleDownload(viewingRecord)}
                    className="gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileImage className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No file attached to this record</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Move to Recycle Bin?</AlertDialogTitle>
            <AlertDialogDescription>
              This record will be moved to the recycle bin and kept for 90 days before permanent deletion.
              You can restore it anytime from the recycle bin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteRecord}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Move to Recycle Bin
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Share Dialog */}
      <ShareRecordDialog
        open={!!shareRecord}
        onOpenChange={(open) => !open && setShareRecord(null)}
        record={shareRecord}
      />

      {/* FAB */}
      <button className="fab" onClick={() => setShowManualDialog(true)}>
        <Plus className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Records;
