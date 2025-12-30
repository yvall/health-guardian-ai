import { useState } from "react";
import { Upload, Camera, FileText, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PrescriptionUploadProps {
  onUpload: (file: File) => void;
  isProcessing?: boolean;
  isComplete?: boolean;
}

export function PrescriptionUpload({
  onUpload,
  isProcessing,
  isComplete,
}: PrescriptionUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onUpload(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
  };

  if (isComplete) {
    return (
      <div className="upload-zone border-success/30 bg-success/5">
        <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center">
          <Check className="w-8 h-8 text-success" />
        </div>
        <h3 className="font-semibold text-foreground">Prescription Processed</h3>
        <p className="text-sm text-muted-foreground text-center">
          Medications have been extracted and added to your list
        </p>
      </div>
    );
  }

  if (isProcessing) {
    return (
      <div className="upload-zone">
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
        <h3 className="font-semibold text-foreground">Processing Prescription</h3>
        <p className="text-sm text-muted-foreground text-center">
          AI is extracting medication details...
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn("upload-zone", isDragOver && "border-primary bg-primary/10")}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept="image/*,.pdf"
        onChange={handleFileSelect}
        className="hidden"
        id="prescription-upload"
      />
      
      <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
        <Upload className="w-8 h-8 text-primary" />
      </div>
      
      <h3 className="font-semibold text-foreground">Upload Prescription</h3>
      <p className="text-sm text-muted-foreground text-center">
        Take a photo or upload a PDF of your prescription
      </p>
      
      <div className="flex items-center gap-3 mt-2">
        <label htmlFor="prescription-upload">
          <Button variant="outline" size="sm" className="gap-2" asChild>
            <span>
              <FileText className="w-4 h-4" />
              Choose File
            </span>
          </Button>
        </label>
        <Button size="sm" className="gap-2">
          <Camera className="w-4 h-4" />
          Take Photo
        </Button>
      </div>
    </div>
  );
}
