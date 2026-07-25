'use client';

import { useCallback, useRef, useState } from 'react';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
}

export function UploadZone({ onFileSelected }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndSet = useCallback(
    (file: File | null) => {
      setError(null);
      if (!file) {
        setError('No file selected');
        return;
      }
      if (!file.name.endsWith('.csv')) {
        setError('Only CSV files are accepted');
        return;
      }
      onFileSelected(file);
    },
    [onFileSelected],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      validateAndSet(file);
    },
    [validateAndSet],
  );

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] ?? null;
      validateAndSet(file);
    },
    [validateAndSet],
  );

  return (
    <div className="flex flex-col items-center gap-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-center">
        MapIn
      </h1>
      <p className="text-base text-gray-500 text-center max-w-md">
        Upload a CSV file to intelligently map and import your lead data into
        GrowEasy CRM format.
      </p>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`
          w-full max-w-lg cursor-pointer rounded-[22px] border-2 border-dashed p-12
          transition-colors duration-200 text-center
          ${
            isDragging
              ? 'border-[var(--coral)] bg-[var(--coral)]/5'
              : 'border-gray-300 bg-white hover:border-gray-400'
          }
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={handleInputChange}
          className="hidden"
        />
        <div className="flex flex-col items-center gap-3">
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-gray-400"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
            />
          </svg>
          <span className="text-base font-medium text-gray-700">
            {isDragging ? 'Drop your CSV here' : 'Choose a CSV file or drag it here'}
          </span>
          <span className="text-sm text-gray-400">.csv files only</span>
        </div>
      </div>

      {error && (
        <div className="w-full max-w-lg rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
