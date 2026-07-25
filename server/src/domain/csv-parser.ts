import type { CsvRow } from '../../../shared/index.js';

/**
 * Pluggable CSV parser interface.
 * Implementations handle different parsing strategies (auto-detect, strict, etc.).
 */
export interface CsvParser {
  /** Parse raw CSV text content into an array of rows. */
  parse(content: string): CsvRow[];
}
