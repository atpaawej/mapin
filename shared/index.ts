/** A raw row parsed from a CSV file — keyed by header name, values as strings. */
export interface CsvRow {
  [header: string]: string;
}

/** A single extracted-and-validated CRM record ready for import. */
export interface CrmRecord {
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  property_type: string;
  property_sub_type: string;
  budget_min: string;
  budget_max: string;
  lead_source: string;
  crm_status: string;
  created_at: string;
  notes: string;
}

/**
 * A record that was skipped during import, with the reason why.
 * Includes the raw CSV row so the user can fix source data.
 */
export interface SkippedRecord {
  row: number;
  reason: string;
  data: CsvRow;
}

/** The final result of a CSV import. */
export interface ImportResult {
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  summary: ImportSummary;
}

export interface ImportSummary {
  total: number;
  imported: number;
  skipped: number;
}

/**
 * Raw extraction result from an AI provider.
 * The AI returns one of these per CSV row, which is then validated server-side.
 */
export interface ExtractionResult {
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  property_type: string;
  property_sub_type: string;
  budget_min: string;
  budget_max: string;
  lead_source: string;
  crm_status: string;
  created_at: string;
  notes: string;
}

/** Allowed CRM status values that pass validation. */
export const ALLOWED_STATUSES = [
  'new',
  'contacted',
  'qualified',
  'converted',
  'lost',
  'junk',
] as const;

export type CrmStatus = (typeof ALLOWED_STATUSES)[number];

/** Maximum rows per batch sent to the AI. */
export const MAX_BATCH_SIZE = 5;

/** Minimum rows per batch sent to the AI. */
export const MIN_BATCH_SIZE = 25;

/** Maximum concurrent AI requests. */
export const MAX_CONCURRENCY = 5;

/** Maximum CSV file size in bytes (10 MB). */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
