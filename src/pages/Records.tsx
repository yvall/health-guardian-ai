import { useState } from "react";
import { Search, Filter, Upload, FolderOpen } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { RecordCard } from "@/components/records/RecordCard";
import { PrescriptionUpload } from "@/components/upload/PrescriptionUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Records = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");

  const records = [
    {
      id: 1,
      title: "Blood Test Results",
      type: "blood_test" as const,
      date: "Apr 5, 2024",
      category: "Laboratory",
    },
    {
      id: 2,
      title: "MRI Scan - Lumbar Spine",
      type: "mri" as const,
      date: "Mar 20, 2024",
      category: "Imaging",
    },
    {
      id: 3,
      title: "Prescription - Dr. Smith",
      type: "prescription" as const,
      date: "Mar 15, 2024",
      category: "Prescription",
    },
    {
      id: 4,
      title: "Chest X-Ray",
      type: "xray" as const,
      date: "Feb 28, 2024",
      category: "Imaging",
    },
    {
      id: 5,
      title: "Annual Physical Report",
      type: "report" as const,
      date: "Jan 10, 2024",
      category: "General",
    },
    {
      id: 6,
      title: "Lipid Panel",
      type: "blood_test" as const,
      date: "Jan 5, 2024",
      category: "Laboratory",
    },
  ];

  const categories = ["all", "Laboratory", "Imaging", "Prescription", "General"];

  const filteredRecords = records.filter((record) => {
    const matchesSearch = record.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || record.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <AppLayout>
      <PageHeader
        title="Medical Records"
        subtitle={`${records.length} documents`}
        action={
          <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Upload className="w-4 h-4" />
                Upload
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Upload Document</DialogTitle>
              </DialogHeader>
              <PrescriptionUpload
                onUpload={(file) => {
                  console.log("Uploading:", file.name);
                  setShowUploadDialog(false);
                }}
              />
            </DialogContent>
          </Dialog>
        }
      />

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
        <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <FolderOpen className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground">AI Document Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Upload documents and let AI extract key information
              </p>
            </div>
          </div>
        </div>

        {/* Records List */}
        <div className="space-y-3">
          {filteredRecords.map((record) => (
            <RecordCard
              key={record.id}
              title={record.title}
              type={record.type}
              date={record.date}
              category={record.category}
            />
          ))}

          {filteredRecords.length === 0 && (
            <div className="text-center py-12">
              <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No records found</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setShowUploadDialog(true)}
              >
                Upload your first record
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowUploadDialog(true)}>
        <Upload className="w-6 h-6" />
      </button>
    </AppLayout>
  );
};

export default Records;
