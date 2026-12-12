import { z } from 'zod';
import { optionalText, requiredText } from './fields.js';

export const contractorSchema = z.object({
  name: requiredText(200),
  trade: optionalText(100),
  phone: optionalText(50),
  email: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : (value ?? null)),
    z.string().trim().pipe(z.email()).nullable(),
  ),
  note: optionalText(2000),
  active: z.boolean().default(true),
});
export type ContractorInput = z.output<typeof contractorSchema>;
export type ContractorForm = z.input<typeof contractorSchema>;

export interface Contractor extends ContractorInput {
  id: string;
}
