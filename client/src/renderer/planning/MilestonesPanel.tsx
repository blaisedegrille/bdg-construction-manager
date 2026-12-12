import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  type Milestone,
  type MilestoneForm,
  type MilestoneInput,
  milestoneSchema,
  type Project,
} from '@bdg/contracts';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { Loading } from '../components/Loading';
import { canEdit } from '../projects/useActiveProject';
import { DueDate } from './DueDate';
import {
  useDeleteMilestoneMutation,
  useMilestonesQuery,
  useSaveMilestoneMutation,
} from './planningApi';

function MilestoneDialog(props: { projectId: string; milestone?: Milestone; onClose: () => void }) {
  const { projectId, milestone, onClose } = props;
  const { t } = useTranslation();
  const [save, { isLoading, error }] = useSaveMilestoneMutation();
  const { control, handleSubmit } = useForm<MilestoneForm, unknown, MilestoneInput>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: milestone ?? { name: '', targetDate: '' },
  });
  const submit = handleSubmit(async (input) => {
    const { data } = await save({ projectId, id: milestone?.id, input });
    if (data) onClose();
  });
  return (
    <FormDialog
      title={t(milestone ? 'milestones.edit' : 'milestones.new')}
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <FormField control={control} name="name" label={t('milestones.name')} autoFocus />
      <FormField control={control} name="targetDate" label={t('milestones.targetDate')} type="date" />
      <FormField control={control} name="note" label={t('milestones.note')} type="multiline" />
    </FormDialog>
  );
}

export function MilestonesPanel({ project }: { project: Project }) {
  const { t } = useTranslation();
  const projectId = project.id;
  const editable = canEdit(project);
  const { data: milestones, error, refetch } = useMilestonesQuery(projectId);
  const [save, saving] = useSaveMilestoneMutation();
  const [remove] = useDeleteMilestoneMutation();
  const [editing, setEditing] = useState<Milestone | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Milestone | null>(null);

  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!milestones) return <Loading />;

  return (
    <Stack sx={{ gap: 2 }}>
      {editable && (
        <Button variant="outlined" sx={{ alignSelf: 'flex-start' }} onClick={() => setEditing('new')}>
          {t('milestones.new')}
        </Button>
      )}
      <ErrorAlert error={saving.error} />
      {milestones.length === 0 && <Alert severity="info">{t('milestones.empty')}</Alert>}
      {milestones.map((milestone) => (
        <Paper key={milestone.id} variant="outlined" sx={{ p: 1.5 }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <Checkbox
              checked={milestone.completed}
              disabled={!editable || saving.isLoading}
              onChange={(_, completed) =>
                void save({ projectId, id: milestone.id, input: { ...milestone, completed } })
              }
              slotProps={{ input: { 'aria-label': milestone.name } }}
            />
            <Stack sx={{ flexGrow: 1 }}>
              <Typography variant="h6" component="h2">
                {milestone.name}
              </Typography>
              <Typography variant="body2" component="div">
                <DueDate
                  task={{
                    dueDate: milestone.targetDate,
                    status: milestone.completed ? 'DONE' : 'TODO',
                  }}
                />
              </Typography>
              {milestone.note && (
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                  {milestone.note}
                </Typography>
              )}
            </Stack>
            {editable && (
              <>
                <Button size="small" onClick={() => setEditing(milestone)}>
                  {t('common.edit')}
                </Button>
                <Button size="small" color="error" onClick={() => setDeleting(milestone)}>
                  {t('common.delete')}
                </Button>
              </>
            )}
          </Stack>
        </Paper>
      ))}
      {editing && (
        <MilestoneDialog
          projectId={projectId}
          milestone={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t('milestones.deleteTitle')}
          body={t('milestones.deleteBody', { name: deleting.name })}
          confirmLabel={t('common.delete')}
          onConfirm={() => remove({ projectId, id: deleting.id }).unwrap()}
          onClose={() => setDeleting(null)}
        />
      )}
    </Stack>
  );
}
