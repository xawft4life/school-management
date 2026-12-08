'use client';

import { Upload, FileText, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const ACCEPTED_DOC_TYPES = 'application/pdf,image/jpeg,image/png,image/webp';
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function FileUpload({
  onFileSelected,
  accept = ACCEPTED_DOC_TYPES,
  maxSizeBytes = MAX_UPLOAD_BYTES,
  disabled,
  className,
}: {
  onFileSelected: (file: File | null) => void;
  accept?: string;
  maxSizeBytes?: number;
  disabled?: boolean;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFiles(files: FileList | null) {
    setError(null);
    const f = files?.[0] ?? null;
    if (!f) {
      setFile(null);
      onFileSelected(null);
      return;
    }
    if (f.size > maxSizeBytes) {
      setError('File is too large. Maximum size is 10MB.');
      onFileSelected(null);
      return;
    }
    setFile(f);
    onFileSelected(f);
  }

  return (
    <div className={cn('space-y-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
        disabled={disabled}
        aria-label="Choose file to upload"
      />
      {!file ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-sm text-muted-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <Upload className="h-6 w-6" aria-hidden />
          <span>
            <span className="font-medium text-foreground">Click to upload</span> — PDF, JPG, PNG or WebP (max 10MB)
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2.5">
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{file.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={disabled}
            aria-label={`Remove file ${file.name}`}
            onClick={() => {
              setFile(null);
              onFileSelected(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
