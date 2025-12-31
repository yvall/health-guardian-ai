import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ParsedMedicalDocument {
  title: string;
  record_type: 'prescription' | 'lab_result' | 'imaging' | 'report' | 'other';
  category: string;
  record_date: string | null;
  doctor_name: string | null;
  facility_name: string | null;
  description: string;
  medications?: Array<{
    name: string;
    dosage?: string;
    frequency?: string;
    instructions?: string;
  }>;
  diagnoses?: string[];
  lab_results?: Array<{
    test_name: string;
    value: string;
    unit?: string;
    reference_range?: string;
    status?: 'normal' | 'high' | 'low' | 'abnormal';
  }>;
  notes?: string;
}

export function useDocumentParser() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseDocument = async (file: File): Promise<ParsedMedicalDocument | null> => {
    setIsProcessing(true);
    setError(null);

    try {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        throw new Error('Please upload an image (JPEG, PNG, WebP) or PDF file');
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('File size must be less than 10MB');
      }

      // Convert file to base64
      const base64 = await fileToBase64(file);
      
      // Call the edge function
      const { data, error: fnError } = await supabase.functions.invoke('parse-medical-document', {
        body: {
          imageBase64: base64,
          mimeType: file.type,
          fileName: file.name,
        },
      });

      if (fnError) {
        console.error('Edge function error:', fnError);
        throw new Error(fnError.message || 'Failed to parse document');
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.success || !data?.data) {
        throw new Error('Invalid response from document parser');
      }

      return data.data as ParsedMedicalDocument;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse document';
      setError(message);
      console.error('Document parsing error:', err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    parseDocument,
    isProcessing,
    error,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix to get just the base64 string
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
