# Components

React components for the Xeno CRM dashboard.

## Conventions

- Each component lives in its own directory: `ComponentName/index.tsx`
- Server Components are the default. Use `'use client'` only for interactivity.
- Shared UI primitives (Button, Input, Card) go in `ui/`.
- Feature-specific components go in `features/`.

## Directory Structure

```
components/
  ui/           # Shared primitives (Button, Input, Card, Modal, Table)
  features/     # Domain-specific components
    customers/  # CustomerList, CustomerCard, CustomerForm
    campaigns/  # CampaignList, CampaignWizard, CampaignStats
    analytics/  # ChartCard, MetricBadge, TimeRangePicker
  layouts/      # Sidebar, TopBar, PageShell
```
