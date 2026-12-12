import Box from '@mui/material/Box';
import type { Task } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../format';
import { isOverdue } from './taskUtils';

/** Overdue dates are marked in words too, not by colour alone. */
export function DueDate({ task }: { task: Pick<Task, 'dueDate' | 'status'> }) {
  const { t } = useTranslation();
  if (!task.dueDate) return '–';
  if (!isOverdue(task)) return formatDate(task.dueDate);
  return (
    <Box component="span" sx={{ color: 'error.main', fontWeight: 'fontWeightMedium' }}>
      {formatDate(task.dueDate)} ({t('tasks.overdue')})
    </Box>
  );
}
