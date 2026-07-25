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

export interface SkippedRecord {
  row: number;
  reason: string;
  data: Record<string, string>;
}

export interface ImportSummary {
  total: number;
  imported: number;
  skipped: number;
}

export interface ImportResult {
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  summary: ImportSummary;
}

export type Step = 'upload' | 'preview' | 'importing' | 'results';
