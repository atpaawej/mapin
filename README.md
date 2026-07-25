# MapIn — AI-Powered CSV Importer for GrowEasy

MapIn is a web application that lets users upload any CSV file, preview its contents, and use AI to intelligently extract and map fields into GrowEasy CRM format.

## Tech Stack

- **Frontend**: Next.js 16 with App Router + Tailwind CSS (Cohere design system)
- **Backend**: Express 5 + TypeScript (strict mode)
- **AI**: Pluggable provider interface (default: local OpenAI-compatible gateway)
- **CSV Parsing**: PapaParse (auto-delimiter, forgiving parsing)
- **Testing**: Vitest + Supertest

## Architecture

```
client/          ← Next.js frontend
server/
  src/
    domain/      ← AiProvider, CsvParser interfaces, typed errors
    application/ ← Importer orchestrator, Validator
    infrastructure/ ← PapaparseAdapter, LocalGatewayProvider, OpenAIProvider, PromptBuilder
    api/         ← Express routes, error handler, container
  samples/       ← Sample CSV files for testing
  tests/         ← E2E and unit tests
  benchmarks/    ← Accuracy measurement system
shared/          ← Shared TypeScript types (CrmRecord, CsvRow, etc.)
```

### Layered Architecture

Dependencies point inward — no layer depends on an outer layer:

```
Domain → Infrastructure → Application → API
```

## Getting Started

### Prerequisites

- Node.js 22+
- npm 12+

### Installation

```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### Running the Server

```bash
cd server
npm run dev
```

Server starts on http://localhost:3001.

### Running the Client

```bash
cd client
npm run dev
```

Client starts on http://localhost:3000.

### Running Tests

```bash
cd server
npm test
```

### Running the Benchmark

```bash
cd server
npm run benchmark
```

## API

### `POST /api/import`

Accepts a CSV file as `multipart/form-data` with field name `file`.

**Response:**
```json
{
  "imported": [
    {
      "first_name": "John",
      "last_name": "Doe",
      "email": "john@email.com",
      "mobile": "1234567890",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "",
      "pincode": "",
      "property_type": "Apartment",
      "property_sub_type": "2BHK",
      "budget_min": "7500000",
      "budget_max": "",
      "lead_source": "Facebook",
      "crm_status": "new",
      "created_at": "2026-06-15T00:00:00.000Z",
      "notes": "Interested in 2BHK"
    }
  ],
  "skipped": [
    {
      "row": 3,
      "reason": "crm_status \"unknown\" is not in allowed list: new, contacted, qualified, converted, lost, junk",
      "data": { ... }
    }
  ],
  "summary": {
    "total": 10,
    "imported": 9,
    "skipped": 1
  }
}
```

## Configuration

| Environment Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Server port |
| `AI_PROVIDER` | `local-gateway` | AI provider type |
| `AI_API_KEY` | `sk-accc8c6b3c2bd5f3-j2vvlb-94b6dda2` | AI provider API key |
| `AI_MODEL` | `17wtf/posiden/deepseek-v4-flash` | AI model to use |
| `AI_BASE_URL` | `http://localhost:20128/v1` | AI provider base URL |

## Swapping AI Providers

Create a new class that implements the `AiProvider` interface:

```typescript
import type { CsvRow, ExtractionResult } from '@mapin/shared';

export class MyCustomProvider implements AiProvider {
  async extract(records: CsvRow[]): Promise<ExtractionResult[]> {
    // Your custom extraction logic
  }
}
```

Then wire it in `server/src/api/container.ts`.

## Sample CSV Files

Located in `server/samples/`:

- `facebook-leads.csv` — Export format from Facebook Leads
- `google-ads.csv` — Export format from Google Ads
- `mixed-headers.csv` — CSV with semicolons and different column names
- `messy-data.csv` — Data with messy formatting (extra spaces, missing fields)
- `invalid-records.csv` — Records designed to trigger validation errors

## Project Status

Position being applied for: **Software Developer Intern**.
Submission deadline: 12 July 2026.
Submit to: varun@groweasy.ai with hosted URL + GitHub repo.
