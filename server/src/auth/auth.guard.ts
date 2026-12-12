import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { CurrentUser } from '@bdg/contracts';
import type { Request } from 'express';
import { ApiException } from '../common/api-exception.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TokenService } from './token.service.js';

const PUBLIC = 'isPublic';
type AuthedRequest = Request & { user?: CurrentUser };

/** Opts a route out of authentication. Everything else requires a token. */
export const Public = () => SetMetadata(PUBLIC, true);

export const User = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthedRequest>().user,
);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride(PUBLIC, [context.getHandler(), context.getClass()])) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
    const userId = token && (await this.tokens.verify(token));
    const user =
      userId &&
      (await this.prisma.user.findFirst({
        where: { id: userId, active: true },
        select: { id: true, email: true, displayName: true },
      }));
    if (!user) throw new ApiException('UNAUTHENTICATED');
    request.user = user;
    return true;
  }
}
