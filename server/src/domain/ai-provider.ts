import type { CsvRow, ExtractionResult } from '../../../shared/index.js';

/**
 * Pluggable AI provider interface.
 * Implementations connect to different LLM backends (local gateway, OpenAI, etc.).
 */
export interface AiProvider {
  /**
   * Extract CRM records from raw CSV rows.
   * Returns one ExtractionResult per input row.
   * Throws AiExtractionError on failure.
   */
  extract(records: CsvRow[]): Promise<ExtractionResult[]>;
}
