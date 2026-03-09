# Asset Manager

Conversational portfolio intelligence from your uploaded holdings.

Asset Manager is a production-oriented Next.js app that ingests investing-app screenshots, extracts holdings with OpenAI multimodal models, consolidates duplicates/conflicts, asks clarifying questions, generates portfolio analysis, visualizes risk/allocation, and exports a polished PDF report.

## Tech Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- OpenAI API (`responses.create`) for multimodal extraction + conversational analysis
- Zod for structured validation
- Recharts for interactive visualizations
- `@react-pdf/renderer` for server-side PDF generation
- In-memory session state for conversational continuity

## Core Features

- Chat-first UX for portfolio analysis
- Multi-image upload + drag-and-drop
- Structured screenshot extraction pipeline
- Deduplication and conflict-resolution audit trail
- Clarification questions when confidence is low or overlap is ambiguous
- Consolidated normalized portfolio JSON model
- Allocation/risk charts from deduplicated data
- Professional PDF export generated from live session analysis
- Demo mode (works without API keys)
- Basic IP rate limiting and strict file validation

## Architecture

### Frontend

- `src/components/chat-app.tsx`: chat interface, upload handling, session interaction, PDF trigger
- `src/components/portfolio-charts.tsx`: allocation + concentration visualizations

### Backend

- `src/app/api/chat/route.ts`
  - validates files/sizes/types
  - runs extraction per image
  - updates session state
  - dedupes/normalizes holdings
  - generates analysis + assistant response
- `src/app/api/demo/route.ts`: seeds deterministic demo portfolio
- `src/app/api/report/route.ts`: generates downloadable PDF report

### Domain Pipeline

- `src/lib/ai/extraction.ts`: OpenAI multimodal extraction + schema-safe parsing
- `src/lib/portfolio.ts`: normalization, dedupe, conflict handling, confidence scoring, analysis synthesis
- `src/lib/market-data.ts`: pluggable market-data provider abstraction (`demo` fallback)
- `src/lib/pdf/*`: report composition/rendering

## Data Models

- Raw extraction: per-screenshot holdings + quality flags
- Normalized portfolio: deduplicated holdings, merge audit, unresolved conflicts, clarification questions
- Analysis payload: summary, risk sections, allocations, top holdings, risk gauges, follow-up questions

## Security and Privacy

- Image-only uploads enforced
- 8 MB per-file limit, max 10 files/request
- Server-side processing only
- API keys never exposed client-side
- No persistent screenshot storage
- Safe error messages and basic per-IP rate limiting

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env.local
```

3. Start dev server:

```bash
npm run dev
```

4. Open:

- Local: [http://localhost:3000](http://localhost:3000)
- Base-path behavior: [http://localhost:3000/asset-manager](http://localhost:3000/asset-manager)

## Required Environment Variables

- `OPENAI_API_KEY`
- `NEXT_PUBLIC_BASE_PATH` (set to `/asset-manager` for your deployment target)

## Optional Variables

- `OPENAI_VISION_MODEL`
- `OPENAI_REASONING_MODEL`
- `MARKET_DATA_PROVIDER` (`demo` by default)
- `MARKET_DATA_API_KEY`
- `NEXT_PUBLIC_APP_URL`

## Deployment Notes

This app is configured with:

- `basePath = /asset-manager`
- `assetPrefix = /asset-manager/`

So all routes and assets resolve under `https://eeshansharma.space/asset-manager`.

## Limitations

- Session persistence is in-memory (single runtime instance)
- Live market provider is a pluggable placeholder until a real API is wired
- OCR fidelity depends on screenshot quality and completeness
- Output is educational analysis, not regulated personalized investment advice

## Suggested Next Improvements

- Persistent storage (Redis/Postgres) for session durability
- Background jobs for long-running extraction/reporting
- Real market provider integration (quotes, sectors, benchmarks)
- Auth and encrypted-at-rest screenshot storage (if retention becomes required)
