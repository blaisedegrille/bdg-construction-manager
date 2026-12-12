import type { Task } from '@bdg/contracts';
import { describe, expect, it } from 'vitest';
import { dependencyWarnings, emptyFilter, filterTasks, isOverdue, NO_STAGE } from './taskUtils';

const task = (data: Partial<Task>) =>
  ({ title: '', description: null, stageId: null, status: 'TODO', dueDate: null, startDate: null, prerequisiteIds: [], ...data }) as Task;

describe('isOverdue', () => {
  it.each([
    ['2027-01-09', 'TODO', true],
    ['2027-01-10', 'TODO', false],
    ['2027-01-09', 'DONE', false],
    [null, 'TODO', false],
  ] as const)('%s %s → %s', (dueDate, status, expected) => {
    expect(isOverdue({ dueDate, status }, '2027-01-10')).toBe(expected);
  });
});

describe('filterTasks', () => {
  const tasks = [task({ title: 'Őrfal bontása', stageId: 's1' }), task({ title: 'Festés', status: 'DONE' })];
  it('searches Hungarian text without case', () => {
    expect(filterTasks(tasks, { ...emptyFilter, search: 'őRF' })).toEqual([tasks[0]]);
  });
  it('filters by stage, missing stage and status', () => {
    expect(filterTasks(tasks, { ...emptyFilter, stage: 's1' })).toEqual([tasks[0]]);
    expect(filterTasks(tasks, { ...emptyFilter, stage: NO_STAGE })).toEqual([tasks[1]]);
    expect(filterTasks(tasks, { ...emptyFilter, status: 'DONE' })).toEqual([tasks[1]]);
  });
});

describe('dependencyWarnings', () => {
  const keys = (data: Partial<Task>, prerequisite: Partial<Task>) => {
    const tasks = [task({ id: 'p', ...prerequisite }), task({ id: 't', prerequisiteIds: ['p'], ...data })];
    return dependencyWarnings(tasks[1]!, tasks).map(({ key }) => key);
  };
  it('warns about work started too early', () => {
    expect(keys({ status: 'IN_PROGRESS' }, {})).toEqual(['unfinishedPrerequisite']);
    expect(keys({ startDate: '2027-01-01' }, { dueDate: '2027-01-02' })).toEqual([
      'startsBeforePrerequisite',
    ]);
  });
  it('is silent when the order holds', () => {
    expect(keys({ status: 'IN_PROGRESS' }, { status: 'DONE' })).toEqual([]);
    expect(keys({ startDate: '2027-01-02' }, { dueDate: '2027-01-02' })).toEqual([]);
    expect(keys({}, {})).toEqual([]);
  });
});
