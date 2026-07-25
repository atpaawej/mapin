import type { CsvRow } from '../../../shared/index.js';

/**
 * Pluggable prompt builder interface.
 * Constructs the prompt sent to the AI for CRM field extraction.
 * Different implementations can produce different prompt strategies
 * (e.g., one-phase, two-phase, few-shot, chain-of-thought).
 */
export interface PromptBuilder {
  build(records: CsvRow[]): string;
}