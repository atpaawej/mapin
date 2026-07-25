# MapIn — AI-Powered CSV Importer for GrowEasy

## Problem Statement

GrowEasy CRM receives lead data from many sources — Facebook Lead Exports, Google Ads exports, Excel sheets, real estate CRM exports, sales reports, marketing agency CSVs, and manually created spreadsheets. Each source uses different column names, layouts, and structures. Manually mapping and importing these varied CSV formats into GrowEasy's CRM is error-prone and time-consuming.

An automated solution is needed that can accept any valid CSV format, intelligently map its fields to GrowEasy's CRM schema using AI, and produce structured, validated CRM records.

## Solution

MapIn is a web application that lets users upload any CSV file, preview its contents, and use AI to intelligently extract and map fields into GrowEasy CRM format. The app follows a four-step flow: Upload CSV → Preview Rows → Confirm Import → Display AI-Extracted Results. The entire pipeline is stateless, with a clean layered architecture where core components (AI provider, CSV parser) are pluggable via interfaces.

## User Stories

1. As a user, I want to upload a CSV file via drag-and-drop or file picker, so that I can start the import process easily.
2. As a user, I want to see a preview of the CSV rows before any AI processing, so that I can verify the data was uploaded correctly.
3. As a user, I want the preview table to support horizontal scrolling, vertical scrolling, and sticky headers, so that I can navigate large CSVs comfortably.
4. As a user, I want the preview table to be responsive on mobile and desktop, so that I can use the app from any device.
5. As a user, I want to click a "Confirm Import" button after previewing, so that I explicitly trigger the AI extraction (not automatically on upload).
6. As a user, I want to see a progress indicator while the AI is processing my CSV, so that I know the system is working.
7. As a user, I want the system to handle messy CSV formats (different delimiters, weird quoting, BOM markers), so that I can upload files from any source.
8. As a user, I want the AI to handle CSV files with completely different column names and automatically map them to CRM fields, so that I don't need to manually define mappings.
9. As a user, I want the system to validate AI-extracted records against allowed CRM status values, so that only valid data reaches the CRM.
10. As a user, I want to see a results table showing successfully imported records, so that I can review what was extracted.
11. As a user, I want to see which records were skipped and why, so that I can fix the source data if needed.
12. As a user, I want to see summary counts (total, imported, skipped) after processing, so that I understand the result at a glance.
13. As a developer, I want the AI provider to be swappable via a single interface, so that I can switch between local and hosted LLMs without changing business logic.
14. As a developer, I want the CSV parser to be swappable via a single interface, so that I can change parsing strategies without touching the importer.
15. As a developer, I want typed errors at every layer (parse, extract, validate, API), so that I can handle failures precisely.
16. As a developer, I want a global Express error handler, so that unhandled errors never crash the process or leak internals.
17. As a developer, I want E2E tests that send real CSVs through the real AI pipeline, so that I can verify the system works end-to-end.
18. As a developer, I want a benchmark system that compares AI output against ground-truth data, so that I can measure and improve extraction accuracy.

## Implementation Decisions

### Architecture

- **Folder Structure**: `client/` (Next.js frontend) + `server/` (Express backend) + `shared/` (shared TypeScript types).
- **Layered Architecture**: Dependencies point inward — Domain → Infrastructure → Application → API. No layer depends on an outer layer.
- **OCP**: Add behaviour by creating new files, never by modifying existing ones. A new CSV format = new benchmark case, not a modified extractor.

### Domain Layer

- **`AiProvider` interface**: `extract(records: CsvRow[]): Promise<ExtractionResult[]>`. All AI providers implement this.
- **`CsvParser` interface**: `parse(content: string): CsvRow[]`. All parsers implement this.
- **Typed Errors**: `CsvParseError`, `AiExtractionError`, `ValidationError`. Each extends `Error` with context-appropriate fields.
- **CRM Types**: Shared TypeScript types for `CrmRecord`, `CsvRow`, `ImportResult`, `ExtractionResult`, `SkippedRecord`.

### Infrastructure Layer

- **LocalGatewayProvider**: Implements `AiProvider`. Connects to local OpenAI-compatible gateway (`http://localhost:20128/v1`, model `17wtf/posiden/deepseek-v4-flash`). Default for development.
- **OpenAIProvider**: Implements `AiProvider`. For future use with hosted OpenAI/Gemini/Claude.
- **PapaparseAdapter**: Implements `CsvParser`. Uses `papaparse` with auto-delimiter detection and forgiving parsing.
- **PromptBuilder**: Constructs the AI prompt with CRM schema, allowed values, field rules, and example outputs.

