import type { CostBreakdownRow, CostCategory, CostTotals, CostType } from '@bdg/contracts';

export interface SummaryTask {
  id: string;
  title: string;
  stageId: string | null;
  plannedCost: number | null;
}
export interface SummaryEntry {
  id: string;
  type: CostType;
  category: CostCategory;
  amount: number;
  taskId: string | null;
  commitmentId: string | null;
}

/** One amount, with everything it can be grouped by. */
interface Posting extends CostTotals {
  category: string | null;
  taskId: string | null;
}

const zero = (): CostTotals => ({ planned: 0, committed: 0, paid: 0, expected: 0 });

/**
 * The cost rules of ADR-0003. Planned, committed and paid are never added to each other, with one
 * exception: "expected" is what was paid plus what is still owed on commitments.
 */
export function summarize(
  tasks: SummaryTask[],
  entries: SummaryEntry[],
  stages: { id: string; name: string }[],
) {
  const settled = new Map<string, number>();
  for (const { commitmentId, amount } of entries) {
    if (commitmentId) settled.set(commitmentId, (settled.get(commitmentId) ?? 0) + amount);
  }

  const postings = entries.map((entry): Posting => {
    const posting = { ...zero(), category: entry.category, taskId: entry.taskId };
    if (entry.type === 'ESTIMATE') posting.planned = entry.amount;
    if (entry.type === 'PAYMENT') posting.paid = posting.expected = entry.amount;
    if (entry.type === 'COMMITMENT') {
      posting.committed = entry.amount;
      // An overpaid commitment owes nothing; the excess already counts as paid.
      posting.expected = Math.max(0, entry.amount - (settled.get(entry.id) ?? 0));
    }
    return posting;
  });

  // Estimates refine a task's planned cost, so they replace it instead of adding to it.
  const estimated = new Set(entries.filter((e) => e.type === 'ESTIMATE').map((e) => e.taskId));
  for (const task of tasks) {
    if (task.plannedCost && !estimated.has(task.id)) {
      postings.push({ ...zero(), planned: task.plannedCost, category: null, taskId: task.id });
    }
  }

  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const group = (
    keyOf: (posting: Posting) => string | null,
    labelOf: (key: string) => string | null,
  ): CostBreakdownRow[] => {
    const rows = new Map<string | null, CostBreakdownRow>();
    for (const posting of postings) {
      const key = keyOf(posting);
      const row = rows.get(key) ?? { key, label: key && labelOf(key), ...zero() };
      rows.set(key, add(row, posting));
    }
    return [...rows.values()];
  };
  const stageName = new Map(stages.map(({ id, name }) => [id, name]));

  return {
    total: postings.reduce(add, zero()),
    byCategory: group(
      ({ category }) => category,
      () => null,
    ),
    byStage: group(
      ({ taskId }) => (taskId && taskById.get(taskId)?.stageId) || null,
      (id) => stageName.get(id) ?? null,
    ),
    byTask: group(
      ({ taskId }) => taskId,
      (id) => taskById.get(id)?.title ?? null,
    ),
  };
}

function add<T extends CostTotals>(sum: T, posting: CostTotals): T {
  return {
    ...sum,
    planned: sum.planned + posting.planned,
    committed: sum.committed + posting.committed,
    paid: sum.paid + posting.paid,
    expected: sum.expected + posting.expected,
  };
}
