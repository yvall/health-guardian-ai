import { useState } from "react";
import { Plus, Calendar as CalendarIcon, Clock, MapPin } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { AppointmentCard } from "@/components/appointments/AppointmentCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";

const Appointments = () => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const appointments = [
    {
      id: 1,
      doctorName: "Dr. Smith",
      specialty: "General Practitioner",
      date: "Apr 16, 2024",
      time: "2:00 PM",
      location: "Medical Center, Room 205",
      isUpcoming: true,
    },
    {
      id: 2,
      doctorName: "Dr. Johnson",
      specialty: "Ophthalmologist",
      date: "Mar 5, 2024",
      time: "1:00 PM",
      location: "Eye Care Clinic",
      isUpcoming: false,
    },
    {
      id: 3,
      doctorName: "Dr. Williams",
      specialty: "Dermatology",
      date: "Feb 8, 2024",
      time: "9:00 AM",
      location: "Skin Health Center",
      isUpcoming: false,
    },
    {
      id: 4,
      doctorName: "Dr. Brown",
      specialty: "Cardiologist",
      date: "May 28, 2024",
      time: "11:00 AM",
      location: "Heart & Vascular Center",
      isUpcoming: true,
    },
  ];

  const upcomingAppointments = appointments.filter((a) => a.isUpcoming);
  const pastAppointments = appointments.filter((a) => !a.isUpcoming);

  return (
    <AppLayout>
      <PageHeader
        title="Appointments"
        subtitle={`${upcomingAppointments.length} upcoming`}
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
                  <Label>Doctor / Specialist</Label>
                  <Input placeholder="Enter doctor's name" />
                </div>
                <div className="space-y-2">
                  <Label>Specialty</Label>
                  <Input placeholder="e.g., General Practitioner" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Input type="date" />
                  </div>
                  <div className="space-y-2">
                    <Label>Time</Label>
                    <Input type="time" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input placeholder="Clinic address" />
                </div>
                <Button className="w-full">Book Appointment</Button>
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
        {upcomingAppointments.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Next Appointment</h3>
            <AppointmentCard
              {...upcomingAppointments[0]}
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
                {upcomingAppointments.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4 space-y-3">
            {upcomingAppointments.slice(1).map((apt) => (
              <AppointmentCard key={apt.id} {...apt} />
            ))}
            {upcomingAppointments.length <= 1 && (
              <div className="text-center py-8">
                <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No more upcoming appointments</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4 space-y-3">
            {pastAppointments.map((apt) => (
              <AppointmentCard key={apt.id} {...apt} />
            ))}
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
