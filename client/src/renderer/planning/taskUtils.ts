import type { Task } from '@bdg/contracts';
import { today } from '../format';

export const isOverdue = (task: Pick<Task, 'dueDate' | 'status'>, day = today()) =>
  task.dueDate !== null && task.dueDate < day && task.status !== 'DONE';

export const NO_STAGE = 'none';

export interface TaskFilter {
  search: string;
  /** A stage id, NO_STAGE, or '' for all. */
  stage: string;
  status: string;
  assignee: string;
  overdueOnly: boolean;
}
export const emptyFilter: TaskFilter = {
  search: '',
  stage: '',
  status: '',
  assignee: '',
  overdueOnly: false,
};

export function filterTasks(tasks: Task[], filter: TaskFilter): Task[] {
  const search = filter.search.trim().toLocaleLowerCase('hu');
  return tasks.filter(
    (task) =>
      (!search ||
        `${task.title}\n${task.description ?? ''}`.toLocaleLowerCase('hu').includes(search)) &&
      (!filter.stage || (task.stageId ?? NO_STAGE) === filter.stage) &&
      (!filter.status || task.status === filter.status) &&
      (!filter.assignee || task.assignee === filter.assignee) &&
      (!filter.overdueOnly || isOverdue(task)),
  );
}

export interface DependencyWarning {
  key: 'unfinishedPrerequisite' | 'startsBeforePrerequisite';
  title: string;
}

/** Dependencies only warn; they never move dates or block a status change. */
export function dependencyWarnings(task: Task, tasks: Task[]): DependencyWarning[] {
  return task.prerequisiteIds.flatMap((id): DependencyWarning[] => {
    const prerequisite = tasks.find((other) => other.id === id);
    if (!prerequisite || prerequisite.status === 'DONE') return [];
    if (task.status === 'IN_PROGRESS' || task.status === 'DONE') {
      return [{ key: 'unfinishedPrerequisite', title: prerequisite.title }];
    }
    if (task.startDate && prerequisite.dueDate && task.startDate < prerequisite.dueDate) {
      return [{ key: 'startsBeforePrerequisite', title: prerequisite.title }];
    }
    return [];
  });
}
