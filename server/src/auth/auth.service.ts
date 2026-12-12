import { Injectable } from '@nestjs/common';
import type { AuthSession, BootstrapInput, LoginInput } from '@bdg/contracts';
import { ApiException } from '../common/api-exception.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginLimiter } from './login-limiter.js';
import { hashPassword, verifyPassword } from './password.js';
import { TokenService } from './token.service.js';

@Injectable()
export class AuthService {
  private readonly limiter = new LoginLimiter();
  private readonly dummyHash = hashPassword('no such user');

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async isBootstrapped(): Promise<boolean> {
    return (await this.prisma.user.count()) > 0;
  }

  async bootstrap({ password, ...data }: BootstrapInput): Promise<AuthSession> {
    const passwordHash = await hashPassword(password);
    const user = await this.prisma.$transaction(async (tx) => {
      // Serialises concurrent first-run requests so only one owner can be created.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(1)`;
      if ((await tx.user.count()) > 0) throw new ApiException('ALREADY_BOOTSTRAPPED');
      return tx.user.create({ data: { ...data, passwordHash } });
    });
    return this.session(user);
  }

  async login({ email, password }: LoginInput): Promise<AuthSession> {
    if (this.limiter.isBlocked(email)) throw new ApiException('TOO_MANY_ATTEMPTS');
    // Counted before the slow hash, so parallel guesses cannot slip past the limit.
    this.limiter.recordFailure(email);
    const user = await this.prisma.user.findFirst({ where: { email, active: true } });
    // Verify against a dummy when the user is unknown, so timing does not reveal accounts.
    const valid = await verifyPassword(password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !valid) throw new ApiException('INVALID_CREDENTIALS');
    this.limiter.reset(email);
    return this.session(user);
  }

  private async session(user: { id: string; email: string; displayName: string }) {
    const { id, email, displayName } = user;
    return { token: await this.tokens.sign(id), user: { id, email, displayName } };
  }
}
