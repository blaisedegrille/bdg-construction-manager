import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { Project, Task } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { formatMoney } from '../format';
import { DueDate } from './DueDate';
import { useStagesQuery } from './planningApi';

export function TaskList({ project, tasks }: { project: Project; tasks: Task[] }) {
  const { t } = useTranslation();
  const { data: stages = [] } = useStagesQuery(project.id);
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{t('tasks.title')}</TableCell>
            <TableCell>{t('tasks.stage')}</TableCell>
            <TableCell>{t('tasks.status')}</TableCell>
            <TableCell>{t('tasks.priority')}</TableCell>
            <TableCell>{t('tasks.assignee')}</TableCell>
            <TableCell>{t('tasks.dueDate')}</TableCell>
            <TableCell align="right">{t('tasks.plannedCost')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tasks.map((task) => (
            <TableRow key={task.id} hover>
              <TableCell>
                <Link component={RouterLink} to={`/tasks/${task.id}`} underline="hover">
                  {task.title}
                </Link>
              </TableCell>
              <TableCell>{stages.find(({ id }) => id === task.stageId)?.name ?? '–'}</TableCell>
              <TableCell>{t(`tasks.statuses.${task.status}`)}</TableCell>
              <TableCell>{t(`tasks.priorities.${task.priority}`)}</TableCell>
              <TableCell>{task.assigneeName ?? '–'}</TableCell>
              <TableCell>
                <DueDate task={task} />
              </TableCell>
              <TableCell align="right">
                {task.plannedCost === null ? '–' : formatMoney(task.plannedCost, project.currency)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
