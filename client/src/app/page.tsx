'use client';

import { UploadZone } from '@/components/upload-zone';
import { PreviewTable } from '@/components/preview-table';
import { ImportingState } from '@/components/importing-state';
import { ResultsTable } from '@/components/results-table';
import type { Step, ImportResult } from '@/app/types';
import { useState, useCallback, useRef } from 'react';
import Papa from 'papaparse';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const STEPS: { key: Step; label: string }[] = [
  { key: 'upload', label: 'Upload' },
  { key: 'preview', label: 'Preview' },
  { key: 'importing', label: 'Import' },
  { key: 'results', label: 'Results' },
];

export default function Home() {
  const [step, setStep] = useState<Step>('upload');
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<File | null>(null);

  const handleFileSelected = useCallback((file: File) => {
    fileRef.current = file;
    setError(null);

    // Parse CSV client-side for preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
        delimiter: '',
      });
      setPreviewRows(parsed.data);
      setStep('preview');
    };
    reader.onerror = () => {
      setError('Failed to read file. Please try again.');
    };
    reader.readAsText(file);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!fileRef.current) return;

    setStep('importing');
    setError(null);

    const formData = new FormData();
    formData.append('file', fileRef.current);

    try {
      const res = await fetch(`${API_URL}/api/import`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errBody.error || `Server returned ${res.status}`);
      }

      const data: ImportResult = await res.json();
      setResult(data);
      setStep('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
      setStep('preview');
    }
  }, []);

  const handleReset = useCallback(() => {
    setStep('upload');
    setPreviewRows([]);
    setResult(null);
    setError(null);
    fileRef.current = null;
  }, []);

  const handleBack = useCallback(() => {
    setStep('upload');
    setPreviewRows([]);
    fileRef.current = null;
    setError(null);
  }, []);

  const currentStepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="flex flex-col flex-1 items-center">
      {/* Header */}
      <header className="w-full border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-2 px-6 py-4">
          <span className="text-lg font-bold tracking-tight text-gray-900">MapIn</span>
          <span className="text-sm text-gray-400 font-mono">/ import</span>
        </div>
      </header>

      {/* Step progress */}
      <div className="w-full border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-center gap-0 px-6 py-0">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex items-center">
              <div
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                  i <= currentStepIndex
                    ? 'text-[var(--coral)]'
                    : 'text-gray-400'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    i < currentStepIndex
                      ? 'bg-[var(--coral)] text-white'
                      : i === currentStepIndex
                        ? 'border-2 border-[var(--coral)] text-[var(--coral)]'
                        : 'border-2 border-gray-300 text-gray-400'
                  }`}
                >
                  {i < currentStepIndex ? '✓' : i + 1}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`h-px w-8 ${
                    i < currentStepIndex ? 'bg-[var(--coral)]' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="w-full max-w-4xl px-6 pt-4">
          <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        </div>
      )}

      {/* Content */}
      <main className="w-full max-w-4xl flex-1 px-6">
        {step === 'upload' && <UploadZone onFileSelected={handleFileSelected} />}
        {step === 'preview' && (
          <PreviewTable
            rows={previewRows}
            onConfirm={handleConfirm}
            onBack={handleBack}
          />
        )}
        {step === 'importing' && <ImportingState />}
        {step === 'results' && result && (
          <ResultsTable result={result} onReset={handleReset} />
        )}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-gray-200 bg-white mt-auto">
        <div className="mx-auto max-w-4xl px-6 py-4 text-center text-xs text-gray-400">
          MapIn — AI-Powered CSV Importer for GrowEasy
        </div>
      </footer>
    </div>
  );
}
