/**
 * Benchmark system for measuring AI extraction accuracy.
 *
 * Reads ground-truth cases (CSV + expected CRM data),
 * runs through the pipeline, scores accuracy field-by-field.
 */

import fs from 'fs';
import path from 'path';
import type { CrmRecord } from '../../shared/index.js';
import { PapaparseAdapter, LocalGatewayProvider } from '../src/infrastructure';
import { Importer } from '../src/application';

interface BenchmarkCase {
  name: string;
  csvPath: string;
  expectedRecords: Partial<CrmRecord>[];
}

interface FieldScore {
  field: string;
  correct: number;
  total: number;
  accuracy: number;
}

interface BenchmarkResult {
  case: string;
  totalRows: number;
  fieldScores: FieldScore[];
  overallAccuracy: number;
  skippedRows: number;
  errors: string[];
}

const BENCHMARK_CASES: BenchmarkCase[] = [
  {
    name: 'facebook-leads',
    csvPath: path.resolve(__dirname, '..', 'samples', 'facebook-leads.csv'),
    expectedRecords: [
      {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@email.com',
        mobile: '1234567890',
        city: 'Mumbai',
        crm_status: 'new',
      },
      {
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane.smith@email.com',
        mobile: '9876543210',
        city: 'Pune',
        crm_status: 'contacted',
      },
      {
        first_name: 'Raj',
        last_name: 'Patel',
        email: 'raj.patel@email.com',
        mobile: '5551234567',
        city: 'Ahmedabad',
        crm_status: 'qualified',
      },
      {
        first_name: 'Priya',
        last_name: 'Sharma',
        email: 'priya.sharma@email.com',
        mobile: '7778889990',
        city: 'Bangalore',
        crm_status: 'new',
      },
      {
        first_name: 'Amit',
        last_name: 'Kumar',
        email: 'amit.kumar@email.com',
        mobile: '4445556660',
        city: 'Delhi',
        crm_status: 'contacted',
      },
    ],
  },
  {
    name: 'google-ads',
    csvPath: path.resolve(__dirname, '..', 'samples', 'google-ads.csv'),
    expectedRecords: [
      {
        first_name: 'Sunil',
        last_name: 'Verma',
        email: 'sunil.verma@email.com',
        mobile: '9988776655',
        city: 'Chennai',
        crm_status: 'new',
      },
      {
        first_name: 'Anita',
        last_name: 'Desai',
        email: 'anita.desai@email.com',
        mobile: '8877665544',
        city: 'Hyderabad',
        crm_status: 'contacted',
      },
      {
        first_name: 'Vikram',
        last_name: 'Singh',
        email: 'vikram.singh@email.com',
        mobile: '7766554433',
        city: 'Jaipur',
        crm_status: 'qualified',
      },
      {
        first_name: 'Neha',
        last_name: 'Gupta',
        email: 'neha.gupta@email.com',
        mobile: '6655443322',
        city: 'Kolkata',
        crm_status: 'new',
      },
      {
        first_name: 'Rahul',
        last_name: 'Mehta',
        email: 'rahul.mehta@email.com',
        mobile: '5544332211',
        city: 'Surat',
        crm_status: 'contacted',
      },
    ],
  },
];

function calculateFieldScore(
  actual: CrmRecord[],
  expected: Partial<CrmRecord>[],
  field: string,
): FieldScore {
  let correct = 0;
  const total = Math.min(actual.length, expected.length);

  for (let i = 0; i < total; i++) {
    const a = ((actual[i] as unknown as Record<string, string>)[field]?.toLowerCase().trim() ?? '');
    const e = ((expected[i] as unknown as Record<string, string>)[field]?.toLowerCase().trim() ?? '');
    if (a === e || (!a && !e)) {
      correct++;
    }
  }

  return {
    field,
    correct,
    total,
    accuracy: total > 0 ? correct / total : 0,
  };
}

