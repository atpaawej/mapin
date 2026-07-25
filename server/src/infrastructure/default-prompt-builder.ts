import type { CsvRow } from '../../../shared/index.js';
import { ALLOWED_STATUSES } from '../../../shared/index.js';
import type { PromptBuilder } from '../domain';

/**
 * Default prompt builder implementing the PromptBuilder interface.
 * One-phase extraction: sends raw CSV rows + target CRM schema +
 * all rules to the AI in a single call per batch.
 */
export class DefaultPromptBuilder implements PromptBuilder {
  build(records: CsvRow[]): string {
    return `Extract these CSV rows into CRM records. Return ONLY a JSON array. No markdown, no explanation.

Target fields: first_name, last_name, email, mobile, city, state, country, pincode, property_type, property_sub_type, budget_min, budget_max, lead_source, crm_status (${ALLOWED_STATUSES.join('/')}), created_at, notes.

Mapping: name->first_name+last_name, phone->mobile, zip->pincode, property->property_type, source->lead_source. Split budget ranges by dash. Default country "India". Default crm_status "new". Fill missing with "".

Rows:
${JSON.stringify(records)}

JSON array:
`;
  }
}
