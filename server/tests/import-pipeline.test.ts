import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createContainer } from '../src/api';
import { PapaparseAdapter } from '../src/infrastructure';
import { CsvParseError } from '../src/domain';
import { MockAiProvider } from './mock-ai-provider';
import path from 'path';
import fs from 'fs';

const SAMPLE_DIR = path.resolve(__dirname, '..', 'samples');

describe('Full import pipeline (with mock AI)', () => {
  it('should process valid CSV and return import result', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('imported');
    expect(res.body).toHaveProperty('skipped');
    expect(res.body).toHaveProperty('summary');
    expect(res.body.summary.total).toBe(5);
    expect(res.body.summary.imported + res.body.summary.skipped).toBe(res.body.summary.total);
  });

  it('should return all records imported when all valid', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    expect(res.body.summary.imported).toBe(5);
    expect(res.body.summary.skipped).toBe(0);
  });

  it('should move records without email AND mobile to skipped', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('some-skipped') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    expect(res.body.summary.skipped).toBeGreaterThan(0);
    for (const skipped of res.body.skipped) {
      expect(skipped.reason).toContain('email nor mobile');
    }
  });

  it('should move records with bad crm_status to skipped', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('bad-status') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    expect(res.body.summary.skipped).toBeGreaterThan(0);
    for (const skipped of res.body.skipped) {
      expect(skipped.reason).toContain('crm_status');
    }
  });

  it('should move records with bad date to skipped', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('bad-date') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    expect(res.body.summary.skipped).toBeGreaterThan(0);
    for (const skipped of res.body.skipped) {
      expect(skipped.reason).toContain('not a parseable date');
    }
  });

  it('should validate crm_status values are from allowed list', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    const ALLOWED = ['new', 'contacted', 'qualified', 'converted', 'lost', 'junk'];
    for (const record of res.body.imported) {
      expect(ALLOWED).toContain(record.crm_status);
    }
  });

  it('should validate created_at is parseable as a date', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    for (const record of res.body.imported) {
      const parsed = new Date(record.created_at);
      expect(isNaN(parsed.getTime())).toBe(false);
    }
  });

  it('should include row-level details in skipped records', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('some-skipped') });
    const csvPath = path.join(SAMPLE_DIR, 'facebook-leads.csv');

    const res = await request(app)
      .post('/api/import')
      .attach('file', csvPath);

    expect(res.status).toBe(200);
    expect(res.body.skipped.length).toBeGreaterThan(0);
    for (const skipped of res.body.skipped) {
      expect(skipped).toHaveProperty('row');
      expect(skipped).toHaveProperty('reason');
      expect(skipped).toHaveProperty('data');
    }
  });
});

describe('API error handling', () => {
  it('should return 400 when no file is uploaded', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });

    const res = await request(app).post('/api/import');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(res.body.code).toBe('CSV_PARSE_ERROR');
  });

  it('should return 400 when a non-CSV file is uploaded', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });
    const tmpPath = path.join(__dirname, 'temp-test.txt');
    fs.writeFileSync(tmpPath, 'hello world');

    const res = await request(app)
      .post('/api/import')
      .attach('file', tmpPath);

    expect(res.status).toBe(400);

    fs.unlinkSync(tmpPath);
  });

  it('should return 400 for empty CSV', async () => {
    const app = createContainer({ aiProvider: new MockAiProvider('all-valid') });
    const tmpPath = path.join(__dirname, 'empty.csv');
    fs.writeFileSync(tmpPath, '');

    const res = await request(app)
      .post('/api/import')
      .attach('file', tmpPath);

    expect(res.status).toBe(400);

    fs.unlinkSync(tmpPath);
  });
});

describe('PapaparseAdapter unit', () => {
  it('should throw on empty content', () => {
    const parser = new PapaparseAdapter();
    expect(() => parser.parse('')).toThrow(CsvParseError);
    expect(() => parser.parse('   ')).toThrow(CsvParseError);
  });

  it('should throw on no data rows', () => {
    const parser = new PapaparseAdapter();
    expect(() => parser.parse('header1,header2\n')).toThrow(CsvParseError);
  });

  it('should parse valid CSV with BOM', () => {
    const parser = new PapaparseAdapter();
    const bom = '﻿';
    const csv = `${bom}name,age\nJohn,30\nJane,25`;
    const rows = parser.parse(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe('John');
  });

  it('should parse semicolon-delimited CSV', () => {
    const parser = new PapaparseAdapter();
    const csv = 'name;age;city\nJohn;30;Mumbai\nJane;25;Pune';
    const rows = parser.parse(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].city).toBe('Mumbai');
  });

  it('should handle messy quoting', () => {
    const parser = new PapaparseAdapter();
    const csv = 'name,note\nJohn,"has a, comma"\nJane,"says ""hi"""';
    const rows = parser.parse(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].note).toBe('has a, comma');
    expect(rows[1].note).toBe('says "hi"');
  });
});
