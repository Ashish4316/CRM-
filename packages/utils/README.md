# @xeno/utils

Shared utility functions for the Xeno CRM monorepo.

## Purpose

This package contains pure functions and helpers used across all apps:

- **Cryptography:** `sha256`, `sha256Sync`
- **Phone normalization:** `normalizePhone` (E.164)
- **Money:** `formatCurrency`, `moneyEquals`
- **Validation:** `isValidEmail`, `isNonEmptyString`
- **API helpers:** `ok`, `err` — standardized response envelopes
- **Retry logic:** `exponentialBackoff` with jitter
- **Date/time:** `startOfDay`, `endOfDay`, `formatInTimezone`
- **String:** `truncate`, `randomToken`

## Usage

```typescript
import { sha256, normalizePhone, ok, err } from '@xeno/utils';
```

## Testing

```bash
pnpm test        # Run once
pnpm test:watch  # Watch mode
```

All utilities should have corresponding unit tests in `src/__tests__/`.
