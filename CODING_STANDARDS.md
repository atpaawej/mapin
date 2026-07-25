# Coding Standards

## Non-Negotiable Architecture Decisions

1. **OCP** — Add behaviour by creating new files, never by adding branches to existing code. A new CSV format = new benchmark case, not a modified extractor.
2. **CQS** — Commands return `void`, queries return data. Never both. POST = command, GET = query.
3. **Fail Fast** — Validate at every boundary. Malformed CSV → throw. AI returns garbage → catch and report. No silent nulls, no empty catches.
4. **Explicit Contracts** — Every public API has strict TypeScript types. No `any`, no `Record<string, any>` leakage across module boundaries.
5. **SRP** — One concern per module. Parser parses. Extractor extracts. Validator validates. Router wires them.

## Naming Conventions

| Category | Convention | Examples |
|---|---|---|
| Files | `kebab-case` | `csv-parser.ts`, `upload-zone.tsx` |
| Variables | `camelCase` | `csvRecords`, `extractedFields` |
| Functions | `camelCase` | `parseCsv()`, `extractRecords()` |
| Types / Interfaces | `PascalCase` | `CrmRecord`, `ImportResult` |
| Constants | `UPPER_SNAKE_CASE` | `ALLOWED_STATUSES`, `MAX_BATCH_SIZE` |
| React Components | `PascalCase` | `UploadZone.tsx`, `PreviewTable.tsx` |

✅ **GOOD:** `parseCsv(content): CsvRow[]`
❌ **BAD:** `Parse_CSV(content): csv_row[]`

## Code Style & Formatting

- **Formatter:** Prettier (single quotes, trailing commas, 100-char width)
- **Linter:** ESLint + `@typescript-eslint` (strict, `no-explicit-any`: warn, `no-unused-vars`: error)
- **Semicolons:** Required
- **Quotes:** Single

✅ **GOOD:**
```typescript
import { parseCsv } from './csv-parser';
export async function extractRecords(rows: CsvRow[]): Promise<CrmRecord[]> {
```

❌ **BAD:**
```typescript
import {parseCsv} from "./csv-parser"
export async function extractRecords(rows: CsvRow[]): Promise<CrmRecord[]>
{
```

## Module Boundaries

- **One public API per module** — Each module has a clear public face; everything else is internal.
- **No circular dependencies** between modules.
- **Dependencies point inward** — Routes → Services → AI/Parsing layer. Never the reverse.

✅ **GOOD:** `importRouter` calls `csvParser` and `aiExtractor`. Neither knows about the router.
❌ **BAD:** `csvParser` imports `importRouter` for some "reporting" helper.

## Error Handling

- **Fail Fast** — Validate inputs at every boundary. Throw on invalid state.
- **Never** catch and silently swallow. If you catch, you handle or re-throw with context.
- **Use typed errors** — `CsvParseError`, `AiExtractionError`, `ValidationError` extend `Error`.
- **API errors** — Always return structured JSON: `{ error: string, details?: unknown }`.

✅ **GOOD:**
```typescript
if (!csvContent.trim()) throw new CsvParseError('CSV file is empty');
```

❌ **BAD:**
```typescript
try { parseCsv(file); } catch (e) { /* ignore */ }
```

## Testing Standards

- **Framework:** Vitest
- **Naming:** `*.test.ts` co-located next to the module under test
- **Levels:**
  - **Unit:** Parser logic, validator rules, AI prompt construction
  - **E2E:** Full pipeline with real AI calls — send CSV, validate CRM output
- **Deterministic** — No shared state between tests.

✅ **GOOD:** E2E test sends a real CSV, gets back CRM records, asserts field correctness.
❌ **BAD:** Mocking the AI call in a test that claims to validate AI extraction quality.

## Type Discipline

- **Strict mode** — `strict: true` in `tsconfig.json`. Full strictness everywhere.
- **No `any`** — Use `unknown` and narrow with type guards when the shape is uncertain.
- **No type assertions** (`as`) — Use proper type narrowing or Zod/schema validation at boundaries.

✅ **GOOD:** `const records: unknown = JSON.parse(json); const validated = crmRecordSchema.parse(records);`
❌ **BAD:** `const records = JSON.parse(json) as CrmRecord[];`

## Documentation Requirements

- **README** — Setup instructions, tech stack, architecture overview, benchmark results
- **JSDoc on public APIs** — Every exported function gets a `/** ... */` block describing params, return, and thrown errors
- **No inline comments for "what"** — Code should be self-documenting. Comments explain "why."

✅ **GOOD:**
```typescript
/** Parses raw CSV text into structured rows. Throws CsvParseError on invalid input. */
export function parseCsv(content: string): CsvRow[]
```

❌ **BAD:**
```typescript
// This function parses CSV
export function parseCsv(content: string) { ... }
```

## Git & Commit Conventions

- **Format:** `type(scope): description` — e.g. `feat(server): add CSV batch extraction`, `test(benchmark): add facebook leads test case`
- **Types:** `feat`, `fix`, `test`, `refactor`, `docs`, `chore`
- **Branch naming:** `feature/<short-desciption>` — e.g. `feature/ai-extractor`, `feature/csv-upload`

## Boundary System

| Always Do | Ask First | Never Do |
|---|---|---|
| Validate inputs at every module boundary | Adding a new dependency | Use `any` anywhere |
| Type every public API signature | Changing the AI prompt strategy | Catch and silently swallow errors |
| Write E2E tests for new CSV formats | Adding a new architectural layer | Import across layer boundaries (upside-down) |
| Run linter + typecheck before committing | | Modify a core module to support one new format (OCP violation) |

## Verification

Before marking work complete, run:

```bash
cd server && npm run typecheck && npm run lint && npm run test
cd client && npm run typecheck && npm run lint
```

If any step fails, investigate and fix before proceeding.
