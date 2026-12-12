import { HttpException } from '@nestjs/common';
import type { ApiError, ErrorCode } from '@bdg/contracts';

const statuses: Record<ErrorCode, number> = {
  VALIDATION: 400,
  INVALID_REFERENCE: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  FILE_TYPE: 415,
  FILE_TOO_LARGE: 413,
  ALREADY_BOOTSTRAPPED: 409,
  PROJECT_ARCHIVED: 409,
  DEPENDENCY_CYCLE: 409,
  COMMITMENT_HAS_PAYMENTS: 409,
  TOO_MANY_ATTEMPTS: 429,
};

export class ApiException extends HttpException {
  constructor(code: ErrorCode, details: Record<string, unknown> = {}) {
    super({ code, ...details } satisfies ApiError, statuses[code]);
  }
}
