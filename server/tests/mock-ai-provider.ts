import type { CsvRow, ExtractionResult } from '../../shared/index.js';
import type { AiProvider } from '../src/domain/index.js';

/**
 * Mock AI provider for testing.
 * Returns deterministic results without needing a live AI endpoint.
 */
export class MockAiProvider implements AiProvider {
  private readonly scenario: 'all-valid' | 'some-skipped' | 'bad-status' | 'bad-date';

  constructor(scenario: 'all-valid' | 'some-skipped' | 'bad-status' | 'bad-date' = 'all-valid') {
    this.scenario = scenario;
  }

  async extract(records: CsvRow[]): Promise<ExtractionResult[]> {
    return records.map((row, i) => {
      const base = this.buildBaseRecord(row);

      if (this.scenario === 'some-skipped' && i === 0) {
        // First record: no email, no mobile → will be skipped by validator
        return { ...base, email: '', mobile: '' };
      }

      if (this.scenario === 'bad-status') {
        return { ...base, crm_status: 'unknown_status' };
      }

      if (this.scenario === 'bad-date') {
        return { ...base, created_at: 'not-a-date' };
      }

      return base;
    });
  }

  private buildBaseRecord(row: CsvRow): ExtractionResult {
    return {
      first_name: this.getField(row, [
        'first_name',
        'first name',
        'firstname',
        'full name',
        'name',
        'client name',
        'Full Name',
        'Name',
        'Client Name',
      ]),
      last_name: this.getField(row, [
        'last_name',
        'last name',
        'lastname',
        'surname',
      ]),
      email: this.getField(row, [
        'email',
        'email address',
        'email id',
        'emailaddress',
        'Email',
        'Email Address',
        'Email ID',
      ]),
      mobile: this.getField(row, [
        'mobile',
        'phone',
        'phone number',
        'contact',
        'Phone',
        'Phone Number',
        'Contact',
      ]),
      city: this.getField(row, [
        'city',
        'location',
        'area',
        'City',
        'Location',
        'Area',
      ]),
      state: this.getField(row, [
        'state',
        'State',
      ]),
      country: this.getField(row, [
        'country',
        'Country',
      ]),
      pincode: this.getField(row, [
        'pincode',
        'pin code',
        'zip',
        'zip code',
        'Pincode',
      ]),
      property_type: this.getField(row, [
        'property_type',
        'property type',
        'prop type',
        'property interest',
        'Property Type',
        'Property Interest',
        'property',
      ]),
      property_sub_type: this.getField(row, [
        'property_sub_type',
        'property sub type',
        'Property Sub Type',
      ]),
      budget_min: this.extractBudget(row, 'min'),
      budget_max: this.extractBudget(row, 'max'),
      lead_source: this.getField(row, [
        'lead_source',
        'lead source',
        'source',
        'Lead Source',
        'Source',
      ]),
      crm_status: this.mapStatus(
        this.getField(row, ['status', 'crm_status', 'Status', 'Crm Status']),
      ),
      created_at: this.getField(row, [
        'created_at',
        'date',
        'date added',
        'enquiry date',
        'Date',
        'Date Added',
        'Enquiry Date',
      ]),
      notes: this.getField(row, [
        'notes',
        'comment',
        'Notes',
        'Comment',
      ]),
    };
  }

  private getField(row: CsvRow, possibleKeys: string[]): string {
    for (const key of possibleKeys) {
      const val = row[key];
      if (val && val.trim().length > 0) {
        return val.trim();
      }
    }
    return '';
  }

  private extractBudget(row: CsvRow, which: 'min' | 'max'): string {
    const budgetStr = this.getField(row, [
      'budget',
      'budget range',
      'price range',
      'budget_min',
      'budget_max',
      'Budget',
      'Budget Range',
      'Price Range',
    ]);

    if (!budgetStr) return '';

    // Handle formats like "60L-80L", "80L-1.2Cr", "35L-50L", "7500000", etc.
    const cleaned = budgetStr.replace(/[₹,\s]/g, '');
    const match = cleaned.match(/^(.+?)\s*[-–to]+\s*(.+)$/);
    if (match) {
      const min = this.normalizeBudgetValue(match[1].trim());
      const max = this.normalizeBudgetValue(match[2].trim());
      return which === 'min' ? min : max;
    }

    // Single value, treat as min or budget
    return this.normalizeBudgetValue(cleaned);
  }

  private normalizeBudgetValue(val: string): string {
    val = val.toUpperCase();
    if (val.endsWith('CR') || val.endsWith('CRORE')) {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      return String(Math.round(num * 10000000));
    }
    if (val.endsWith('L') || val.endsWith('LAKH')) {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      return String(Math.round(num * 100000));
    }
    const cleaned = val.replace(/[^0-9.]/g, '');
    return cleaned || '0';
  }

  private mapStatus(status: string): string {
    const lower = status.toLowerCase().trim();
    const statusMap: Record<string, string> = {
      new: 'new',
      contacted: 'contacted',
      qualified: 'qualified',
      converted: 'converted',
      lost: 'lost',
      junk: 'junk',
      hot: 'new',
      warm: 'contacted',
      cold: 'contacted',
      closed: 'converted',
      'not interested': 'lost',
    };
    return statusMap[lower] || 'new';
  }
}
