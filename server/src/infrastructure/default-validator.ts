import type { CrmRecord, CsvRow, ExtractionResult, SkippedRecord } from '../../../shared/index.js';
import { ALLOWED_STATUSES } from '../../../shared/index.js';
import type { RecordValidator } from '../domain';

/**
 * Default post-AI validation pass implementing RecordValidator.
 * Checks CRM status, date parseability, and email+mobile presence.
 */
export class DefaultValidator implements RecordValidator {
  validate(
    extracted: ExtractionResult[],
    originalRows: CsvRow[],
  ): { imported: CrmRecord[]; skipped: SkippedRecord[] } {
    const imported: CrmRecord[] = [];
    const skipped: SkippedRecord[] = [];

    for (let i = 0; i < extracted.length; i++) {
      const record = extracted[i];
      const originalRow = originalRows[i];
      const rowNumber = i + 1;
      const issues: string[] = [];

      // Check crm_status is in allowed list
      if (!ALLOWED_STATUSES.includes(record.crm_status as typeof ALLOWED_STATUSES[number])) {
        issues.push(
          `crm_status "${record.crm_status}" is not in allowed list: ${ALLOWED_STATUSES.join(', ')}`,
        );
      }

      // Check created_at is date-parseable
      const parsed = new Date(record.created_at);
      if (isNaN(parsed.getTime())) {
        issues.push(`created_at "${record.created_at}" is not a parseable date`);
      }

      // Check email AND mobile are not both empty
      const hasEmail = record.email.trim().length > 0;
      const hasMobile = record.mobile.trim().length > 0;
      if (!hasEmail && !hasMobile) {
        issues.push('Record has neither email nor mobile — moved to skipped');
      }

      if (issues.length > 0) {
        skipped.push({
          row: rowNumber,
          reason: issues.join('; '),
          data: originalRow,
        });
      } else {
        imported.push({ ...record });
      }
    }

    return { imported, skipped };
  }
}