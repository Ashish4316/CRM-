/**
 * Auth Service Interface
 *
 * Encapsulates authentication domain operations: magic links,
 * JWT management, API key rotation, and RBAC enforcement.
 */
export interface IAuthService {
  sendMagicLink(email: string): Promise<void>;
  verifyMagicLink(token: string): Promise<{ accessToken: string; refreshToken: string }>;
  refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }>;
  createApiKey(accountId: string, name: string, scopes: string[]): Promise<{ key: string; keyHash: string }>;
  verifyApiKey(key: string): Promise<{ accountId: string; scopes: string[] } | null>;
  revokeApiKey(keyId: string): Promise<void>;
  getCurrentUser(sessionToken: string): Promise<Record<string, unknown> | null>;
}

export class AuthService implements IAuthService {
  async sendMagicLink(_email: string): Promise<void> {
    // TODO: Generate signed JWT token, send email via Channel Service
    throw new Error('Not implemented');
  }

  async verifyMagicLink(_token: string): Promise<{ accessToken: string; refreshToken: string }> {
    // TODO: Verify JWT signature, create session, issue access + refresh tokens
    throw new Error('Not implemented');
  }

  async refreshAccessToken(_refreshToken: string): Promise<{ accessToken: string }> {
    // TODO: Verify refresh token, check Redis blacklist, issue new access token
    throw new Error('Not implemented');
  }

  async createApiKey(
    _accountId: string,
    _name: string,
    _scopes: string[]
  ): Promise<{ key: string; keyHash: string }> {
    // TODO: Generate secure token, hash with bcrypt, store metadata
    throw new Error('Not implemented');
  }

  async verifyApiKey(_key: string): Promise<{ accountId: string; scopes: string[] } | null> {
    // TODO: Hash key, lookup in DB, check expiration, return scope list
    throw new Error('Not implemented');
  }

  async revokeApiKey(_keyId: string): Promise<void> {
    // TODO: Soft-delete API key, add to revocation list
    throw new Error('Not implemented');
  }

  async getCurrentUser(_sessionToken: string): Promise<Record<string, unknown> | null> {
    // TODO: Verify access token, lookup session in Redis, return user + account + role
    throw new Error('Not implemented');
  }
}
