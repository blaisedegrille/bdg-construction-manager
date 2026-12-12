import { zodResolver } from '@hookform/resolvers/zod';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  type Project,
  type Stage,
  type StageForm,
  type StageInput,
  stageSchema,
} from '@bdg/contracts';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { Loading } from '../components/Loading';
import { formatPeriod } from '../format';
import { canEdit } from '../projects/useActiveProject';
import {
  useDeleteStageMutation,
  useReorderStagesMutation,
  useSaveStageMutation,
  useStagesQuery,
  useTasksQuery,
} from './planningApi';

function StageDialog(props: { projectId: string; stage?: Stage; onClose: () => void }) {
  const { projectId, stage, onClose } = props;
  const { t } = useTranslation();
  const [save, { isLoading, error }] = useSaveStageMutation();
  const { control, handleSubmit } = useForm<StageForm, unknown, StageInput>({
    resolver: zodResolver(stageSchema),
    defaultValues: stage ?? { name: '' },
  });
  const submit = handleSubmit(async (input) => {
    const { data } = await save({ projectId, id: stage?.id, input });
    if (data) onClose();
  });
  return (
    <FormDialog
      title={t(stage ? 'stages.edit' : 'stages.new')}
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <FormField control={control} name="name" label={t('stages.name')} autoFocus />
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField control={control} name="startDate" label={t('stages.startDate')} type="date" />
        <FormField control={control} name="endDate" label={t('stages.endDate')} type="date" />
      </Stack>
    </FormDialog>
  );
}

export function StagesPanel({ project }: { project: Project }) {
  const { t } = useTranslation();
  const projectId = project.id;
  const editable = canEdit(project);
  const { data: stages, error, refetch } = useStagesQuery(projectId);
  const { data: tasks = [] } = useTasksQuery(projectId);
  const [reorder, reordering] = useReorderStagesMutation();
  const [remove] = useDeleteStageMutation();
  const [editing, setEditing] = useState<Stage | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Stage | null>(null);

  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!stages) return <Loading />;

  const move = (index: number, by: 1 | -1) => {
    const ids = stages.map(({ id }) => id);
    ids.splice(index + by, 0, ...ids.splice(index, 1));
    void reorder({ projectId, ids });
  };

  return (
    <Stack sx={{ gap: 2 }}>
      {editable && (
        <Button variant="outlined" sx={{ alignSelf: 'flex-start' }} onClick={() => setEditing('new')}>
          {t('stages.new')}
        </Button>
      )}
      <ErrorAlert error={reordering.error} />
      {stages.length === 0 && <Alert severity="info">{t('stages.empty')}</Alert>}
      {stages.map((stage, index) => {
        const own = tasks.filter(({ stageId }) => stageId === stage.id);
        const done = own.filter(({ status }) => status === 'DONE').length;
        const progress = t('stages.progress', { done, total: own.length });
        return (
          <Paper key={stage.id} variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6" component="h2">
                  {stage.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatPeriod(stage.startDate, stage.endDate)} · {progress}
                </Typography>
              </Box>
              {editable && (
                <>
                  <IconButton
                    aria-label={`${t('common.moveUp')}: ${stage.name}`}
                    disabled={index === 0 || reordering.isLoading}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUpwardIcon />
                  </IconButton>
                  <IconButton
                    aria-label={`${t('common.moveDown')}: ${stage.name}`}
                    disabled={index === stages.length - 1 || reordering.isLoading}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDownwardIcon />
                  </IconButton>
                  <IconButton
                    aria-label={`${t('common.edit')}: ${stage.name}`}
                    onClick={() => setEditing(stage)}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    aria-label={`${t('common.delete')}: ${stage.name}`}
                    onClick={() => setDeleting(stage)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </>
              )}
            </Stack>
            <LinearProgress
              variant="determinate"
              aria-label={progress}
              value={own.length ? (100 * done) / own.length : 0}
              sx={{ mt: 1 }}
            />
          </Paper>
        );
      })}
      {editing && (
        <StageDialog
          projectId={projectId}
          stage={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t('stages.deleteTitle')}
          body={t('stages.deleteBody', { name: deleting.name })}
          confirmLabel={t('common.delete')}
          onConfirm={() => remove({ projectId, id: deleting.id }).unwrap()}
          onClose={() => setDeleting(null)}
        />
      )}
    </Stack>
  );
}
