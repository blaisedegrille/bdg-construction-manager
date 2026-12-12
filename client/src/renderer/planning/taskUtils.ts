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
