import { z } from 'zod';
import {
  datesInOrder,
  optionalAmount,
  optionalDate,
  optionalHours,
  optionalId,
  optionalText,
  requiredText,
} from './fields.js';

export const stageSchema = z
  .object({ name: requiredText(200), startDate: optionalDate, endDate: optionalDate })
  .check(datesInOrder('startDate', 'endDate'));
export type StageInput = z.output<typeof stageSchema>;
export type StageForm = z.input<typeof stageSchema>;

export interface Stage extends StageInput {
  id: string;
}

/** All stage ids of the project, in their new order. */
export const stageOrderSchema = z.object({ ids: z.array(z.uuid()).max(500) });
export type StageOrder = z.output<typeof stageOrderSchema>;

export const taskStatuses = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export const taskPriorities = ['HIGH', 'NORMAL', 'LOW'] as const;
export type TaskPriority = (typeof taskPriorities)[number];

const checklistItem = z.object({ text: requiredText(300), done: z.boolean() });
export type ChecklistItem = z.output<typeof checklistItem>;

export const taskSchema = z
  .object({
    title: requiredText(300),
    description: optionalText(10_000),
    stageId: optionalId,
    status: z.enum(taskStatuses).default('TODO'),
    priority: z.enum(taskPriorities).default('NORMAL'),
    /** `member:ID` (project member) or `contractor:ID`; one field, so it can never be both. */
    assignee: z.preprocess(
      (value) => value || null,
      z
        .string()
        .regex(/^(member|contractor):[0-9a-f-]{36}$/)
        .nullable(),
    ),
    startDate: optionalDate,
    dueDate: optionalDate,
    estimatedHours: optionalHours,
    plannedCost: optionalAmount,
    checklist: z.array(checklistItem).max(100).default([]),
  })
  .check(datesInOrder('startDate', 'dueDate'));
export type TaskInput = z.output<typeof taskSchema>;
export type TaskForm = z.input<typeof taskSchema>;

export const taskStatusSchema = z.object({ status: z.enum(taskStatuses) });
export type TaskStatusInput = z.output<typeof taskStatusSchema>;

export interface Task extends TaskInput {
  id: string;
  assigneeName: string | null;
  prerequisiteIds: string[];
  /** Sum of the task's time entries. */
  actualHours: number;
  completedAt: string | null;
}
