import { useState } from "react";
import { Settings, QrCode, Share2, Edit2, Phone } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmergencyCard } from "@/components/emergency/EmergencyCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const Emergency = () => {
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [lockScreenEnabled, setLockScreenEnabled] = useState(true);

  const emergencyInfo = {
    name: "Jane Doe",
    dateOfBirth: "Jan 15, 1980",
    bloodType: "A+",
    allergies: ["Penicillin", "Sulfa Drugs", "Shellfish"],
    conditions: ["Hypertension", "Type 2 Diabetes"],
    medications: [
      { name: "Lisinopril", dosage: "10 mg daily" },
      { name: "Metformin", dosage: "500 mg twice daily" },
    ],
    emergencyContact: {
      name: "John Doe",
      phone: "(555) 123-4567",
    },
  };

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

        {/* Emergency Card */}
        <EmergencyCard
          info={emergencyInfo}
          onGenerateQR={() => setShowQRDialog(true)}
          onShare={() => console.log("Share emergency info")}
        />

        {/* QR Code Dialog */}
        <Dialog open={showQRDialog} onOpenChange={setShowQRDialog}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Emergency QR Code</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center py-6">
              {/* Placeholder for QR Code */}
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

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Edit2 className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm">Edit Info</span>
          </Button>
          <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
              <Phone className="w-5 h-5 text-destructive" />
            </div>
            <span className="text-sm">Call Emergency</span>
          </Button>
        </div>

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
