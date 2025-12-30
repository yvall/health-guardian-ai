import { useState } from "react";
import { Plus, Calendar as CalendarIcon } from "lucide-react";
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

const Appointments = () => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  
  // Form state
  const [newAppointment, setNewAppointment] = useState({
    title: "",
    doctorName: "",
    specialty: "",
    date: "",
    time: "",
    location: "",
  });

  const { data: upcomingAppointments, isLoading: upcomingLoading } = useUpcomingAppointments();
  const { data: pastAppointments, isLoading: pastLoading } = usePastAppointments();
  const addAppointment = useAddAppointment();

  const handleAddAppointment = async () => {
    if (!newAppointment.title.trim() || !newAppointment.date || !newAppointment.time) {
      toast.error("Please fill in the required fields (title, date, time)");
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
      
      toast.success("Appointment booked successfully");
      setShowAddDialog(false);
      setNewAppointment({ title: "", doctorName: "", specialty: "", date: "", time: "", location: "" });
    } catch (error) {
      toast.error("Failed to book appointment");
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Appointments"
        subtitle={`${upcomingAppointments?.length || 0} upcoming`}
        action={
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Book
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Book Appointment</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Appointment Title *</Label>
                  <Input 
                    placeholder="e.g., Annual Checkup" 
                    value={newAppointment.title}
                    onChange={(e) => setNewAppointment({ ...newAppointment, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Doctor / Specialist</Label>
                  <Input 
                    placeholder="Enter doctor's name" 
                    value={newAppointment.doctorName}
                    onChange={(e) => setNewAppointment({ ...newAppointment, doctorName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Specialty</Label>
                  <Input 
                    placeholder="e.g., General Practitioner" 
                    value={newAppointment.specialty}
                    onChange={(e) => setNewAppointment({ ...newAppointment, specialty: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Date *</Label>
                    <Input 
                      type="date" 
                      value={newAppointment.date}
                      onChange={(e) => setNewAppointment({ ...newAppointment, date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Time *</Label>
                    <Input 
                      type="time" 
                      value={newAppointment.time}
                      onChange={(e) => setNewAppointment({ ...newAppointment, time: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input 
                    placeholder="Clinic address" 
                    value={newAppointment.location}
                    onChange={(e) => setNewAppointment({ ...newAppointment, location: e.target.value })}
                  />
                </div>
                <Button 
                  className="w-full" 
                  onClick={handleAddAppointment}
                  disabled={addAppointment.isPending}
                >
                  {addAppointment.isPending ? "Booking..." : "Book Appointment"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="px-4 py-4 space-y-4">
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
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Next Appointment</h3>
            <AppointmentCard
              doctorName={upcomingAppointments[0].doctor_name || "Doctor"}
              specialty={upcomingAppointments[0].specialty || ""}
              date={format(new Date(upcomingAppointments[0].appointment_date), "MMM d, yyyy")}
              time={format(new Date(upcomingAppointments[0].appointment_date), "h:mm a")}
              location={upcomingAppointments[0].facility_name || ""}
              isUpcoming={true}
            />
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted/50">
            <TabsTrigger value="upcoming" className="gap-2">
              Upcoming
              <Badge variant="secondary" className="text-xs px-2 py-0">
                {upcomingAppointments?.length || 0}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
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
                  doctorName={apt.doctor_name || "Doctor"}
                  specialty={apt.specialty || ""}
                  date={format(new Date(apt.appointment_date), "MMM d, yyyy")}
                  time={format(new Date(apt.appointment_date), "h:mm a")}
                  location={apt.facility_name || ""}
                  isUpcoming={true}
                />
              ))
            ) : !upcomingAppointments || upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title="No upcoming appointments"
                description="Book your first appointment to keep track of your healthcare visits."
                actionLabel="Book Appointment"
                onAction={() => setShowAddDialog(true)}
              />
            ) : (
              <div className="text-center py-8">
                <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No more upcoming appointments</p>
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
                  doctorName={apt.doctor_name || "Doctor"}
                  specialty={apt.specialty || ""}
                  date={format(new Date(apt.appointment_date), "MMM d, yyyy")}
                  time={format(new Date(apt.appointment_date), "h:mm a")}
                  location={apt.facility_name || ""}
                  isUpcoming={false}
                />
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No past appointments</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Doctolib Integration Note */}
        <Card className="bg-muted/30">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Connect with Doctolib for easier appointment booking
            </p>
            <Button variant="outline" size="sm" className="mt-2">
              Connect Doctolib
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
