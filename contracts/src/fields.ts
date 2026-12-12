import { z } from 'zod';

// Building blocks for request schemas. They accept raw form input ('' for "not filled in",
// Hungarian decimal commas, spaces in numbers) as well as clean JSON. Updates are always full
// replacements (PUT), so a missing optional field means "empty", never "unchanged".

const blankToNull = (value: unknown) =>
  value === undefined || (typeof value === 'string' && value.trim() === '') ? null : value;

const toNumber = (value: unknown) =>
  typeof value === 'string' && value.trim() !== ''
    ? Number(value.replace(/\s/g, '').replace(',', '.'))
    : (blankToNull(value) ?? undefined);

/** Fits PostgreSQL's 32-bit integer. */
const MAX_AMOUNT = 2_000_000_000;

export const requiredText = (max: number) => z.string().trim().min(1).max(max);
export const optionalText = (max: number) =>
  z.preprocess(blankToNull, z.string().trim().max(max).nullable());

export const requiredDate = z.iso.date();
export const optionalDate = z.preprocess(blankToNull, z.iso.date().nullable());
export const optionalId = z.preprocess(blankToNull, z.uuid().nullable());

/** Integer in the currency's minor unit (HUF: whole Forint). */
export const requiredAmount = z.preprocess(toNumber, z.number().int().min(1).max(MAX_AMOUNT));
export const optionalAmount = z.preprocess(
  (value) => toNumber(value) ?? null,
  z.number().int().min(0).max(MAX_AMOUNT).nullable(),
);

const hours = z.number().min(0).max(99_999).multipleOf(0.01);
export const requiredHours = z.preprocess(toNumber, hours.min(0.01));
export const optionalHours = z.preprocess((value) => toNumber(value) ?? null, hours.nullable());

/** Reports an end date that precedes its start date on the end field. */
export const datesInOrder =
  <S extends string, E extends string>(start: S, end: E) =>
  (context: z.core.ParsePayload<Record<S | E, string | null>>) => {
    const { value } = context;
    if (value[start] && value[end] && value[end] < value[start]) {
      context.issues.push({
        code: 'custom',
        path: [end],
        params: { key: 'dateOrder' },
        input: value[end],
      });
    }
  };
