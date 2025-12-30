import { useState } from "react";
import { Plus, Search, Filter, AlertTriangle, Pill } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { MedicationCard } from "@/components/medications/MedicationCard";
import { DrugInteractionAlert } from "@/components/medications/DrugInteractionAlert";
import { PrescriptionUpload } from "@/components/upload/PrescriptionUpload";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { useMedications, useAddMedication } from "@/hooks/useMedications";
import { useUnacknowledgedInteractions, useAcknowledgeInteraction } from "@/hooks/useDrugInteractions";
import { toast } from "sonner";

const Medications = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showManualDialog, setShowManualDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  
  // Form state for manual entry
  const [newMed, setNewMed] = useState({
    name: "",
    dosage: "",
    frequency: "",
    instructions: "",
  });

  const { data: medications, isLoading } = useMedications();
  const { data: interactions } = useUnacknowledgedInteractions();
  const acknowledgeInteraction = useAcknowledgeInteraction();
  const addMedication = useAddMedication();

  const handleUpload = (file: File) => {
    console.log("Uploading file:", file.name);
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setIsComplete(true);
    }, 3000);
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
      });
      toast.success("Medication added successfully");
      setShowManualDialog(false);
      setNewMed({ name: "", dosage: "", frequency: "", instructions: "" });
    } catch (error) {
      toast.error("Failed to add medication");
    }
  };

  const activeMeds = medications?.filter((m) => m.is_active) || [];
  const pastMeds = medications?.filter((m) => !m.is_active) || [];
  const interactionCount = interactions?.length || 0;

  const filteredActiveMeds = activeMeds.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredPastMeds = pastMeds.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout>
      <PageHeader
        title="Medications"
        subtitle={`${activeMeds.length} active medications`}
        action={
          <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Medication</DialogTitle>
              </DialogHeader>
              <PrescriptionUpload
                onUpload={handleUpload}
                isProcessing={isProcessing}
                isComplete={isComplete}
              />
              <div className="text-center">
                <span className="text-sm text-muted-foreground">or</span>
              </div>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  setShowUploadDialog(false);
                  setShowManualDialog(true);
                }}
              >
                Add Manually
              </Button>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Manual Entry Dialog */}
      <Dialog open={showManualDialog} onOpenChange={setShowManualDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Medication Manually</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Medication Name *</Label>
              <Input 
                placeholder="e.g., Lisinopril" 
                value={newMed.name}
                onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Dosage</Label>
              <Input 
                placeholder="e.g., 10mg" 
                value={newMed.dosage}
                onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Input 
                placeholder="e.g., Once daily" 
                value={newMed.frequency}
                onChange={(e) => setNewMed({ ...newMed, frequency: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Instructions</Label>
              <Input 
                placeholder="e.g., Take with food" 
                value={newMed.instructions}
                onChange={(e) => setNewMed({ ...newMed, instructions: e.target.value })}
              />
            </div>
            <Button 
              className="w-full" 
              onClick={handleAddManually}
              disabled={addMedication.isPending}
            >
              {addMedication.isPending ? "Adding..." : "Add Medication"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="px-4 py-4 space-y-4">
        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search medications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-muted/50 border-0"
            />
          </div>
          <Button variant="outline" size="icon">
            <Filter className="w-4 h-4" />
          </Button>
        </div>

        {/* Interaction Warning */}
        {interactionCount > 0 && (
          <div className="flex items-center gap-2 p-3 bg-warning/10 rounded-xl border border-warning/20">
            <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
            <p className="text-sm text-foreground">
              <span className="font-medium">{interactionCount} potential interactions</span> detected in your medications
            </p>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted/50">
            <TabsTrigger value="active" className="gap-2">
              Active
              <Badge variant="secondary" className="text-xs px-2 py-0">
                {activeMeds.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="mt-4 space-y-3">
            {interactions && interactions.length > 0 && (
              <DrugInteractionAlert
                level={interactions[0].severity as "mild" | "moderate" | "severe"}
                drug1={interactions[0].medication_1_id}
                drug2={interactions[0].medication_2_id}
                description={interactions[0].description || "Potential interaction detected."}
                onDismiss={() => acknowledgeInteraction.mutate(interactions[0].id)}
              />
            )}
            
            {isLoading ? (
              <>
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </>
            ) : filteredActiveMeds.length > 0 ? (
              filteredActiveMeds.map((med) => (
                <MedicationCard 
                  key={med.id} 
                  name={med.name}
                  dosage={med.dosage || ""}
                  frequency={med.frequency || ""}
                />
              ))
            ) : (
              <EmptyState
                icon={Pill}
                title="No active medications"
                description="Add your medications to track them and check for interactions."
                actionLabel="Add Medication"
                onAction={() => setShowManualDialog(true)}
              />
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4 space-y-3">
            {isLoading ? (
              <Skeleton className="h-20 rounded-xl" />
            ) : filteredPastMeds.length > 0 ? (
              filteredPastMeds.map((med) => (
                <MedicationCard 
                  key={med.id} 
                  name={med.name}
                  dosage={med.dosage || ""}
                  frequency={med.frequency || ""}
                />
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No past medications</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowManualDialog(true)}>
        <Plus className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Medications;
