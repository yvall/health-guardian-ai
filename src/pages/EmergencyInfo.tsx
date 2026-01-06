import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertCircle, Heart, Pill, User, Phone, Droplet, Ruler, Scale, Calendar, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface EmergencyData {
  name: string;
  dateOfBirth: string | null;
  gender: string | null;
  height: number | null;
  weight: number | null;
  bloodType: string | null;
  emergencyContact: {
    name: string | null;
    phone: string | null;
  };
  allergies: Array<{
    allergen: string;
    severity: string | null;
    reaction: string | null;
  }>;
  medications: Array<{
    name: string;
    dosage: string | null;
    frequency: string | null;
  }>;
}

const EmergencyInfo = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<EmergencyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEmergencyInfo = async () => {
      if (!token) {
        setError("Invalid link");
        setLoading(false);
        return;
      }

      try {
        const { data: result, error: fnError } = await supabase.functions.invoke(
          'get-emergency-info',
          { body: { token } }
        );

        if (fnError) {
          console.error('Function error:', fnError);
          setError("Failed to load emergency information");
        } else if (result?.error) {
          setError(result.error);
        } else {
          setData(result);
        }
      } catch (err) {
        console.error('Fetch error:', err);
        setError("Failed to load emergency information");
      } finally {
        setLoading(false);
      }
    };

    fetchEmergencyInfo();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-md mx-auto space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Unable to Load Information</h2>
            <p className="text-muted-foreground">{error || "The emergency information could not be found."}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getSeverityColor = (severity: string | null) => {
    switch (severity) {
      case 'severe': return 'destructive';
      case 'moderate': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-destructive text-destructive-foreground p-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <Heart className="w-6 h-6" />
          <h1 className="text-xl font-bold">EMERGENCY MEDICAL INFO</h1>
        </div>
        <p className="text-sm opacity-90">Critical health information</p>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Patient Info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="w-5 h-5" />
              Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Name</p>
              <p className="font-medium">{data.name}</p>
            </div>
            
            {data.dateOfBirth && (
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Date of Birth</p>
                  <p className="font-medium">{format(new Date(data.dateOfBirth), 'MMMM d, yyyy')}</p>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-3">
              {data.gender && (
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Gender</p>
                    <p className="font-medium capitalize">{data.gender.replace(/_/g, ' ')}</p>
                  </div>
                </div>
              )}
              
              {data.bloodType && (
                <div className="flex items-center gap-2">
                  <Droplet className="w-4 h-4 text-destructive" />
                  <div>
                    <p className="text-sm text-muted-foreground">Blood Type</p>
                    <p className="font-bold text-destructive text-lg">{data.bloodType}</p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {data.height && (
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Height</p>
                    <p className="font-medium">{data.height} cm</p>
                  </div>
                </div>
              )}
              
              {data.weight && (
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Weight</p>
                    <p className="font-medium">{data.weight} kg</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Allergies */}
        <Card className={data.allergies.length > 0 ? "border-destructive" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertCircle className={`w-5 h-5 ${data.allergies.length > 0 ? 'text-destructive' : ''}`} />
              Allergies
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.allergies.length > 0 ? (
              <div className="space-y-2">
                {data.allergies.map((allergy, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                    <span className="font-medium">{allergy.allergen}</span>
                    {allergy.severity && (
                      <Badge variant={getSeverityColor(allergy.severity)}>
                        {allergy.severity}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No known allergies</p>
            )}
          </CardContent>
        </Card>

        {/* Medications */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Pill className="w-5 h-5" />
              Current Medications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.medications.length > 0 ? (
              <div className="space-y-2">
                {data.medications.map((med, index) => (
                  <div key={index} className="p-2 bg-muted rounded-lg">
                    <p className="font-medium">{med.name}</p>
                    {(med.dosage || med.frequency) && (
                      <p className="text-sm text-muted-foreground">
                        {[med.dosage, med.frequency].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No current medications</p>
            )}
          </CardContent>
        </Card>

        {/* Emergency Contact */}
        {(data.emergencyContact.name || data.emergencyContact.phone) && (
          <Card className="border-primary">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Phone className="w-5 h-5 text-primary" />
                Emergency Contact
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.emergencyContact.name && (
                <p className="font-medium">{data.emergencyContact.name}</p>
              )}
              {data.emergencyContact.phone && (
                <a 
                  href={`tel:${data.emergencyContact.phone}`}
                  className="text-primary font-bold text-lg hover:underline"
                >
                  {data.emergencyContact.phone}
                </a>
              )}
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground pt-4">
          This information was shared for emergency purposes only.
        </p>
      </div>
    </div>
  );
};

export default EmergencyInfo;