### Application Layer

- **Importer**: Orchestrator. Accepts raw CSV text → calls parser → splits into batches (25-50 rows) → sends batches to AI (3-5 concurrent) → collects results → calls validator → returns `ImportResult`.
- **Validator**: Post-AI validation. Checks `crm_status` is in allowed list, `created_at` is date-parseable, records without email AND mobile are moved to skipped. Returns `{ imported: CrmRecord[], skipped: SkippedRecord[] }`.

### API Layer

- **`POST /api/import`**: Accepts `multipart/form-data` with a CSV file. Returns `{ imported, skipped, summary }`.
- **Global Error Handler**: Express middleware registered last. Maps typed errors to HTTP status codes (400 for parse errors, 502 for AI errors, 500 for unknown). Never leaks stack traces.
- **Container/Factory**: Wires implementations to interfaces. `createContainer()` returns the configured app with all dependencies injected.

### AI Prompt Strategy

- **One-phase extraction**: Send raw CSV rows + target CRM schema + all rules (allowed statuses, date format, multi-email handling, skip rules) to the AI in a single call per batch. No separate column-mapping step.
- **Post-AI validation**: Server-side pass that validates every returned record independently of the AI, catching any violations.

### Frontend

- **Next.js 16 with App Router**.
- **Cohere design system** via Tailwind CSS (pill-shaped buttons, white canvas, coral accents, green/black accents, rounded cards at 8px and 22px, monospaced-display feel).
- **Four-step flow**: Upload → Preview (client-side parsed via papaparse) → Confirm → Results.
- **Single-page design**: All four steps in one view, transitioning between states. No multi-page navigation.
- **Error display**: Cohere-styled error banners for upload failures, API errors, and validation issues.

### Error Handling

- Every layer has typed errors.
- Errors propagate up; no silent swallows.
- `CsvParseError` → 400.
- `AiExtractionError` → 502 (with retry hint).
- `ValidationError` → handled inside the importer (records move to skipped, not thrown).
- Unknown errors → 500 with generic message.

## Testing Decisions

- **A good test** tests external behaviour, not implementation details. Tests should pass after refactoring if the external contract is unchanged.
- **E2E tests** (Vitest + supertest): Send real CSV files through the full Express pipeline → real AI calls → validate the returned `ImportResult`. No mocking of the AI.
- **Test files**: Sample CSV files in `server/samples/` — facebook-leads.csv, google-ads.csv, mixed-headers.csv, messy-data.csv, invalid-records.csv.
- **No frontend component tests** — the frontend is thin (UI over an API). Quality is ensured by the E2E backend tests.
- **Benchmark system**: Separate from tests. Reads ground-truth cases (CSV + expected CRM output), runs through the pipeline, scores accuracy field-by-field, produces a report.

### Tested Modules

| Module | Type | What it tests |
|---|---|---|
| Full import pipeline | E2E | Send CSV → receive valid CRM records |
| Skip logic | E2E | Rows without email + phone appear in `skipped` |
| Invalid statuses | E2E | `crm_status` always from allowed list |
| Date parseability | E2E | `created_at` passes `new Date()` |
| Batch processing | E2E | Large CSVs (>50 rows) split and processed correctly |

## Out of Scope

- User authentication / login system
- Database persistence of imported records
- Multi-user support
- Real-time collaboration
- Webhook/API integrations with external CRMs
- Editing AI-extracted records before finalizing
- CSV export of results
- Scheduled/recurring imports
- CI/CD pipeline configuration
- Deployment until a hosted AI provider is configured

## Further Notes

- The AI gateway runs locally at `http://localhost:20128/v1` using model `17wtf/posiden/deepseek-v4-flash` with API key `sk-accc8c6b3c2bd5f3-j2vvlb-94b6dda2`.
- When a hosted AI provider is chosen, a new `AiProvider` implementation will be created and switched via environment variable — no business logic changes needed.
- The `CODING_STANDARDS.md` at the project root governs all code quality rules.
- Position being applied for: **Software Developer Intern**.
- Submission deadline: 12 July 2026. Submit to varun@groweasy.ai with hosted URL + GitHub repo.
