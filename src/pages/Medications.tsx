import { useState } from "react";
import { Plus, Search, Filter, AlertTriangle } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { MedicationCard } from "@/components/medications/MedicationCard";
import { DrugInteractionAlert } from "@/components/medications/DrugInteractionAlert";
import { PrescriptionUpload } from "@/components/upload/PrescriptionUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

const Medications = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const medications = [
    {
      name: "Lisinopril",
      dosage: "10mg",
      frequency: "Once daily",
      nextDose: "2:00 PM",
      hasInteraction: true,
      interactionLevel: "moderate" as const,
      category: "active",
    },
    {
      name: "Metformin",
      dosage: "500mg",
      frequency: "Twice daily",
      nextDose: "6:00 PM",
      hasInteraction: false,
      category: "active",
    },
    {
      name: "Ibuprofen",
      dosage: "200mg",
      frequency: "As needed",
      hasInteraction: true,
      interactionLevel: "moderate" as const,
      category: "active",
    },
    {
      name: "Vitamin D3",
      dosage: "1000 IU",
      frequency: "Once daily",
      hasInteraction: false,
      category: "active",
    },
    {
      name: "Aspirin",
      dosage: "81mg",
      frequency: "Once daily",
      hasInteraction: false,
      category: "past",
    },
  ];

  const handleUpload = (file: File) => {
    console.log("Uploading file:", file.name);
    setIsProcessing(true);
    // Simulate processing
    setTimeout(() => {
      setIsProcessing(false);
      setIsComplete(true);
    }, 3000);
  };

  const activeMeds = medications.filter((m) => m.category === "active");
  const pastMeds = medications.filter((m) => m.category === "past");
  const interactionCount = medications.filter((m) => m.hasInteraction).length;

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
              <Button variant="outline" className="w-full">
                Add Manually
              </Button>
            </DialogContent>
          </Dialog>
        }
      />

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
            <DrugInteractionAlert
              level="moderate"
              drug1="Lisinopril"
              drug2="Ibuprofen"
              description="NSAIDs can reduce the effectiveness of ACE inhibitors and increase risk of kidney problems. Consider acetaminophen for pain relief."
            />
            
            {activeMeds
              .filter((m) =>
                m.name.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((med, index) => (
                <MedicationCard key={index} {...med} />
              ))}
          </TabsContent>

          <TabsContent value="past" className="mt-4 space-y-3">
            {pastMeds.map((med, index) => (
              <MedicationCard key={index} {...med} />
            ))}
            {pastMeds.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No past medications</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowUploadDialog(true)}>
        <Plus className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Medications;
