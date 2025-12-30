import { AlertTriangle, Phone, QrCode, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface EmergencyInfo {
  name: string;
  dateOfBirth: string;
  bloodType: string;
  allergies: string[];
  conditions: string[];
  medications: { name: string; dosage: string }[];
  emergencyContact: { name: string; phone: string };
}

interface EmergencyCardProps {
  info: EmergencyInfo;
  onGenerateQR?: () => void;
  onShare?: () => void;
}

export function EmergencyCard({ info, onGenerateQR, onShare }: EmergencyCardProps) {
  return (
    <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
      {/* Header */}
      <div className="bg-destructive/10 p-4 flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-destructive" />
        </div>
        <div>
          <h2 className="font-bold text-lg text-foreground">Emergency Information</h2>
          <p className="text-sm text-muted-foreground">Critical health data for first responders</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Personal Info */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-muted-foreground uppercase">Name</span>
            <p className="font-semibold text-foreground">{info.name}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase">Date of Birth</span>
            <p className="font-semibold text-foreground">{info.dateOfBirth}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase">Blood Type</span>
            <p className="font-bold text-lg text-destructive">{info.bloodType}</p>
          </div>
        </div>

        {/* Allergies */}
        <div>
          <span className="text-xs text-muted-foreground uppercase">Allergies</span>
          <div className="flex flex-wrap gap-2 mt-1">
            {info.allergies.map((allergy, i) => (
              <Badge key={i} variant="destructive" className="bg-destructive/10 text-destructive border-0">
                {allergy}
              </Badge>
            ))}
          </div>
        </div>

        {/* Conditions */}
        <div>
          <span className="text-xs text-muted-foreground uppercase">Medical Conditions</span>
          <div className="flex flex-wrap gap-2 mt-1">
            {info.conditions.map((condition, i) => (
              <Badge key={i} variant="secondary">
                {condition}
              </Badge>
            ))}
          </div>
        </div>

        {/* Current Medications */}
        <div>
          <span className="text-xs text-muted-foreground uppercase">Current Medications</span>
          <div className="space-y-2 mt-2">
            {info.medications.map((med, i) => (
              <div key={i} className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                <span className="font-medium text-foreground">{med.name}</span>
                <span className="text-sm text-muted-foreground">{med.dosage}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="p-3 bg-primary/5 rounded-xl">
          <span className="text-xs text-muted-foreground uppercase">Emergency Contact</span>
          <div className="flex items-center justify-between mt-1">
            <div>
              <p className="font-semibold text-foreground">{info.emergencyContact.name}</p>
              <p className="text-sm text-muted-foreground">{info.emergencyContact.phone}</p>
            </div>
            <Button size="sm" variant="outline" className="gap-2">
              <Phone className="w-4 h-4" />
              Call
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <Button variant="outline" className="flex-1 gap-2" onClick={onGenerateQR}>
            <QrCode className="w-4 h-4" />
            Generate QR
          </Button>
          <Button variant="outline" className="flex-1 gap-2" onClick={onShare}>
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        </div>
      </div>
    </div>
  );
}
