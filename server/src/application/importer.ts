import type { CsvRow, ExtractionResult, ImportResult } from '../../../shared/index.js';
import type { AiProvider, CsvParser, RecordValidator, BatchConfig } from '../domain';
import { DEFAULT_BATCH_CONFIG } from '../domain';
import { DefaultValidator } from '../infrastructure/default-validator';

/**
 * Orchestrator that runs the full import pipeline:
 * parse → batch → extract (AI) → validate → return ImportResult.
 *
 * All dependencies injected — swap any component without editing this class.
 */
export class Importer {
  private readonly parser: CsvParser;
  private readonly aiProvider: AiProvider;
  private readonly validator: RecordValidator;
  private readonly batchConfig: BatchConfig;

  constructor(
    parser: CsvParser,
    aiProvider: AiProvider,
    opts: {
      validator?: RecordValidator;
      batchConfig?: BatchConfig;
    } = {},
  ) {
    this.parser = parser;
    this.aiProvider = aiProvider;
    this.validator = opts.validator ?? new DefaultValidator();
    this.batchConfig = opts.batchConfig ?? DEFAULT_BATCH_CONFIG;
  }

  /**
   * Run the full import pipeline on raw CSV text.
   */
  async import(csvContent: string): Promise<ImportResult> {
    const rows = this.parser.parse(csvContent);
    const batches = this.splitBatches(rows);

    // Process batches concurrently with a concurrency limit
    const allExtracted: ExtractionResult[] = [];
    const allRows: CsvRow[] = [];

    for (let i = 0; i < batches.length; i += this.batchConfig.maxConcurrency) {
      const chunk = batches.slice(i, i + this.batchConfig.maxConcurrency);
      const results = await Promise.all(
        chunk.map((batch) => this.aiProvider.extract(batch.rows)),
      );
      for (let j = 0; j < chunk.length; j++) {
        allExtracted.push(...results[j]);
        allRows.push(...chunk[j].rows);
      }
    }

    // Stamp current timestamp on all extracted records
    const now = new Date().toISOString();
    for (const record of allExtracted) {
      record.created_at = now;
    }

    const { imported, skipped } = this.validator.validate(allExtracted, allRows);

    return {
      imported,
      skipped,
      summary: {
        total: rows.length,
        imported: imported.length,
        skipped: skipped.length,
      },
    };
  }

  private splitBatches(rows: CsvRow[]): Array<{ rows: CsvRow[] }> {
    const batches: Array<{ rows: CsvRow[] }> = [];
    const batchSize =
      rows.length <= this.batchConfig.maxBatchSize
        ? rows.length
        : this.batchConfig.maxBatchSize;

    for (let i = 0; i < rows.length; i += batchSize) {
      batches.push({ rows: rows.slice(i, i + batchSize) });
    }

    return batches;
  }
}