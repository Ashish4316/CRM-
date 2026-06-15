# @xeno/frontend

Next.js 15 dashboard and marketing UI for the Xeno CRM.

## Tech Stack

- **Framework:** Next.js 15 (App Router, Server Components)
- **Styling:** Tailwind CSS
- **Language:** TypeScript 5.4 (strict mode)
- **Shared packages:** `@xeno/types`, `@xeno/utils`

## Development

```bash
# From the monorepo root
pnpm dev

# Or scoped to this app only
pnpm --filter @xeno/frontend dev
```

## Build

```bash
pnpm --filter @xeno/frontend build
```

## Architecture Notes

- **Server Components** fetch data co-located with rendering.
- **Client Components** handle interactivity (charts, forms, real-time streams).
- **API Proxy** in `next.config.ts` routes `/api/v1/*` to the CRM service in development.
- **Standalone Output** generates a `.next/standalone` directory for Docker deployment.
