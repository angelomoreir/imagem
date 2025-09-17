
import React, { useState, useCallback } from 'react';
import type { FileData } from '../types';
import { UploadIcon, TrashIcon } from './icons';
import { useI18n } from '../hooks/useI18n';

interface ImageUploaderProps {
  label: string;
  onImageUpload: (fileData: FileData | null) => void;
  image: FileData | null;
  id: string;
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};

export const ImageUploader: React.FC<ImageUploaderProps> = ({ label, onImageUpload, image, id }) => {
  const [isDragging, setIsDragging] = useState(false);
  const { t } = useI18n();

  const handleFile = useCallback(async (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const base64 = await fileToBase64(file);
      onImageUpload({ base64, mimeType: file.type, name: file.name });
    } else {
      console.error(t('imageUploader.fileTypeError'));
    }
  }, [onImageUpload, t]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, [handleFile]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  }, [handleFile]);

  const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    onImageUpload(null);
  };

  const borderStyle = isDragging
    ? 'border-brand-yellow'
    : 'border-slate-600 hover:border-slate-500';

  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1">{label}</label>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative group bg-slate-800 border-2 border-dashed ${borderStyle} rounded-lg p-4 text-center cursor-pointer transition-colors duration-200 ease-in-out`}
      >
        <input
          type="file"
          id={id}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          accept="image/*"
          onChange={handleFileChange}
          disabled={!!image}
        />
        {image ? (
          <div className="relative">
            <img src={`data:${image.mimeType};base64,${image.base64}`} alt={image.name} className="max-h-32 mx-auto rounded-md" />
            <p className="text-xs text-slate-400 mt-2 truncate">{image.name}</p>
            <button
                onClick={handleClear}
                className="absolute -top-2 -right-2 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full transition-opacity duration-300 opacity-0 group-hover:opacity-100"
                aria-label={t('imageUploader.removeTitle')}
            >
                <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-2 text-slate-400">
            <UploadIcon className="w-8 h-8"/>
            <p>{t('imageUploader.prompt')} <span className="font-semibold text-brand-yellow">{t('imageUploader.promptLink')}</span></p>
          </div>
        )}
      </div>
    </div>
  );
};