import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { getAuthHeaders } from '../utils/auth';

const DragDropUpload = ({ onUpload, clientId }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});

  const onDrop = useCallback(
    async acceptedFiles => {
      setUploading(true);
      const totalFiles = acceptedFiles.length;
      let completed = 0;

      try {
        for (const file of acceptedFiles) {
          const formData = new FormData();
          formData.append('document', file);

          // Update progress for this file
          setUploadProgress(prev => ({
            ...prev,
            [file.name]: 0,
          }));

          try {
            const response = await fetch(
              `${process.env.REACT_APP_API_URL || ''}/clients/${clientId}/upload-doc`,
              {
                method: 'POST',
                body: formData,
                headers: getAuthHeaders(), // Add authentication headers
              }
            );

            if (!response.ok) {
              throw new Error(`Upload failed for ${file.name}`);
            }

            completed++;
            setUploadProgress(prev => ({
              ...prev,
              [file.name]: 100,
            }));
          } catch (error) {
            console.error(`Error uploading ${file.name}:`, error);
            setUploadProgress(prev => ({
              ...prev,
              [file.name]: 'error',
            }));
          }
        }

        // Notify parent component of completion
        if (completed === totalFiles) {
          onUpload && onUpload();
        }
      } finally {
        setUploading(false);
        // Clear progress after a delay
        setTimeout(() => {
          setUploadProgress({});
        }, 3000);
      }
    },
    [clientId, onUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    multiple: true,
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'}`}
      >
        <input {...getInputProps()} />
        {isDragActive ? (
          <p className="text-blue-500">Drop the files here ...</p>
        ) : (
          <div>
            <p className="text-gray-600">Drag and drop files here, or click to select files</p>
            <p className="text-sm text-gray-400 mt-1">Supported: PDF, Word, Excel, Images</p>
          </div>
        )}
      </div>

      {/* Upload Progress */}
      {Object.keys(uploadProgress).length > 0 && (
        <div className="mt-4 space-y-2">
          {Object.entries(uploadProgress).map(([fileName, progress]) => (
            <div key={fileName} className="flex items-center space-x-2">
              <span className="text-sm truncate flex-1">{fileName}</span>
              {progress === 'error' ? (
                <span className="text-red-500 text-sm">Failed</span>
              ) : (
                <div className="w-20 bg-gray-200 rounded-full h-2.5">
                  <div
                    className="bg-blue-500 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DragDropUpload;
