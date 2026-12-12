import { z } from 'zod';
import { datesInOrder, optionalAmount, optionalDate, optionalText, requiredText } from './fields.js';

export const projectStatuses = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED'] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

/** Ordered from least to most powerful. */
export const projectRoles = ['VIEWER', 'EDITOR', 'OWNER'] as const;
export type ProjectRole = (typeof projectRoles)[number];

export const projectSchema = z
  .object({
    name: requiredText(200),
    type: optionalText(100),
    location: optionalText(300),
    description: optionalText(5000),
    status: z.enum(projectStatuses).default('PLANNING'),
    startDate: optionalDate,
    endDate: optionalDate,
    budget: optionalAmount,
    /** Used to show net equivalents; all amounts are entered gross. */
    vatPercent: z.coerce.number().int().min(0).max(100).default(27),
  })
  .check(datesInOrder('startDate', 'endDate'));
export type ProjectInput = z.output<typeof projectSchema>;
export type ProjectForm = z.input<typeof projectSchema>;

export const projectQuerySchema = z.object({
  q: z.string().trim().max(200).default(''),
  archived: z.enum(['true', 'false']).default('false'),
});
export type ProjectQuery = z.output<typeof projectQuerySchema>;

export interface Project extends ProjectInput {
  id: string;
  currency: string;
  archivedAt: string | null;
  /** The current user's role. */
  role: ProjectRole;
}
export interface ProjectMember {
  id: string;
  displayName: string;
  role: ProjectRole;
}
