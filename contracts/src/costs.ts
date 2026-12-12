import { z } from 'zod';
import {
  optionalId,
  optionalText,
  requiredAmount,
  requiredDate,
  requiredHours,
  requiredText,
} from './fields.js';

export const costTypes = ['ESTIMATE', 'COMMITMENT', 'PAYMENT'] as const;
export type CostType = (typeof costTypes)[number];
export const costCategories = ['MATERIAL', 'LABOR', 'PERMIT', 'DELIVERY', 'OTHER'] as const;
export type CostCategory = (typeof costCategories)[number];

export const costEntrySchema = z
  .object({
    type: z.enum(costTypes),
    category: z.enum(costCategories),
    name: requiredText(200),
    /** Gross amount (including VAT). */
    amount: requiredAmount,
    date: requiredDate,
    taskId: optionalId,
    contractorId: optionalId,
    vendor: optionalText(200),
    note: optionalText(2000),
    /** The commitment that this payment settles. */
    commitmentId: optionalId,
  })
  .transform((entry) => ({
    ...entry,
    // Only payments settle commitments; a form may still hold a value from before a type change.
    commitmentId: entry.type === 'PAYMENT' ? entry.commitmentId : null,
  }));
export type CostEntryInput = z.output<typeof costEntrySchema>;
export type CostEntryForm = z.input<typeof costEntrySchema>;

export interface CostEntry extends CostEntryInput {
  id: string;
  taskTitle: string | null;
  contractorName: string | null;
  /** Payments linked to this commitment; 0 for other types. */
  settled: number;
}

export interface CostTotals {
  /** Estimates; a task without estimate entries counts with its planned cost. */
  planned: number;
  committed: number;
  paid: number;
  /** Paid plus what is still owed on commitments. */
  expected: number;
}
export interface CostBreakdownRow extends CostTotals {
  /** Null collects amounts without a category, stage or task. */
  key: string | null;
  label: string | null;
}
export interface CostSummary {
  total: CostTotals;
  byCategory: CostBreakdownRow[];
  byStage: CostBreakdownRow[];
  byTask: CostBreakdownRow[];
  estimatedHours: number;
  actualHours: number;
}

export const timeEntrySchema = z.object({
  date: requiredDate,
  hours: requiredHours,
  note: optionalText(1000),
});
export type TimeEntryInput = z.output<typeof timeEntrySchema>;
export type TimeEntryForm = z.input<typeof timeEntrySchema>;

export interface TimeEntry extends TimeEntryInput {
  id: string;
  userName: string;
}
