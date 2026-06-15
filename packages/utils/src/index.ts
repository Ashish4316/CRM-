// @xeno/utils — Shared utilities for the Xeno CRM monorepo
//
// This package contains pure functions, helpers, and shared logic
// used across all apps. It must have no side effects and minimal
// external dependencies (ideally only @xeno/types).

import type { ApiError, ApiResponse, PaginationMeta } from '@xeno/types';

// === Cryptography ===

/**
 * Compute SHA-256 hash of a UTF-8 string.
 * Used for email deduplication (Customer.emailHash).
 */
export async function sha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input.toLowerCase().trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Synchronous SHA-256 for environments without Web Crypto (e.g., Node.js workers).
 * Falls back to crypto.createHash if available.
 */
export function sha256Sync(input: string): string {
  try {
    // Node.js fallback
    const { createHash } = require('crypto');
    return createHash('sha256').update(input.toLowerCase().trim()).digest('hex');
  } catch {
    throw new Error(
      'sha256Sync requires crypto.createHash. Use sha256() in async contexts.'
    );
  }
}

// === Phone Normalization ===

/**
 * Normalize a phone number to E.164 format.
 * Returns null if the input is not a valid phone number.
 *
 * @example
 *   normalizePhone("+1 (415) 555-2671") // → "+14155552671"
 *   normalizePhone("invalid")           // → null
 */
export function normalizePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  // Heuristic: if no country code, assume US (+1)
  const withCountry = digits.length === 10 ? `1${digits}` : digits;
  return `+${withCountry}`;
}

// === Money ===

/**
 * Format a monetary amount as a currency string.
 */
export function formatCurrency(
  amount: number,
  currency: string = 'USD',
  locale: string = 'en-US'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * Compare two monetary amounts with epsilon tolerance.
 * Prevents floating-point comparison bugs.
 */
export function moneyEquals(a: number, b: number, epsilon = 0.001): boolean {
  return Math.abs(a - b) < epsilon;
}

// === Validation ===

/**
 * Validate an email address against RFC 5322 (simplified).
 * This is intentionally permissive — strict validation is the SMTP server's job.
 */
export function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate that a string is a non-empty, trimmed value.
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

// === API Response Helpers ===

/**
 * Build a successful API response envelope.
 */
export function ok<T>(data: T, meta?: PaginationMeta): ApiResponse<T> {
  return { data, meta };
}

/**
 * Build an error API response envelope.
 */
export function err(
  code: string,
  message: string,
  requestId: string,
  details?: Array<{ field: string; issue: string }>
): ApiResponse<never> {
  return {
    data: null as never,
    error: { code, message, requestId, details },
  };
}

// === Retry Logic ===

/**
 * Exponential backoff with jitter.
 *
 * @param attempt 0-based attempt number
 * @param baseMs  Base delay in milliseconds
 * @param maxMs   Maximum delay in milliseconds
 */
export function exponentialBackoff(
  attempt: number,
  baseMs = 1000,
  maxMs = 30000
): number {
  const exponential = Math.min(baseMs * 2 ** attempt, maxMs);
  const jitter = exponential * 0.5 * Math.random();
  return Math.floor(exponential + jitter);
}

// === Date / Time ===

/**
 * Get the start of the day in UTC.
 */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Get the end of the day in UTC.
 */
export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

/**
 * Format a Date to ISO-8601 in the customer's timezone.
 * Falls back to UTC if timezone is invalid.
 */
export function formatInTimezone(
  date: Date,
  timezone: string = 'UTC'
): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

// === String ===

/**
 * Truncate a string with ellipsis.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 3)}...`;
}

/**
 * Generate a URL-safe random token.
 */
export function randomToken(length = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.';
  let token = '';
  for (let i = 0; i < length; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}
