# Hooks

Custom React hooks for the Xeno CRM frontend.

## Conventions

- All hooks are prefixed with `use`.
- Data-fetching hooks use Server Actions where possible.
- Real-time hooks use SSE (Server-Sent Events) for campaign tracking.

## Planned Hooks

| Hook | Purpose |
|---|---|
| `useCampaignEvents` | SSE subscription for live campaign event stream |
| `useSegmentCount` | Fetch and cache estimated segment size |
| `useAuth` | Session management and RBAC checks |
| `useToast` | Toast notification system |
