import { useState, useEffect, useCallback } from "react";
import { Plus, Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { AppointmentCard } from "@/components/appointments/AppointmentCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useUpcomingAppointments, usePastAppointments, useAddAppointment } from "@/hooks/useAppointments";
import { toast } from "sonner";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";

const Appointments = () => {
  const { t, i18n } = useTranslation();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  
  const [newAppointment, setNewAppointment] = useState({
    title: "",
    doctorName: "",
    specialty: "",
    date: "",
    time: "",
    location: "",
  });

  // Translation state
  const [translationMap, setTranslationMap] = useState<Record<string, { title: string; notes: string | null }>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [lastTranslatedLanguage, setLastTranslatedLanguage] = useState<string | null>(null);

  const { data: upcomingAppointments, isLoading: upcomingLoading } = useUpcomingAppointments();
  const { data: pastAppointments, isLoading: pastLoading } = usePastAppointments();
  const addAppointment = useAddAppointment();

  // Combine all appointments for translation
  const allAppointments = [...(upcomingAppointments || []), ...(pastAppointments || [])];

  // Auto-translate appointments when language changes
  const translateAppointments = useCallback(async (targetLanguage: string) => {
    if (allAppointments.length === 0) return;
    
    setIsTranslating(true);
    try {
      const itemsToTranslate = allAppointments.map(apt => ({
        id: apt.id,
        title: apt.title,
        description: apt.notes || undefined,
      }));

      const { data, error } = await supabase.functions.invoke('translate-medical-content', {
        body: { items: itemsToTranslate, targetLanguage }
      });

      if (error) throw error;
      
      if (data?.translations) {
        const newMap: Record<string, { title: string; notes: string | null }> = {};
        Object.entries(data.translations).forEach(([id, translation]: [string, any]) => {
          newMap[id] = {
            title: translation.title,
            notes: translation.description,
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
  }, [allAppointments]);

  // Auto-translate on language change
  useEffect(() => {
    const currentLang = i18n.language?.split('-')[0] || 'en';
    
    if (currentLang === 'en') {
      setTranslationMap({});
      setLastTranslatedLanguage(null);
      return;
    }

    if (allAppointments.length > 0 && currentLang !== lastTranslatedLanguage) {
      translateAppointments(currentLang);
    }
  }, [i18n.language, allAppointments.length, lastTranslatedLanguage, translateAppointments]);

  // Helper to get display title
  const getDisplayTitle = (apt: { id: string; title: string }) => {
    return translationMap[apt.id]?.title || apt.title;
  };

  const handleAddAppointment = async () => {
    if (!newAppointment.title.trim() || !newAppointment.date || !newAppointment.time) {
      toast.error(t('appointments.fillRequired'));
      return;
    }

    try {
      const appointmentDate = new Date(`${newAppointment.date}T${newAppointment.time}`);
      
      await addAppointment.mutateAsync({
        title: newAppointment.title,
        doctor_name: newAppointment.doctorName || null,
        specialty: newAppointment.specialty || null,
        appointment_date: appointmentDate.toISOString(),
        facility_name: newAppointment.location || null,
        status: 'scheduled',
      });
      
      toast.success(t('appointments.bookedSuccess'));
      setShowAddDialog(false);
      setNewAppointment({ title: "", doctorName: "", specialty: "", date: "", time: "", location: "" });
    } catch (error) {
      toast.error(t('appointments.bookFailed'));
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title={t('appointments.title')}
        subtitle={`${upcomingAppointments?.length || 0} ${t('appointments.upcoming').toLowerCase()}`}
        action={
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                {t('common.book')}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t('appointments.bookAppointment')}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t('appointments.appointmentTitle')} *</Label>
                  <Input 
                    placeholder={t('appointments.titlePlaceholder')}
                    value={newAppointment.title}
                    onChange={(e) => setNewAppointment({ ...newAppointment, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('appointments.doctorSpecialist')}</Label>
                  <Input 
                    placeholder={t('appointments.doctorSpecialist')}
                    value={newAppointment.doctorName}
                    onChange={(e) => setNewAppointment({ ...newAppointment, doctorName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('appointments.specialty')}</Label>
                  <Input 
                    placeholder={t('appointments.specialty')}
                    value={newAppointment.specialty}
                    onChange={(e) => setNewAppointment({ ...newAppointment, specialty: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>{t('appointments.date')} *</Label>
                    <Input 
                      type="date" 
                      value={newAppointment.date}
                      onChange={(e) => setNewAppointment({ ...newAppointment, date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('appointments.time')} *</Label>
                    <Input 
                      type="time" 
                      value={newAppointment.time}
                      onChange={(e) => setNewAppointment({ ...newAppointment, time: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t('appointments.location')}</Label>
                  <Input 
                    placeholder={t('appointments.location')}
                    value={newAppointment.location}
                    onChange={(e) => setNewAppointment({ ...newAppointment, location: e.target.value })}
                  />
                </div>
                <Button 
                  className="w-full" 
                  onClick={handleAddAppointment}
                  disabled={addAppointment.isPending}
                >
                  {addAppointment.isPending ? t('common.booking') : t('appointments.bookAppointment')}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {/* Translation Status Indicator */}
        {isTranslating && (
          <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg border border-primary/10">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">{t("records.translating") || "Translating appointments..."}</span>
          </div>
        )}

        {/* Mini Calendar */}
        <Card>
          <CardContent className="p-3">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md w-full"
            />
          </CardContent>
        </Card>

        {/* Next Appointment */}
        {upcomingLoading ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : upcomingAppointments && upcomingAppointments.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3">{t('appointments.nextAppointment')}</h3>
            <AppointmentCard
              doctorName={upcomingAppointments[0].doctor_name || t('appointments.doctor')}
              specialty={upcomingAppointments[0].specialty || ""}
              date={format(new Date(upcomingAppointments[0].appointment_date), "MMM d, yyyy")}
              time={format(new Date(upcomingAppointments[0].appointment_date), "h:mm a")}
              location={upcomingAppointments[0].facility_name || ""}
              isUpcoming={true}
              title={getDisplayTitle(upcomingAppointments[0])}
            />
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted/50">
            <TabsTrigger value="upcoming" className="gap-2">
              {t('appointments.upcoming')}
              <Badge variant="secondary" className="text-xs px-2 py-0">
                {upcomingAppointments?.length || 0}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="past">{t('appointments.past')}</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4 space-y-3">
            {upcomingLoading ? (
              <>
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </>
            ) : upcomingAppointments && upcomingAppointments.length > 1 ? (
              upcomingAppointments.slice(1).map((apt) => (
                <AppointmentCard 
                  key={apt.id} 
                  doctorName={apt.doctor_name || t('appointments.doctor')}
                  specialty={apt.specialty || ""}
                  date={format(new Date(apt.appointment_date), "MMM d, yyyy")}
                  time={format(new Date(apt.appointment_date), "h:mm a")}
                  location={apt.facility_name || ""}
                  isUpcoming={true}
                  title={getDisplayTitle(apt)}
                />
              ))
            ) : !upcomingAppointments || upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title={t('appointments.noAppointments')}
                description={t('appointments.connectDoctolib')}
                actionLabel={t('appointments.bookAppointment')}
                onAction={() => setShowAddDialog(true)}
              />
            ) : (
              <div className="text-center py-8">
                <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">{t('appointments.noMoreUpcoming')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4 space-y-3">
            {pastLoading ? (
              <Skeleton className="h-20 rounded-xl" />
            ) : pastAppointments && pastAppointments.length > 0 ? (
              pastAppointments.map((apt) => (
                <AppointmentCard 
                  key={apt.id} 
                  doctorName={apt.doctor_name || t('appointments.doctor')}
                  specialty={apt.specialty || ""}
                  date={format(new Date(apt.appointment_date), "MMM d, yyyy")}
                  time={format(new Date(apt.appointment_date), "h:mm a")}
                  location={apt.facility_name || ""}
                  isUpcoming={false}
                  title={getDisplayTitle(apt)}
                />
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">{t('appointments.noPastAppointments')}</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Doctolib Integration Note */}
        <Card className="bg-muted/30">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground">
              {t('appointments.connectDoctolib')}
            </p>
            <Button variant="outline" size="sm" className="mt-2">
              {t('appointments.connectDoctolibBtn')}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowAddDialog(true)}>
        <Plus className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Appointments;