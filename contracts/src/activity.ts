import { z } from 'zod';
import { optionalText, requiredDate, requiredText } from './fields.js';
import type { ProjectStatus } from './projects.js';

export const milestoneSchema = z.object({
  name: requiredText(200),
  targetDate: requiredDate,
  completed: z.boolean().default(false),
  note: optionalText(2000),
});
export type MilestoneInput = z.output<typeof milestoneSchema>;
export type MilestoneForm = z.input<typeof milestoneSchema>;

export interface Milestone extends MilestoneInput {
  id: string;
  completedAt: string | null;
}

/** The tasks that must be finished before this one. Replaces the previous set. */
export const dependenciesSchema = z.object({ prerequisiteIds: z.array(z.uuid()).max(100) });
export type DependenciesInput = z.output<typeof dependenciesSchema>;

export const commentSchema = z.object({ body: requiredText(5000) });
export type CommentInput = z.output<typeof commentSchema>;

export interface Comment {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
  /** Written by the current user, who may therefore delete it. */
  own: boolean;
}

export const activityEntities = ['PROJECT', 'STAGE', 'TASK', 'MILESTONE', 'COST', 'DOCUMENT'] as const;
export type ActivityEntity = (typeof activityEntities)[number];
export const activityActions = [
  'CREATED',
  'UPDATED',
  'DELETED',
  'ARCHIVED',
  'UNARCHIVED',
  'COMMENTED',
] as const;
export type ActivityAction = (typeof activityActions)[number];

export interface ActivityChange {
  field: string;
  /** Both are omitted for long or structured fields; only the fact of the change is kept. */
  from?: string | number | boolean | null;
  to?: string | number | boolean | null;
}
export interface Activity {
  id: string;
  projectId: string;
  projectName: string;
  currency: string;
  userName: string;
  entity: ActivityEntity;
  entityId: string;
  /** The record's name at that time, so deleted records stay readable. */
  label: string;
  action: ActivityAction;
  changes: ActivityChange[];
  createdAt: string;
}

/** The client sends its own calendar day: the server may run in another time zone. */
export const overviewQuerySchema = z.object({ today: requiredDate });
export type OverviewQuery = z.output<typeof overviewQuerySchema>;

export interface OverviewProject {
  id: string;
  name: string;
  status: ProjectStatus;
  taskCount: number;
  doneCount: number;
  overdueCount: number;
}
export interface OverviewItem {
  kind: 'TASK' | 'MILESTONE';
  id: string;
  projectId: string;
  projectName: string;
  label: string;
  date: string;
}
export interface Overview {
  projects: OverviewProject[];
  overdue: OverviewItem[];
  /** Due within the next 14 days. */
  upcoming: OverviewItem[];
  activity: Activity[];
}
