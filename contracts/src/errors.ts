/** Machine-readable error codes; the client translates them. */
export const errorCodes = [
  'VALIDATION',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'TOO_MANY_ATTEMPTS',
  'ALREADY_BOOTSTRAPPED',
  'FORBIDDEN',
  'NOT_FOUND',
  'FILE_TYPE',
  'FILE_TOO_LARGE',
  'INVALID_REFERENCE',
  'PROJECT_ARCHIVED',
  'DEPENDENCY_CYCLE',
  'COMMITMENT_HAS_PAYMENTS',
] as const;

export type ErrorCode = (typeof errorCodes)[number];
export interface ApiError {
  code: ErrorCode;
}
