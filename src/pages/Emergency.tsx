import { useState } from "react";
import { Settings, QrCode, Share2, Edit2, Phone, AlertCircle } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmergencyCard } from "@/components/emergency/EmergencyCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile, useUpdateProfile } from "@/hooks/useProfile";
import { useAllergies, useAddAllergy } from "@/hooks/useAllergies";
import { useActiveMedications } from "@/hooks/useMedications";
import { toast } from "sonner";

const Emergency = () => {
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddAllergyDialog, setShowAddAllergyDialog] = useState(false);
  const [lockScreenEnabled, setLockScreenEnabled] = useState(true);
  const [newAllergy, setNewAllergy] = useState({ allergen: "", reaction: "" });

  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: allergies, isLoading: allergiesLoading } = useAllergies();
  const { data: medications, isLoading: medsLoading } = useActiveMedications();
  const updateProfile = useUpdateProfile();
  const addAllergy = useAddAllergy();

  const [editForm, setEditForm] = useState({
    full_name: "",
    date_of_birth: "",
  });

  const isLoading = profileLoading || allergiesLoading || medsLoading;

  const hasEmergencyInfo = profile?.full_name || (allergies && allergies.length > 0) || (medications && medications.length > 0);

  const emergencyInfo = {
    name: profile?.full_name || "Not set",
    dateOfBirth: profile?.date_of_birth 
      ? new Date(profile.date_of_birth).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : "Not set",
    bloodType: "Not set", // Could add this field to profile
    allergies: allergies?.map(a => a.allergen) || [],
    conditions: [], // Could be fetched from medical_records
    medications: medications?.map(m => ({ 
      name: m.name, 
      dosage: m.dosage ? `${m.dosage} ${m.frequency || ''}`.trim() : "" 
    })) || [],
    emergencyContact: {
      name: "Not set",
      phone: "Not set",
    },
  };

  const handleEditProfile = async () => {
    try {
      await updateProfile.mutateAsync({
        full_name: editForm.full_name || null,
        date_of_birth: editForm.date_of_birth || null,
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
    });
    setShowEditDialog(true);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <PageHeader title="Emergency Info" subtitle="Visible on lock screen" />
        <div className="px-4 py-4 space-y-4">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader
        title="Emergency Info"
        subtitle="Visible on lock screen"
        action={
          <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full">
            <Settings className="w-5 h-5" />
          </Button>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {/* Lock Screen Toggle */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="font-medium">Lock Screen Access</Label>
                <p className="text-sm text-muted-foreground">
                  Show emergency info without unlocking
                </p>
              </div>
              <Switch
                checked={lockScreenEnabled}
                onCheckedChange={setLockScreenEnabled}
              />
            </div>
          </CardContent>
        </Card>

        {/* Emergency Card or Empty State */}
        {hasEmergencyInfo ? (
          <EmergencyCard
            info={emergencyInfo}
            onGenerateQR={() => setShowQRDialog(true)}
            onShare={() => console.log("Share emergency info")}
          />
        ) : (
          <EmptyState
            icon={AlertCircle}
            title="No emergency info set up"
            description="Add your medical information so first responders can access it in an emergency."
            actionLabel="Set Up Emergency Info"
            onAction={openEditDialog}
          />
        )}

        {/* QR Code Dialog */}
        <Dialog open={showQRDialog} onOpenChange={setShowQRDialog}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Emergency QR Code</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center py-6">
              <div className="w-48 h-48 bg-muted rounded-xl flex items-center justify-center border-2 border-dashed border-border">
                <QrCode className="w-24 h-24 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground text-center mt-4">
                Scan this code to view emergency information
              </p>
              <div className="flex gap-2 mt-4">
                <Button variant="outline" size="sm">
                  Download
                </Button>
                <Button variant="outline" size="sm">
                  Print
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Profile Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Emergency Info</DialogTitle>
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

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button 
            variant="outline" 
            className="h-auto py-4 flex flex-col items-center gap-2"
            onClick={openEditDialog}
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Edit2 className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm">Edit Info</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-auto py-4 flex flex-col items-center gap-2"
            onClick={() => setShowAddAllergyDialog(true)}
          >
            <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-warning" />
            </div>
            <span className="text-sm">Add Allergy</span>
          </Button>
        </div>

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

        {/* Info Note */}
        <Card className="bg-muted/30">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your emergency information can be accessed by first responders even when your 
              phone is locked. This includes your medical conditions, allergies, medications, 
              and emergency contact information.
            </p>
          </CardContent>
        </Card>

        {/* Export Options */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Export Options</h3>
          <div className="grid grid-cols-3 gap-3">
            <Button variant="outline" size="sm" className="h-auto py-3 flex flex-col items-center gap-1">
              <QrCode className="w-5 h-5" />
              <span className="text-xs">Sticker</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto py-3 flex flex-col items-center gap-1">
              <QrCode className="w-5 h-5" />
              <span className="text-xs">Bracelet</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto py-3 flex flex-col items-center gap-1">
              <Share2 className="w-5 h-5" />
              <span className="text-xs">PDF</span>
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Emergency;
