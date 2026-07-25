import { MAX_FILE_SIZE } from '../../../shared/index.js';

/**
 * Upload configuration interface.
 * Controls file size limits and accepted MIME types for CSV uploads.
 * Pluggable so different endpoints can have different rules.
 */
export interface UploadConfig {
  readonly maxFileSize: number;
  readonly allowedMimeTypes: readonly string[];
}

/** Default upload config: 10 MB max, only CSV types. */
export const DEFAULT_UPLOAD_CONFIG: UploadConfig = {
  maxFileSize: MAX_FILE_SIZE,
  allowedMimeTypes: [
    'text/csv',
    'application/vnd.ms-excel',
  ],
};