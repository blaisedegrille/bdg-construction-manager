import type { PipeTransform } from '@nestjs/common';
import { z, type ZodType } from 'zod';
import { ApiException } from './api-exception.js';

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    throw new ApiException('VALIDATION', {
      issues: result.error.issues.map(({ path, message }) => ({ path: path.join('.'), message })),
    });
  }
}

/** For `@Param('id', uuid)`: rejects malformed ids before they reach the database. */
export const uuid = new ZodPipe(z.uuid());
