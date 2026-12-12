import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import IconButton from '@mui/material/IconButton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { CostEntry, Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatDate, formatMoney } from '../format';
import { canEdit } from '../projects/useActiveProject';
import { CostDialog } from './CostDialog';
import { useDeleteCostMutation } from './costsApi';

interface Props {
  project: Project;
  entries: CostEntry[];
  hideTask?: boolean;
}

export function CostTable({ project, entries, hideTask }: Props) {
  const { t } = useTranslation();
  const editable = canEdit(project);
  const [remove] = useDeleteCostMutation();
  const [editing, setEditing] = useState<CostEntry | null>(null);
  const [deleting, setDeleting] = useState<CostEntry | null>(null);

  return (
    <>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('costs.date')}</TableCell>
              <TableCell>{t('costs.name')}</TableCell>
              <TableCell>{t('costs.type')}</TableCell>
              <TableCell>{t('costs.category')}</TableCell>
              <TableCell>{t('costs.partner')}</TableCell>
              {!hideTask && <TableCell>{t('costs.task')}</TableCell>}
              <TableCell align="right">{t('costs.amount')}</TableCell>
              {editable && <TableCell />}
            </TableRow>
          </TableHead>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell>{formatDate(entry.date)}</TableCell>
                <TableCell>
                  {entry.name}
                  {entry.type === 'COMMITMENT' && (
                    <Typography variant="body2" color="text.secondary">
                      {t('costs.settled', { amount: formatMoney(entry.settled, project.currency) })}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>{t(`costs.types.${entry.type}`)}</TableCell>
                <TableCell>{t(`costs.categories.${entry.category}`)}</TableCell>
                <TableCell>
                  {[entry.contractorName, entry.vendor].filter(Boolean).join(', ') || '–'}
                </TableCell>
                {!hideTask && <TableCell>{entry.taskTitle ?? '–'}</TableCell>}
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {formatMoney(entry.amount, project.currency)}
                </TableCell>
                {editable && (
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <IconButton
                      size="small"
                      aria-label={`${t('common.edit')}: ${entry.name}`}
                      onClick={() => setEditing(entry)}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label={`${t('common.delete')}: ${entry.name}`}
                      onClick={() => setDeleting(entry)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {editing && <CostDialog project={project} entry={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          title={t('costs.deleteTitle')}
          body={t('costs.deleteBody', { name: deleting.name })}
          confirmLabel={t('common.delete')}
          onConfirm={() => remove({ projectId: project.id, id: deleting.id }).unwrap()}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
