import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  type AuthSession,
  type AuthStatus,
  type BootstrapInput,
  bootstrapSchema,
  type CurrentUser,
  type LoginInput,
  loginSchema,
} from '@bdg/contracts';
import { ZodPipe } from '../common/zod.pipe.js';
import { Public, User } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('status')
  async status(): Promise<AuthStatus> {
    return { bootstrapped: await this.auth.isBootstrapped() };
  }

  @Public()
  @Post('bootstrap')
  bootstrap(@Body(new ZodPipe(bootstrapSchema)) input: BootstrapInput): Promise<AuthSession> {
    return this.auth.bootstrap(input);
  }

  @Public()
  @HttpCode(200)
  @Post('login')
  login(@Body(new ZodPipe(loginSchema)) input: LoginInput): Promise<AuthSession> {
    return this.auth.login(input);
  }

  @Get('me')
  me(@User() user: CurrentUser): CurrentUser {
    return user;
  }
}
