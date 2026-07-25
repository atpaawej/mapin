/**
 * Batch processing configuration.
 * Controls how the importer splits CSV rows into batches
 * and how many concurrent AI requests are made.
 * Pluggable so different workloads can tune throughput.
 */
export interface BatchConfig {
  readonly maxBatchSize: number;
  readonly maxConcurrency: number;
}

/** Default batch config: 50 rows per batch, 5 concurrent requests. */
export const DEFAULT_BATCH_CONFIG: BatchConfig = {
  maxBatchSize: 50,
  maxConcurrency: 5,
};