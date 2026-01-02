import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface UploadResult {
  path: string;
  url: string;
}

export function useFileUpload() {
  const { user } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = async (file: File, bucket: string = 'medical-records'): Promise<UploadResult | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Create a unique file name with user folder structure
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get the signed URL for viewing (valid for 1 hour by default)
      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, 3600);

      if (signedUrlError) {
        throw signedUrlError;
      }

      return {
        path: filePath,
        url: signedUrlData.signedUrl,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload file';
      setError(message);
      console.error('File upload error:', err);
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const getSignedUrl = async (filePath: string, bucket: string = 'medical-records', expiresIn: number = 3600): Promise<string | null> => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, expiresIn);

      if (error) throw error;
      return data.signedUrl;
    } catch (err) {
      console.error('Error getting signed URL:', err);
      return null;
    }
  };

  const downloadFile = async (filePath: string, bucket: string = 'medical-records'): Promise<Blob | null> => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(filePath);

      if (error) throw error;
      return data;
    } catch (err) {
      console.error('Error downloading file:', err);
      return null;
    }
  };

  const deleteFile = async (filePath: string, bucket: string = 'medical-records'): Promise<boolean> => {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([filePath]);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Error deleting file:', err);
      return false;
    }
  };

  return {
    uploadFile,
    getSignedUrl,
    downloadFile,
    deleteFile,
    isUploading,
    error,
  };
}
