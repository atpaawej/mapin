import type { CrmRecord, CsvRow, ExtractionResult, SkippedRecord } from '../../../shared/index.js';

/**
 * Pluggable record validator interface.
 * Validates AI-extracted records against business rules.
 * Determines which records pass (imported) and which fail (skipped).
 */
export interface RecordValidator {
  validate(
    extracted: ExtractionResult[],
    originalRows: CsvRow[],
  ): { imported: CrmRecord[]; skipped: SkippedRecord[] };
}