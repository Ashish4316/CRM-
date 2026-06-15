import { Prisma } from '@prisma/client';
import { AISegmentRules } from '../validators/segment-ai.validator';

// ─────────────────────────────────────────────────────────────────────────────
// Legacy rules format (gte / lte) — kept for backward compatibility with
// manually-crafted segments created before AI generation was added.
// ─────────────────────────────────────────────────────────────────────────────
export interface LegacySegmentRules {
  city?: string | string[];
  totalSpend?: { gte?: number; lte?: number };
  orderCount?: { gte?: number; lte?: number };
  lastPurchaseDate?: { gte?: string; lte?: string }; // ISO 8601 strings
}

export type SegmentRules = LegacySegmentRules | AISegmentRules;

// ─────────────────────────────────────────────────────────────────────────────
// Operator mapping helpers
// ─────────────────────────────────────────────────────────────────────────────

type ComparisonOperator = '>' | '<' | '>=' | '<=' | '=';

/**
 * Maps an AI operator string to the corresponding Prisma filter object for
 * numeric fields.
 */
function operatorToNumericFilter(
  operator: ComparisonOperator,
  value: number
): Prisma.DecimalFilter | Prisma.IntFilter | number {
  switch (operator) {
    case '>':  return { gt: value };
    case '<':  return { lt: value };
    case '>=': return { gte: value };
    case '<=': return { lte: value };
    case '=':  return { equals: value };
  }
}

/**
 * Converts `lastOrderDays` (days-ago integer) + operator into an ISO date
 * filter window so that "> 60 days" becomes `lastOrderDate < (now - 60 days)`.
 *
 * Note the operator inversion: "last ordered > 60 days ago" means the date
 * is *before* now minus 60 days.
 */
function daysAgoToDateFilter(
  operator: ComparisonOperator,
  days: number
): Prisma.DateTimeFilter {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  // Invert the operator because older dates are *less than* the cutoff
  switch (operator) {
    case '>':  return { lt: cutoff };  // "more than N days ago" → date < cutoff
    case '<':  return { gt: cutoff };  // "less than N days ago" → date > cutoff
    case '>=': return { lte: cutoff };
    case '<=': return { gte: cutoff };
    case '=':  return { equals: cutoff };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Type guards
// ─────────────────────────────────────────────────────────────────────────────

function isAIRules(rules: SegmentRules): rules is AISegmentRules {
  const r = rules as AISegmentRules;
  return (
    (r.totalSpend !== undefined && 'operator' in r.totalSpend) ||
    (r.orderCount !== undefined && 'operator' in r.orderCount) ||
    r.lastOrderDays !== undefined
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Engine
// ─────────────────────────────────────────────────────────────────────────────

export class SegmentEngine {
  /**
   * Translates segment rules (legacy OR AI format) into a type-safe Prisma
   * `CustomerWhereInput` clause.
   *
   * Automatically detects which format is in use via the type guard above.
   */
  static buildWhereClause(accountId: string, rulesJson: any): Prisma.CustomerWhereInput {
    const where: Prisma.CustomerWhereInput = { accountId };
    const rules = rulesJson as SegmentRules;

    if (isAIRules(rules)) {
      return SegmentEngine._buildFromAIRules(where, rules as AISegmentRules);
    }
    return SegmentEngine._buildFromLegacyRules(where, rules as LegacySegmentRules);
  }

  // ─── AI format ─────────────────────────────────────────────────────────────

  private static _buildFromAIRules(
    where: Prisma.CustomerWhereInput,
    rules: AISegmentRules
  ): Prisma.CustomerWhereInput {
    if (rules.city) {
      where.city = Array.isArray(rules.city) ? { in: rules.city } : rules.city;
    }

    if (rules.totalSpend) {
      where.totalLTV = operatorToNumericFilter(
        rules.totalSpend.operator,
        rules.totalSpend.value
      ) as any;
    }

    if (rules.orderCount) {
      where.orderCount = operatorToNumericFilter(
        rules.orderCount.operator,
        rules.orderCount.value
      ) as any;
    }

    if (rules.lastOrderDays) {
      where.lastOrderDate = daysAgoToDateFilter(
        rules.lastOrderDays.operator,
        rules.lastOrderDays.value
      );
    }

    return where;
  }

  // ─── Legacy format ──────────────────────────────────────────────────────────

  private static _buildFromLegacyRules(
    where: Prisma.CustomerWhereInput,
    rules: LegacySegmentRules
  ): Prisma.CustomerWhereInput {
    if (rules.city) {
      where.city = Array.isArray(rules.city) ? { in: rules.city } : rules.city;
    }

    if (rules.totalSpend) {
      where.totalLTV = {};
      if (rules.totalSpend.gte !== undefined) (where.totalLTV as any).gte = rules.totalSpend.gte;
      if (rules.totalSpend.lte !== undefined) (where.totalLTV as any).lte = rules.totalSpend.lte;
    }

    if (rules.orderCount) {
      where.orderCount = {};
      if (rules.orderCount.gte !== undefined) (where.orderCount as any).gte = rules.orderCount.gte;
      if (rules.orderCount.lte !== undefined) (where.orderCount as any).lte = rules.orderCount.lte;
    }

    if (rules.lastPurchaseDate) {
      where.lastOrderDate = {};
      if (rules.lastPurchaseDate.gte !== undefined)
        (where.lastOrderDate as any).gte = new Date(rules.lastPurchaseDate.gte);
      if (rules.lastPurchaseDate.lte !== undefined)
        (where.lastOrderDate as any).lte = new Date(rules.lastPurchaseDate.lte);
    }

    return where;
  }
}
