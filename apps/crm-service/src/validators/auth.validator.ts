import { z } from 'zod';

export const loginWithMagicLinkSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export type LoginWithMagicLinkInput = z.infer<typeof loginWithMagicLinkSchema>;

export const verifyMagicLinkSchema = z.object({
  token: z.string().min(1, 'Token is required'),
});

export type VerifyMagicLinkInput = z.infer<typeof verifyMagicLinkSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export const createApiKeySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  scopes: z.array(z.string()).min(1, 'At least one scope is required'),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