async function runBenchmarkCase(benchCase: BenchmarkCase): Promise<BenchmarkResult> {
  const result: BenchmarkResult = {
    case: benchCase.name,
    totalRows: benchCase.expectedRecords.length,
    fieldScores: [],
    overallAccuracy: 0,
    skippedRows: 0,
    errors: [],
  };

  let importer: Importer;
  try {
    const parser = new PapaparseAdapter();
    const aiProvider = new LocalGatewayProvider();
    importer = new Importer(parser, aiProvider);
  } catch (err) {
    result.errors.push(`Setup failed: ${err instanceof Error ? err.message : String(err)}`);
    return result;
  }

  let csvContent: string;
  try {
    csvContent = fs.readFileSync(benchCase.csvPath, 'utf-8');
  } catch (err) {
    result.errors.push(`Failed to read CSV: ${err instanceof Error ? err.message : String(err)}`);
    return result;
  }

  let importResult;
  try {
    importResult = await importer.import(csvContent);
  } catch (err) {
    result.errors.push(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    return result;
  }

  result.skippedRows = importResult.skipped.length;

  const FIELDS_TO_SCORE: (keyof CrmRecord)[] = [
    'first_name',
    'last_name',
    'email',
    'mobile',
    'city',
    'crm_status',
  ];

  for (const field of FIELDS_TO_SCORE) {
    const score = calculateFieldScore(
      importResult.imported,
      benchCase.expectedRecords,
      field,
    );
    result.fieldScores.push(score);
  }

  const totalCorrect = result.fieldScores.reduce((sum, s) => sum + s.correct, 0);
  const totalFields = result.fieldScores.reduce((sum, s) => sum + s.total, 0);
  result.overallAccuracy = totalFields > 0 ? totalCorrect / totalFields : 0;

  return result;
}

function printReport(results: BenchmarkResult[]): void {
  console.log('\n========================================');
  console.log('  MapIn Benchmark Report');
  console.log('========================================\n');

  let grandTotalCorrect = 0;
  let grandTotalFields = 0;

  for (const result of results) {
    console.log(`Case: ${result.case}`);
    console.log(`Rows: ${result.totalRows} | Skipped: ${result.skippedRows}`);
    console.log('-'.repeat(50));

    if (result.errors.length > 0) {
      console.log('  ERRORS:');
      for (const err of result.errors) {
        console.log(`    ❌ ${err}`);
      }
      console.log();
      continue;
    }

    for (const score of result.fieldScores) {
      const icon = score.accuracy >= 0.9 ? '✅' : score.accuracy >= 0.7 ? '⚠️' : '❌';
      console.log(
        `  ${icon} ${score.field.padEnd(15)} ${score.correct}/${score.total} (${(score.accuracy * 100).toFixed(0)}%)`,
      );
      grandTotalCorrect += score.correct;
      grandTotalFields += score.total;
    }

    console.log(
      `  Overall: ${(result.overallAccuracy * 100).toFixed(1)}% accuracy`,
    );
    console.log();
  }

  console.log('========================================');
  console.log(
    `Grand Total: ${grandTotalCorrect}/${grandTotalFields} fields correct (${grandTotalFields > 0 ? ((grandTotalCorrect / grandTotalFields) * 100).toFixed(1) : 0}%)`,
  );
  console.log('========================================\n');
}

async function main(): Promise<void> {
  console.log('Starting benchmark...');
  const results: BenchmarkResult[] = [];

  for (const benchCase of BENCHMARK_CASES) {
    console.log(`Running: ${benchCase.name}...`);
    const result = await runBenchmarkCase(benchCase);
    results.push(result);
  }

  printReport(results);

  // Exit with non-zero if any case had errors or low accuracy
  const hasFailures = results.some(
    (r) => r.errors.length > 0 || r.overallAccuracy < 0.5,
  );
  process.exit(hasFailures ? 1 : 0);
}

main().catch((err) => {
  console.error('Benchmark crashed:', err);
  process.exit(1);
});
