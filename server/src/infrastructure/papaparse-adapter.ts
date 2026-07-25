import papaparse from 'papaparse';
import type { CsvRow } from '../../../shared/index.js';
import type { CsvParser } from '../domain';
import { CsvParseError } from '../domain';

/**
 * Adapter that wraps papaparse with auto-delimiter detection
 * and forgiving parsing settings. Handles BOM markers,
 * messy quoting, and mixed delimiters.
 */
export class PapaparseAdapter implements CsvParser {
  parse(content: string): CsvRow[] {
    if (!content || content.trim().length === 0) {
      throw new CsvParseError('CSV file is empty');
    }

    // Strip BOM marker
    const cleaned = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;

    const result = papaparse.parse<Record<string, string>>(cleaned, {
      header: true,
      skipEmptyLines: true,
      delimiter: '', // auto-detect
      quoteChar: '"',
      escapeChar: '"',
      dynamicTyping: false,
    });

    if (result.errors.length > 0) {
      const first = result.errors[0];
      throw new CsvParseError(`CSV parse error at row ${first.row ?? '?'}: ${first.message}`, {
        row: first.row ?? undefined,
        raw: first.message,
      });
    }

    const rows = result.data as CsvRow[];

    if (rows.length === 0) {
      throw new CsvParseError('CSV file has no data rows');
    }

    return rows;
  }
}
