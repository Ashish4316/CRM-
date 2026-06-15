# @xeno/types

Shared TypeScript type definitions for the Xeno CRM monorepo.

## Purpose

This package contains domain models, API contracts, and job payloads used across all apps and packages. It has **zero runtime dependencies** and is compiled to both CommonJS and ESM.

## Usage

```typescript
import { Customer, Campaign, CampaignStatus } from '@xeno/types';
import type { ApiResponse, PaginationMeta } from '@xeno/types';
```

## Adding New Types

1. Add the type to `src/index.ts`.
2. Export it from the package index.
3. Run `pnpm build` to regenerate `dist/`.
4. Import in downstream apps via `import { ... } from '@xeno/types'`.

## Build

```bash
pnpm build    # One-shot build
pnpm dev      # Watch mode
```
